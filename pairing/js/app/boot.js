/* js/app/boot.js - Application start-up. */
async function boot(){if(!window.MC_OK)return;fmtUI();const av=$('appv');if(av)av.textContent=APP_V;chkV();setInterval(chkV,300000);let ok=true;
 sbInit();if(SB)dbh={doc:mkDoc};await authInit();
 addEventListener('pagehide',()=>{if(TID&&S&&!S.vo&&dirty)save(true)});home();if(!dbh)$('gm').textContent='Backend not configured. Open config/config.js and set SUPABASE_URL and SUPABASE_ANON_KEY (see README).';try{const q=(new URLSearchParams(location.search).get('t')||'').trim().toUpperCase();if(dbh&&/^CT-[A-HJ-NP-Z2-9]{6}$/.test(q)){$('pi').value=q;enterP()}}catch(e){}}
boot();
