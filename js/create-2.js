import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig={apiKey:"AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",authDomain:"patholytica.firebaseapp.com",databaseURL:"https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",projectId:"patholytica",storageBucket:"patholytica.firebasestorage.app",messagingSenderId:"738430635282",appId:"1:738430635282:web:8451ef380447c7611137cb"};
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const supabase=window.supabase.createClient(
"https://ltxgafwywkdcxdlobcah.supabase.co",
"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"
);
window._supabase=supabase;

async function ensureSupabaseAuth(){
  if(!window._currentUser) return false;
  try{
    const {error}=await supabase.rpc('set_current_user',{uid:window._currentUser.uid});
    if(error){console.error('[RLS] set_current_user error:',error);return false;}
    return true;
  }catch(e){console.error('[RLS] set_current_user exception:',e);return false;}
}
window._ensureSupabaseAuth=ensureSupabaseAuth;

onAuthStateChanged(auth,async user=>{
if(!user){location.href='login.html';return;}
window._currentUser=user;
const{data:ud}=await supabase.from('users').select('*').eq('firebase_uid',user.uid).single();
if(ud){
  ['previewAvatar','previewAvatarMCQ'].forEach(id=>{
    const el=document.getElementById(id);if(!el)return;
    if(ud.pfp)el.innerHTML=`<img src="${ud.pfp}" alt="">`;
    else el.textContent=(ud.username||'U')[0].toUpperCase();
  });
  ['previewAuthorName','previewAuthorNameMCQ'].forEach(id=>{
    const el=document.getElementById(id);
    if(el)el.textContent=ud.username?`@${ud.username}`:(ud.full_name||'You');
  });
  loadLibraries(ud);
}
});

async function loadLibraries(ud){
if(!ud)return;
const{data:libs}=await supabase.from('playlists').select('id,name,thumbnail_url').eq('user_id',ud.id).order('name',{ascending:true});
const wrap=document.getElementById('libOptions');
if(!libs||!libs.length){wrap.innerHTML=`<div style="padding:12px 14px;font-size:11px;color:var(--sub);">No libraries yet</div>`;return;}
wrap.innerHTML='';
libs.forEach(lib=>{
  const opt=document.createElement('div');opt.className='lib-opt';opt.dataset.libId=lib.id;
  const thumbHtml=lib.thumbnail_url?`<img src="${lib.thumbnail_url}">`:`<i class="fas fa-book-open"></i>`;
  opt.innerHTML=`<div class="lib-opt-thumb">${thumbHtml}</div><span class="lib-opt-name">${lib.name}</span><i class="fas fa-check lib-opt-check"></i>`;
  opt.onclick=()=>{
    document.querySelectorAll('#libSheetBody .lib-opt').forEach(o=>o.classList.remove('selected'));
    opt.classList.add('selected');
    selectLibrary(lib.id,lib.name);
  };
  wrap.appendChild(opt);
});
}
