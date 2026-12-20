/* js/services/auth.js - Organiser / arbiter accounts (Supabase Auth), create tournament, open tournament, public entry. */
let USER=null,DEMO=false,DM={s:{},t:{}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function authInit(){if(!SB)return;
 try{const{data}=await SB.auth.getSession();USER=data.session?data.session.user:null}catch(e){USER=null}
 SB.auth.onAuthStateChange((ev,s)=>{if(DEMO)return;USER=s?s.user:null;
  if(ev==='PASSWORD_RECOVERY'){$('rp').hidden=false;$('ao').hidden=true;$('ai').hidden=true}
  else if(ev==='SIGNED_OUT'&&TID&&S&&!S.vo)toast('You were signed out. Sign in again to keep saving online.');
  if(!TID)setTimeout(gateUI,0)})}
const who=()=>USER?(USER.email+' ('+((USER.user_metadata&&USER.user_metadata.role)||'organiser')+')'):'';
function needSB(el){if(SB)return false;el.textContent='Backend not configured. Open config/config.js and set SUPABASE_URL and SUPABASE_ANON_KEY (see README).';return true}
async function signIn(){const e=$('le');e.textContent='';if(needSB(e))return;
 const email=$('ae').value.trim(),pw=$('aw').value;if(!email||!pw){e.textContent='Enter your email and password.';return}
 const{error}=await SB.auth.signInWithPassword({email,password:pw});
 if(error){e.textContent=/confirm/i.test(error.message)?'Please confirm your email first (check your inbox).':'Sign in failed: '+error.message;return}
 $('aw').value='';toast('Signed in.')}
async function signUp(){const e=$('le');e.textContent='';if(needSB(e))return;
 const email=$('ae').value.trim(),pw=$('aw').value,role=$('ar').value==='arbiter'?'arbiter':'organiser';
 if(!/^\S+@\S+\.\S+$/.test(email)){e.textContent='Enter a valid email.';return}
 if(pw.length<8){e.textContent='Choose a password of at least 8 characters.';return}
 const{data,error}=await SB.auth.signUp({email,password:pw,options:{data:{role},emailRedirectTo:(MYCHESS64.SITE_URL||location.origin).replace(/\/+$/,'')+(MYCHESS64.APP_PATH||'/pairing/')}});
 if(error){e.textContent='Could not create the account: '+error.message;return}
 $('aw').value='';e.textContent=data.session?'':'Account created. Open the confirmation email we sent, then sign in.'}
async function forgot(){const e=$('le');e.textContent='';if(needSB(e))return;const email=$('ae').value.trim();
 if(!email){e.textContent='Type your email above first.';return}
 const{error}=await SB.auth.resetPasswordForEmail(email,{redirectTo:(MYCHESS64.SITE_URL||location.origin).replace(/\/+$/,'')+(MYCHESS64.APP_PATH||'/pairing/')});
 e.textContent=error?'Could not send: '+error.message:'If this email has an account, a reset link has been sent.'}
async function setPw(){const e=$('rpe'),pw=$('rpw').value;if(pw.length<8){e.textContent='At least 8 characters.';return}
 const{error}=await SB.auth.updateUser({password:pw});if(error){e.textContent=error.message;return}
 $('rpw').value='';$('rp').hidden=true;gateUI();toast('Password changed.')}
function demoStart(){DEMO=true;DM={s:{},t:{}};USER={id:'demo',email:'demo@mychess64.com',user_metadata:{role:'demo'}};
 dbh={doc:p=>{const m=DM[p[0]],id=p.slice(2);return{get:async()=>({exists:!!m[id],data:()=>m[id]?{j:m[id]}:null}),set:async d=>{m[id]=d.j},delete:async()=>{delete m[id]},onSnapshot:()=>()=>{}}}};
 document.body.classList.add('demo');$('le').textContent='';gateUI();toast('Demo mode: nothing is saved online or published.')}
async function signOut(){if(DEMO){DEMO=false;DM={s:{},t:{}};USER=null;dbh=SB?{doc:mkDoc}:null;document.body.classList.remove('demo');home();return}
 try{if(TID&&S&&!S.vo)await save(true)}catch(x){}try{await SB.auth.signOut()}catch(x){}USER=null;home()}
async function mkT(){const e=$('e1');
 if(DEMO){const id='CT-'+rid(6);S.rev=1;DM.s[id]=JSON.stringify(S);TID=id;SREV=1;S.psig='';document.body.classList.add('os');toast('Demo tournament created: '+id);return true}
 if(!SB||!USER){e.textContent='Please sign in first.';return false}
 try{S.rev=1;let id=null;
  for(let k=0;k<10&&!id;k++){const c='CT-'+rid(6),{error}=await SB.from('tournaments').insert({id:c,owner:USER.id,data:S,rev:1});
   if(!error)id=c;else if(error.code!=='23505')throw error}
  if(!id)throw{message:'could not get a free ID, try again'};
  TID=id;SREV=1;S.psig='';document.body.classList.add('os');toast('Tournament created. ID: '+id);return true}
 catch(x){S.rev=0;e.textContent='Could not create the tournament: '+((x&&x.message)||'error');return false}}
async function myList(){const el=$('my');
 if(DEMO){const k=Object.keys(DM.s);el.innerHTML=k.length?'<b>Demo tournaments</b><div class="mylist">'+k.map(i=>{let n='';try{n=JSON.parse(DM.s[i]).name}catch(x){}return `<button onclick="openT('${i}')">${i}${n?' \u00b7 '+esc(n):''}</button>`}).join(' ')+'</div>':'<p class="mu">No demo tournaments yet.</p>';return}if(!USER||!SB){el.innerHTML='';return}
 const{data,error}=await SB.from('tournaments').select('id,updated_at,name:data->>name').order('updated_at',{ascending:false}).limit(100);
 if(error){el.innerHTML='<p class="msg">Could not load your tournaments.</p>';return}
 el.innerHTML=data.length?'<b>My tournaments</b><div class="mylist">'+data.map(t=>`<button onclick="openT('${esc(t.id)}')">${esc(t.id)}${t.name?' · '+esc(t.name):''}</button>`).join(' ')+'</div>':'<p class="mu">No tournaments yet. Press Create tournament.</p>'}
async function openT(id){const e=$('le');e.textContent='';
 try{if(!USER)throw{message:'Please sign in first.'};
  const s=await dbh.doc('s/'+id).get();let R=null,L=null;
  try{if(s.exists)R=JSON.parse(s.data().j)}catch(x){}
  try{const b=localStorage.getItem('chessBak:'+id);if(b)L=JSON.parse(b)}catch(x){}
  const okS=d=>d&&Array.isArray(d.rounds)&&Array.isArray(d.ps);if(!okS(R))R=null;if(!okS(L))L=null;
  if(!R)throw{message:'This tournament is not in your account.'};
  if(L&&(L.rev||0)>(R.rev||0)&&!(await sbCanTake(id)))L=null;
  const useL=!!L&&(L.rev||0)>(R.rev||0);S=useL?L:R;
  S.pend=S.pend||{};S.pub=S.pub||{pair:0,res:0};S.ps.forEach(p=>p.name=cl(p.name));S.name=cl(S.name);S.det=sdet(S.det);S.opt=S.opt||{};
  TID=id;SREV=R.rev||0;dirty=useL;FD=null;if(useL)save(true);watch();restored=useL;
  document.body.classList.add('os');$('gate').hidden=true;render();toast(restored?'Recovered the newer copy saved on this device.':'Tournament loaded.')}
 catch(x){S=null;TID=null;e.textContent='Could not open: '+((x&&x.message)||'error')}}
const sbCanTake=async()=>true;
function enterP(){const id=$('pi').value.trim().toUpperCase();$('pe').textContent='';
 if(!/^CT-[A-HJ-NP-Z2-9]{6}$/.test(id)){$('pe').textContent='Enter a valid Tournament ID like CT-ABC234.';return}
 if(!dbh){$('pe').textContent='Backend not configured. Open config/config.js (see README).';return}
 viewerStart(id)}
