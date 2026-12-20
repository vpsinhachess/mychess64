/* js/ui/gate.js - Home screen: account area + public archive. */
function home(){if(TID&&S&&!S.vo)save(true);if(unsub){unsub();unsub=null}if(unsubS){unsubS();unsubS=null}S=null;TID=null;ORG=null;document.body.classList.remove('os');
 ['setup','app','vw','imp'].forEach(i=>$(i).hidden=true);$('gate').hidden=false;$('vb').hidden=true;gateUI();archive()}
function gateUI(){if(!$('ao'))return;const rec=!$('rp').hidden;$('ao').hidden=!!USER||rec;$('ai').hidden=!USER||rec;
 if(USER){$('au').textContent=who();myList()}}
let aqt=0;function archive(){clearTimeout(aqt);aqt=setTimeout(archiveNow,250)}
let AF='all';
function afil(k){AF=k;archiveNow()}
async function archiveNow(){const el=$('arc');if(!el)return;if(!SB){el.innerHTML='';return}
 const q=($('aq').value||'').replace(/[,()%*\\]/g,' ').trim().slice(0,40);
 let r=SB.from('published').select('id,name,venue,updated_at,date:data->det->>date,fmt:data->>fmt,R:data->>R,pair:data->pub->>pair,res:data->pub->>res').order('updated_at',{ascending:false}).limit(60);
 if(q)r=r.or('name.ilike.%'+q+'%,venue.ilike.%'+q+'%,id.ilike.%'+q.toUpperCase()+'%');
 const{data,error}=await r;if(error){el.innerHTML='<p class="mu">Could not load the archive.</p>';return}
 const stt=t=>!+t.pair?['Not started','st0','n']:(+t.res>=+t.R&&+t.pair>=+t.R)?['Completed','st2','c']:['Live \u00b7 Round '+t.pair+'/'+t.R,'st1','l'];
 $('af').innerHTML=[['all','All'],['l','Live'],['c','Completed'],['n','Not started']].map(a=>`<button class="${AF===a[0]?'on':''}" onclick="afil('${a[0]}')">${a[1]}</button>`).join('');
 const L=data.filter(t=>AF==='all'||stt(t)[2]===AF);
 el.innerHTML=L.length?L.map(t=>{const s=stt(t);return `<a class="tc" href="?t=${esc(t.id)}"><div class="tt">${esc(t.name||t.id)}</div><div class="tm">${t.venue?'\ud83d\udccd '+esc(t.venue)+'<br>':''}${t.date?'\ud83d\udcc5 '+esc(t.date)+'<br>':''}${esc(NAMES[t.fmt]||'')} \u00b7 ${esc(t.id)}</div><span class="badge ${s[1]}">${esc(s[0])}</span></a>`}).join(''):'<p class="mu">No tournaments found.</p>'}
