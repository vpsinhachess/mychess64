/* js/ui/gate.js - Home screen: account area + public archive. */
function home(){if(TID&&S&&!S.vo)save(true);if(unsub){unsub();unsub=null}if(unsubS){unsubS();unsubS=null}S=null;TID=null;ORG=null;document.body.classList.remove('os');
 ['setup','app','vw','imp'].forEach(i=>$(i).hidden=true);$('gate').hidden=false;$('vb').hidden=true;gateUI();archive()}
function gateUI(){if(!$('ao'))return;const rec=!$('rp').hidden;$('ao').hidden=!!USER||rec;$('ai').hidden=!USER||rec;
 if(USER){$('au').textContent=who();myList()}}
let aqt=0;function archive(){clearTimeout(aqt);aqt=setTimeout(archiveNow,250)}
async function archiveNow(){const el=$('arc');if(!el)return;if(!SB){el.innerHTML='';return}
 const q=($('aq').value||'').replace(/[,()%*\\]/g,' ').trim().slice(0,40);
 let r=SB.from('published').select('id,name,venue,updated_at').order('updated_at',{ascending:false}).limit(40);
 if(q)r=r.or('name.ilike.%'+q+'%,venue.ilike.%'+q+'%,id.ilike.%'+q.toUpperCase()+'%');
 const{data,error}=await r;if(error){el.innerHTML='<p class="mu">Could not load the archive.</p>';return}
 el.innerHTML=data.length?'<table><tr><th>Tournament</th><th>Venue</th><th>Updated</th></tr>'+data.map(t=>`<tr><td><a href="?t=${esc(t.id)}"><b>${esc(t.name||t.id)}</b></a> <span class="mu">${esc(t.id)}</span></td><td>${esc(t.venue)}</td><td>${esc(new Date(t.updated_at).toLocaleDateString())}</td></tr>`).join('')+'</table>':'<p class="mu">No published tournaments found.</p>'}
