/* js/services/storage.js - Supabase access: private tournaments (owner only) and the public permanent archive. */
let SB=null;
function sbInit(){const C=window.MYCHESS64||{};
 if(!window.MC_OK||!window.supabase||!C.SUPABASE_URL||!C.SUPABASE_ANON_KEY||/YOUR-/.test(C.SUPABASE_URL+C.SUPABASE_ANON_KEY))return null;
 try{SB=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})}catch(e){SB=null}
 return SB}
const em=e=>({message:(e&&e.message)||'Server error'});
/* doc('s/ID') = private working copy; doc('t/ID') = public published copy. Same shape as before: {exists, data()->{j}} */
const mkDoc=p=>{const k=p[0],id=p.slice(2);const o={
 get:async()=>{const q=k==='s'?SB.from('tournaments').select('data').eq('id',id):SB.from('published').select('data').eq('id',id);
  const{data,error}=await q.maybeSingle();if(error)throw em(error);
  return{exists:!!data,data:()=>data?{j:JSON.stringify(data.data)}:null}},
 set:async d=>{const j=JSON.parse(d.j);
  if(k==='t'){const{error}=await SB.rpc('publish_tournament',{tid:id,pub:j});if(error)throw em(error);return}
  const{data,error}=await SB.from('tournaments').update({data:j,rev:j.rev,updated_at:new Date().toISOString()}).eq('id',id).eq('rev',d.prev).select('rev');
  if(error)throw em(error);if(!data||!data.length)throw{message:'conflict',conflict:true}},
 delete:async()=>{const{error}=await SB.from('tournaments').delete().eq('id',id);
  if(error)throw error.code==='23503'?{message:'Published tournaments are kept permanently and cannot be deleted.'}:em(error)},
 onSnapshot:(cb,err)=>{let last=null,stop=false;const tick=async()=>{if(stop)return;
  if(!document.hidden){try{const s=await o.get(),x=JSON.stringify(s.data());if(x!==last){last=x;cb(s)}}catch(e){err&&err(e)}}
  setTimeout(tick,5000)};tick();return()=>{stop=true}}};return o};
