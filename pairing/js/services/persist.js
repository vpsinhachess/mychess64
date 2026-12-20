/* js/services/persist.js - Autosave (device + online with revision check), live sync, delete. */
let SREV=0,sq=Promise.resolve();
async function wr(id,j){const d=JSON.parse(j);if(TID!==id||d.rev<=SREV)return;
 try{await dbh.doc('s/'+id).set({j,prev:SREV});SREV=d.rev;dirty=false;$('sv').textContent='Saved online '+new Date().toLocaleTimeString()}
 catch(e){if(e&&e.conflict){await adopt(id);return}dirty=true;$('sv').textContent='\u26a0 Not saved online (offline or signed out): kept on this device, will retry'}}
async function adopt(id){dirty=true;try{const s=await dbh.doc('s/'+id).get();
 if(s.exists&&TID===id){S=JSON.parse(s.data().j);S.pend=S.pend||{};S.pub=S.pub||{pair:0,res:0};SREV=S.rev||0;dirty=false;render();toast('Another session saved newer changes. The latest version was loaded.')}}catch(e){}}
function save(now){if(!TID||!dbh||!S||S.vo)return;clearTimeout(sv);S.rev=(S.rev||0)+1;const id=TID,j=JSON.stringify(S);
 try{localStorage.setItem('chessBak:'+id,j)}catch(e){}
 const w=()=>(sq=sq.then(()=>wr(id,j)));
 if(now)return w();$('sv').textContent='Saving\u2026';sv=setTimeout(w,500)}
setInterval(()=>{if(dirty&&TID&&S&&!S.vo&&USER)save(true)},10000);addEventListener('online',()=>{if(dirty&&TID&&S&&!S.vo)save(true)});
async function reset(){if(TID&&S&&!S.vo){try{await save(true)}catch(e){}}home()}
function watch(){if(unsubS)unsubS();unsubS=dbh.doc('s/'+TID).onSnapshot(sn=>{if(!sn.exists||!S||S.vo||ORG||dirty)return;let d;try{d=JSON.parse(sn.data().j)}catch(e){return}
 if((d.rev||0)>(S.rev||0)){S=d;S.pend=S.pend||{};S.pub=S.pub||{pair:0,res:0};SREV=d.rev||0;render();toast('Updated from another device.')}})}
let dd=0;async function delT(){
 if(!DEMO&&S&&S.pub&&S.pub.pair>0)return toast('Published tournaments are kept permanently and cannot be deleted.');
 if(!dd){dd=1;toast('Press Delete again to permanently remove this unpublished tournament.');setTimeout(()=>dd=0,4000);return}dd=0;
 try{const id=TID;clearTimeout(sv);await dbh.doc('s/'+id).delete();try{localStorage.removeItem('chessBak:'+id)}catch(x){}S=null;TID=null;home();toast('Tournament '+id+' deleted.')}catch(e){toast((e&&e.message)||'Delete failed.')}}
