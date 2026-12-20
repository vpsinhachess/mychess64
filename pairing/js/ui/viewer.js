/* js/ui/viewer.js - Participant (live) page and preview. */
function prevw(){if(ORG)return;VID=null;if(!S)return toast('Start a tournament first.');
 ORG=S;S=pubData();S.vo=1;nav(1);$('setup').hidden=true;$('app').hidden=true;$('vb').hidden=false;$('vb').textContent='← Organiser';vrender()}
function nav(p){$('nP').classList.toggle('on',!!p);$('nO').classList.toggle('on',!p)}
function vback(){if(!ORG){home();return}S=ORG;ORG=null;$('vw').hidden=true;$('vb').hidden=true;render()}
let VR=-1,VQ=-1,VP=-1,VID=null;
const vid=()=>VID||TID,vlink=()=>((window.MYCHESS64&&MYCHESS64.SITE_URL)?MYCHESS64.SITE_URL.replace(/\/+$/,''):location.origin)+location.pathname+'?t='+vid();
function vcopy(){const t=vlink(),ok=()=>toast('Link copied');navigator.clipboard?navigator.clipboard.writeText(t).then(ok,()=>toast(t)):toast(t)}
function vwa(){window.open('https://wa.me/?text='+encodeURIComponent('\u265f '+(S.name||'Chess Tournament')+'\nLive pairings & results:\n'+vlink()),'_blank')}
const vstat=()=>{const P=S.pub;return !P.pair?['Not started','st0']:(P.res>=S.R&&P.pair>=S.R)?['Completed','st2']:['Live \u00b7 Round '+P.pair,'st1']};
const sc=x=>x===1?'1':x===.5?'\u00bd':x===0?'0':String(x),vst=n=>stats(S.rounds.slice(0,n)).sort(cmp);
const vch=(cur,fn,max,lab)=>'<div class="chips">'+Array.from({length:max},(_,i)=>`<button class="${i===cur?'on':''}" onclick="${fn}(${i})">${lab(i)}</button>`).join('')+'</div>';
const vsr=i=>{VR=i;vrender()},vsq=i=>{VQ=i;vrender()};
const pb=id=>`<button class="pn" onclick="vpc(${id})">${esc(S.ps[id].name)}</button>`;
const RL=i=>S.fmt==='ko'&&i===S.R-1?'Final':'R'+(i+1);
function pg(id,r){return S.rounds[r].find(g=>g.w===id||g.b===id)}
function pcell(g,id,res,r){const t=S.fmt==='team';if(!g)return{c:'',t:'\u2013'};if(g.b===null)return{c:'',t:g.u===undefined?'bye':'abs'};
 if(r>=res||g.s===null)return{c:'',t:'\u00b7'};const wh=g.w===id,x=wh?g.s:(t?S.boards:1)-g.s,h=t?S.boards/2:.5;
 return{c:x>h?'win':x<h?'loss':'draw',t:g.f?(x>h?'+':'\u2212'):sc(x)}}
function vrender(){const P=S.pub,t=S.fmt==='team',nr=S.rounds.length,res=Math.min(P.res,nr),st=vstat(),d=S.det||{},q=($('vf').value||'').trim().toLowerCase();
 $('vw').hidden=false;$('vmsg').textContent='';$('vname').textContent=S.name||'Chess Tournament';
 $('vdet').innerHTML=[['\ud83d\udcc5',d.date],['\ud83d\udccd',d.venue],['Organiser:',d.org],['Arbiter:',d.arb]].filter(x=>x[1]).map(x=>`<span class="chip">${x[0]} ${esc(x[1])}</span>`).join('');
 $('vs').innerHTML=`<span class="badge ${st[1]}">${esc(st[0])}</span> <span class="mu">${esc(NAMES[S.fmt]||'')} \u00b7 ${S.ps.length} ${t?'teams':'players'} \u00b7 ${P.pair}/${S.R} rounds published${S.upd?' \u00b7 updated '+esc(new Date(S.upd).toLocaleString()):''}</span><div class="pbar"><i style="width:${Math.min(100,Math.round(100*res/(S.R||1)))}%"></i></div>`;
 [1,2,3,4].forEach(i=>{$('vt'+i).className=i===VT?'on':'';$('vp'+i).hidden=i!==VT});
 $('vxr').innerHTML=S.rounds.map((_,i)=>`<option value="${i+1}" ${i===nr-1?'selected':''}>${RN(i+1)}</option>`).join('');
 const ord=vst(res),rank=new Map(ord.map((x,i)=>[x.p.id,i+1])),stx=new Map(ord.map(x=>[x.p.id,x])),em='<div class="empty">'+(nr?'Results are not published yet.':'Pairings are not published yet. This page updates automatically.')+'</div>';
 /* Pairings */
 if(!nr)$('vp1').innerHTML=em;else{const r=VR<0||VR>=nr?nr-1:VR,pre=stats(S.rounds.slice(0,Math.min(r,res)));
  const cell=id=>`${pb(id)}<small>${S.ps[id].rating?S.ps[id].rating+' \u00b7 ':''}${pre[id].pts} pts</small>`;
  $('vp1').innerHTML=vch(r,'vsr',nr,RL)+`<h3 style="margin:6px 0">${RN(r+1)} \u00b7 Pairings${r<res?' &amp; results':''}</h3><div class="sc"><table class="vt"><tr><th>Bd</th><th>White</th><th>Result</th><th>Black</th></tr>`+S.rounds[r].map((g,i)=>{
   const hl=q&&(nm(g.w).toLowerCase().includes(q)||(g.b!==null&&nm(g.b).toLowerCase().includes(q)));
   const mid=g.b===null?`<span class="rs b">${g.u===undefined?'Bye':'Absent'}</span>`:r<res?`<span class="rs">${esc(rt(g)||'\u2013')}</span>`:'<span class="rs w">vs</span>';
   return `<tr class="${hl?'hl':''}"><td>${i+1}</td><td>${cell(g.w)}</td><td>${mid}</td><td>${g.b===null?'<span class="mu">\u2014</span>':cell(g.b)}</td></tr>`}).join('')+'</table></div>'}
 /* Standings */
 if(!res)$('vp2').innerHTML=em;else{const n=VQ<0||VQ>=res?res:VQ+1;
  $('vp2').innerHTML=vch(n-1,'vsq',res,RL)+`<h3 style="margin:6px 0">Standing after ${RN(n)}</h3><div class="sc"><table class="vt"><tr><th>#</th><th>Name</th><th>Rtg</th><th>${t?'MP':'Pts'}</th>${t?'<th>GP</th>':''}<th>Buch-1</th><th>Buch</th><th>SB</th><th>Wins</th></tr>`+vst(n).map((x,i)=>`<tr class="${i<3?'top'+(i+1):''}"><td>${i+1}</td><td>${pb(x.p.id)}${x.p.wd?' <small>withdrawn R'+x.p.wd+'</small>':''}</td><td>${x.p.rating||''}</td><td><b>${x.pts}</b></td>${t?'<td>'+x.gp+'</td>':''}<td>${x.cut1}</td><td>${x.buch}</td><td>${+x.sb.toFixed(2)}</td><td>${x.w}</td></tr>`).join('')+'</table></div>'}
 /* Crosstable */
 if(!res)$('vp3').innerHTML=em;else $('vp3').innerHTML=`<h3 style="margin:6px 0">Crosstable after ${RN(res)}</h3><div class="sc"><table class="vt"><tr><th>#</th><th>Name</th><th>${t?'MP':'Pts'}</th>`+Array.from({length:res},(_,i)=>`<th>${RL(i)}</th>`).join('')+'</tr>'+ord.map((x,i)=>`<tr><td>${i+1}</td><td>${pb(x.p.id)}</td><td><b>${x.pts}</b></td>`+Array.from({length:res},(_,r)=>{const g=pg(x.p.id,r),c=pcell(g,x.p.id,res,r),o=g&&g.b!==null?(g.w===x.p.id?g.b:g.w):null;
   return `<td class="${c.c}">${o!==null?'<small>'+rank.get(o)+(g.w===x.p.id?'w':'b')+'</small> ':''}<b>${c.t}</b></td>`}).join('')+'</tr>').join('')+'</table></div><p class="mu">Cell = opponent rank, colour (w/b) and result.</p>';
 /* Players */
 $('vp4').innerHTML='<div class="sc"><table class="vt"><tr><th>No</th><th>Name</th><th>Rtg</th><th>Rank</th><th>'+(t?'MP':'Pts')+'</th><th>Status</th></tr>'+S.ps.filter(p=>!q||p.name.toLowerCase().includes(q)).map(p=>`<tr><td>${p.id+1}</td><td>${pb(p.id)}</td><td>${p.rating||''}</td><td>${res?rank.get(p.id):'\u2013'}</td><td>${stx.get(p.id).pts}</td><td>${p.wd?'Withdrawn R'+p.wd:'Active'}</td></tr>`).join('')+'</table></div>';
 vcard()}
function vcard(){const el=$('vcard');if(VP<0||!S||!S.ps[VP]){el.hidden=true;return}
 const p=S.ps[VP],res=Math.min(S.pub.res,S.rounds.length),t=S.fmt==='team',ord=vst(res),i=ord.findIndex(x=>x.p.id===VP),x=ord[i];
 const rows=S.rounds.map((rd,r)=>{const g=pg(VP,r);if(!g)return'';const c=pcell(g,VP,res,r),o=g.b===null?null:(g.w===VP?g.b:g.w);
  return `<tr><td>${r+1}</td><td>${rd.indexOf(g)+1}</td><td>${o===null?'':g.w===VP?'White':'Black'}</td><td>${o===null?'<span class="mu">'+(g.u===undefined?'Bye':'Absent')+'</span>':pb(o)+(S.ps[o].rating?' <small>'+S.ps[o].rating+'</small>':'')}</td><td class="${c.c}"><b>${c.t}</b></td></tr>`}).join('');
 $('vcb').innerHTML=`<div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(p.name)}</h2><button onclick="vpx()">\u2715</button></div><div class="vchips" style="justify-content:flex-start;margin:8px 0"><span class="badge st2">No. ${p.id+1}</span>${p.rating?'<span class="badge st2">Rating '+p.rating+'</span>':''}${res?'<span class="badge st1">Rank '+(i+1)+'</span>':''}<span class="badge st0">${x.pts} ${t?'MP':'pts'}</span></div><table class="vt"><tr><th>Rd</th><th>Bd</th><th>Colour</th><th>Opponent</th><th>Res</th></tr>${rows}</table>`;el.hidden=false}
function vpc(id){VP=id;vcard()}function vpx(){VP=-1;$('vcard').hidden=true}
function vfind(){const q=$('vf').value.trim().toLowerCase(),el=$('vmy');
 el.innerHTML=!q||!S?'':(m=>m.length?m.map(p=>`<button onclick="$('vf').value='';vfind();vpc(${p.id})">${esc(p.name)}${p.rating?' <small>'+p.rating+'</small>':''}</button>`).join(''):'<span class="mu">No player found.</span>')(S.ps.filter(p=>p.name.toLowerCase().includes(q)).slice(0,8));
 if(S)vrender()}
function viewerStart(id){VID=id;if(unsub){unsub();unsub=null}$('gate').hidden=true;$('vb').hidden=false;$('vb').textContent='← Home';$('setup').hidden=true;$('app').hidden=true;$('vw').hidden=false;
 if(!dbh){$('vmsg').textContent='Backend not configured. Open config/config.js (see README).';return}
 unsub=dbh.doc('t/'+id).onSnapshot(s=>{let d=null;try{d=s.exists?JSON.parse(s.data().j):null}catch(e){}
  if(!d){S=null;$('vmsg').textContent='Tournament not found, or nothing published yet. This page updates automatically.';['vp1','vp2','vp3','vp4','vmy'].forEach(k=>$(k).innerHTML='');return}
  if(!Array.isArray(d.rounds)||!Array.isArray(d.ps)||!d.pub)return;d.ps.forEach(p=>p.name=cl(p.name));d.name=cl(d.name);d.det=sdet(d.det);const prev=S;S=d;S.vo=1;if(!prev){VR=-1;VQ=-1;VP=-1}vrender()},()=>{$('vmsg').textContent='Could not load the live data.'})}
