import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig={apiKey:"AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",authDomain:"patholytica.firebaseapp.com",databaseURL:"https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",projectId:"patholytica",storageBucket:"patholytica.firebasestorage.app",messagingSenderId:"738430635282",appId:"1:738430635282:web:8451ef380447c7611137cb"};
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const supabase=window.supabase.createClient("https://ltxgafwywkdcxdlobcah.supabase.co","eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE");

let currentUser=null,currentUserData=null,viewingUserData=null,isOwnProfile=false;
let articles=[],libraries=[],libCounts={};
let selectedLibraries=new Set();
let inSelLib=false;
let editingLibraryId=null;
let selectedAvatarDataUrl=null;
let libThumbFile=null,libThumbCurrentUrl=null;
let openDetailLibId=null;
let usernameIsValid=true;

function getParam(n){return new URLSearchParams(location.search).get(n);}
function fmt(n){if(n>=1e6)return(n/1e6).toFixed(1)+'M';if(n>=1000)return(n/1000).toFixed(1)+'K';return(n||0).toString();}
function escHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

window.goBack=function(){if(document.referrer&&document.referrer.includes(location.host))history.back();else location.href='index.html';};

async function loadProfile(loggedInUser){
  currentUser=loggedInUser;
  const usernameParam=getParam('username');
  try{
    let ud,userFirebaseId;
    if(usernameParam){
      const{data:pu,error}=await supabase.from('users').select('*').eq('username',usernameParam).single();
      if(error||!pu){document.getElementById('heroArea').innerHTML='';return;}
      ud=pu;userFirebaseId=pu.firebase_uid;
      isOwnProfile=!!(loggedInUser&&loggedInUser.uid===userFirebaseId);
      if(isOwnProfile)currentUserData=ud;
    } else {
      if(!loggedInUser){setTimeout(()=>location.href='login.html',1200);return;}
      const{data:own}=await supabase.from('users').select('*').eq('firebase_uid',loggedInUser.uid).single();
      if(!own)return;
      ud=own;userFirebaseId=loggedInUser.uid;
      currentUserData=ud;isOwnProfile=true;
    }
    viewingUserData=ud;

    const[{data:arts},{data:libs},{count:followerCount}]=await Promise.all([
      supabase.from('articles').select('*').eq('firebase_user_id',userFirebaseId).order('created_at',{ascending:false}),
      supabase.from('playlists').select('*').eq('user_id',ud.id).order('name',{ascending:true}),
      supabase.from('subscriptions').select('*',{count:'exact',head:true}).eq('author_id',ud.id),
    ]);

    articles=arts||[];
    libraries=libs||[];

    if(libraries.length>0){
      const{data:pi}=await supabase.from('playlist_items').select('playlist_id');
      libCounts={};(pi||[]).forEach(r=>{libCounts[r.playlist_id]=(libCounts[r.playlist_id]||0)+1;});
    }

    renderHero(ud, followerCount||0);
    renderLibrariesGrid();
  }catch(e){console.error(e);}
}

/* ══════════════════════════════════
   HERO
══════════════════════════════════ */
function renderHero(ud, followerCount){
  const totalViews=articles.reduce((s,a)=>s+(a.views||0),0);
  const totalLikes=articles.reduce((s,a)=>s+(a.likes||0),0);
  const avatarHTML=ud.pfp?`<img src="${escHtml(ud.pfp)}" alt="pfp">`:(ud.username||'U')[0].toUpperCase();
  const displayName=ud.full_name||ud.username||'User';
  const bioHTML=ud.bio
    ?`<div class="hero-bio">${escHtml(ud.bio)}</div>`
    :`<div class="hero-bio-empty">${isOwnProfile?'Add a bio to tell people about yourself…':'No bio yet.'}</div>`;
  const articlesBtnLabel = isOwnProfile ? 'My Articles' : 'Articles';
  const articlesBtnHref = `my-articles.html${ud.username?`?username=${encodeURIComponent(ud.username)}`:''}`;
  document.getElementById('heroArea').innerHTML=`
    <div class="hero">
      <div class="hero-top">
        <div class="hero-avatar-wrap">
          <div class="hero-avatar">${avatarHTML}</div>
        </div>
        <div class="hero-counters">
          <div class="hero-counter"><div class="hero-counter-val">${fmt(followerCount||0)}</div><div class="hero-counter-label">Followers</div></div>
          <div class="hero-counter"><div class="hero-counter-val">${fmt(totalViews)}</div><div class="hero-counter-label">Views</div></div>
          <div class="hero-counter"><div class="hero-counter-val">${fmt(totalLikes)}</div><div class="hero-counter-label">Likes</div></div>
        </div>
      </div>
      <div class="hero-identity">
        <div class="hero-full-name">${escHtml(displayName)}</div>
        <div class="hero-username">@${escHtml(ud.username||'user')}</div>
        ${bioHTML}
      </div>
      <div class="hero-actions">
        ${isOwnProfile?`<button class="btn-edit-profile" onclick="openEditProfile()"><i class="fas fa-pen"></i> Edit Profile</button>`:''}
        <button class="btn-my-articles" onclick="location.href='${articlesBtnHref}'"><i class="fas fa-file-alt"></i> ${articlesBtnLabel}</button>
        ${isOwnProfile?`<button class="btn-create-library" onclick="location.href='library.html'"><i class="fas fa-plus"></i> Library</button>`:''}
      </div>
    </div>`;
  document.getElementById('headerTitle').textContent=displayName;
  document.getElementById('headerSub').textContent=isOwnProfile?'Your profile':`@${ud.username||'user'}`;

  const libSectionHeader=document.getElementById('librariesSectionHeader');
  libSectionHeader.style.display='flex';
  document.getElementById('librariesSectionCount').textContent=`${libraries.length} librar${libraries.length!==1?'ies':'y'}`;

  // Update OG meta for link preview sharing
  updateOGMeta(ud, articles.length, followerCount||0);
}

/* ══════════════════════════════════
   LIBRARIES RENDERING
══════════════════════════════════ */
function renderLibrariesGrid(){
  const grid=document.getElementById('librariesGrid');
  document.getElementById('librariesSectionCount').textContent=`${libraries.length} librar${libraries.length!==1?'ies':'y'}`;
  if(!libraries.length){
    grid.style.display='block';
    grid.innerHTML=`<div class="feed-empty"><i class="fas fa-book-open"></i><h3>No libraries yet</h3><p>${isOwnProfile?"Create your first library.":"No libraries from this user."}</p></div>`;
    return;
  }
  grid.style.display='grid';
  grid.innerHTML='';
  libraries.forEach(lib=>{
    const count=libCounts[lib.id]||0;
    const card=document.createElement('div');card.className='library-card';card.dataset.id=lib.id;
    const firstLetter=(lib.name||'?')[0].toUpperCase();
    const posterContent=lib.thumbnail_url
      ?`<img src="${escHtml(lib.thumbnail_url)}" alt="${escHtml(lib.name||'')}">`
      :`<div class="lib-poster-placeholder"><div class="lib-poster-letter">${firstLetter}</div><div class="lib-poster-icon"><i class="fas fa-book-open"></i></div></div>`;
    card.innerHTML=`
      <div class="lib-select-box"><i class="fas fa-check" style="font-size:9px;"></i></div>
      ${isOwnProfile?`<div class="lib-card-actions">
        <button class="lib-action edit" onclick="openEditLibrary(event,${lib.id})"><i class="fas fa-pen"></i></button>
        <button class="lib-action del" onclick="confirmDeleteLibrary(event,${lib.id})"><i class="fas fa-trash"></i></button>
      </div>`:''}
      <div class="lib-poster">
        ${posterContent}
        <div class="lib-poster-gradient">
          <div class="lib-count-chip"><i class="fas fa-layer-group"></i> ${count}</div>
          <div class="lib-poster-name">${escHtml(lib.name||'Untitled')}</div>
        </div>
      </div>`;

    if(isOwnProfile){
      let pt,startX,startY;
      card.addEventListener('pointerdown',e=>{
        startX=e.clientX;startY=e.clientY;
        pt=setTimeout(()=>{enterSelLib();toggleLibSel(lib.id);},600);
      });
      card.addEventListener('pointermove',e=>{
        if(Math.abs(e.clientX-startX)>8||Math.abs(e.clientY-startY)>8)clearTimeout(pt);
      });
      card.addEventListener('pointerup',()=>clearTimeout(pt));
      card.addEventListener('pointerleave',()=>clearTimeout(pt));
      card.addEventListener('pointercancel',()=>clearTimeout(pt));
      card.addEventListener('click',e=>{
        if(e.target.closest('.lib-action'))return;
        if(inSelLib){toggleLibSel(lib.id);return;}
        toggleLibDetail(lib.id,lib,count,card);
      });
    } else {
      card.addEventListener('click',()=>toggleLibDetail(lib.id,lib,count,card));
    }

    grid.appendChild(card);
  });
}

function toggleLibDetail(libId,lib,count,card){
  if(openDetailLibId===libId){
    document.querySelectorAll('.lib-detail-panel').forEach(p=>p.remove());
    openDetailLibId=null;
    return;
  }
  document.querySelectorAll('.lib-detail-panel').forEach(p=>p.remove());
  openDetailLibId=libId;

  const panel=document.createElement('div');
  panel.className='lib-detail-panel open';
  const descHTML=lib.description
    ?`<div class="lib-detail-desc">${escHtml(lib.description)}</div>`
    :`<div class="lib-detail-desc-empty">No description.</div>`;
  panel.innerHTML=`
    <div class="lib-detail-name">${escHtml(lib.name||'Untitled')}</div>
    ${descHTML}
    <div class="lib-detail-row">
      <div class="lib-detail-count"><i class="fas fa-layer-group"></i>${count} article${count!==1?'s':''}</div>
      <button class="btn-start-feed" onclick="location.href='https://patholytica.com/dailyfeed.html?playlist=${libId}'">
        <i class="fas fa-play"></i> Start in Feed
      </button>
    </div>`;

  const grid=document.getElementById('librariesGrid');
  const cards=[...grid.querySelectorAll('.library-card')];
  const idx=cards.indexOf(card);
  const rowEndIdx=idx%2===0?idx+1:idx;
  const nextEl=rowEndIdx<cards.length-1?cards[rowEndIdx+1]:null;
  if(nextEl){grid.insertBefore(panel,nextEl);}
  else{grid.appendChild(panel);}
}

/* ── Library selection ── */
function enterSelLib(){inSelLib=true;document.getElementById('librariesGrid').classList.add('selection-mode-lib');document.getElementById('selBarLibraries').classList.add('show');}
window.exitSelectionModeLibraries=function(){inSelLib=false;selectedLibraries.clear();document.getElementById('librariesGrid').classList.remove('selection-mode-lib');document.getElementById('selBarLibraries').classList.remove('show');document.querySelectorAll('.library-card').forEach(e=>e.classList.remove('selected'));updSelLib();};
function toggleLibSel(id){const el=document.querySelector(`.library-card[data-id="${id}"]`);if(!el)return;if(selectedLibraries.has(id)){selectedLibraries.delete(id);el.classList.remove('selected');}else{selectedLibraries.add(id);el.classList.add('selected');}updSelLib();}
function updSelLib(){document.getElementById('selCountLibraries').textContent=`${selectedLibraries.size} selected`;}
window.selectAllLibraries=function(){if(!inSelLib)enterSelLib();libraries.forEach(l=>{selectedLibraries.add(l.id);const el=document.querySelector(`.library-card[data-id="${l.id}"]`);if(el)el.classList.add('selected');});updSelLib();};

/* ── Confirm sheet ── */
let _confirmCb=null;
function openConfirmSheet(title,msg,cb){
  document.getElementById('confirmTitle').textContent=title;
  document.getElementById('confirmMsg').textContent=msg;
  _confirmCb=cb;
  const btn=document.getElementById('confirmActionBtn');
  btn.onclick=async()=>{btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i> Deleting…';await cb();btn.disabled=false;btn.innerHTML='<i class="fas fa-trash"></i> Delete';closeConfirmSheet();};
  document.getElementById('confirmSheet').classList.add('show');
}
window.closeConfirmSheet=function(){document.getElementById('confirmSheet').classList.remove('show');_confirmCb=null;};
document.getElementById('confirmSheet').addEventListener('click',e=>{if(e.target===e.currentTarget)closeConfirmSheet();});

/* ── Delete library ── */
window.confirmDeleteLibrary=function(e,id){
  e.stopPropagation();
  const l=libraries.find(x=>x.id===id);
  openConfirmSheet('Delete Library',`"${(l?.name||'').slice(0,60)}" will be deleted. Articles inside won't be affected.`,async()=>{
    try{
      const{error}=await supabase.rpc('delete_playlist_owned',{p_playlist_id:id,p_firebase_uid:currentUser.uid});
      if(error)throw error;
      libraries=libraries.filter(x=>x.id!==id);
      delete libCounts[id];
      renderLibrariesGrid();renderHero(viewingUserData,0);
      showNotif('Library deleted','success');
    }catch(err){showNotif('Failed to delete','error');}
  });
};
window.confirmBulkDeleteLibraries=function(){
  if(!selectedLibraries.size){showNotif('None selected','warning');return;}
  const n=selectedLibraries.size;
  openConfirmSheet(`Delete ${n} Librar${n>1?'ies':'y'}`,`${n} librar${n>1?'ies':'y'} will be deleted. Articles won't be affected.`,async()=>{
    try{
      const ids=[...selectedLibraries];
      for(const libId of ids){
        const{error}=await supabase.rpc('delete_playlist_owned',{p_playlist_id:libId,p_firebase_uid:currentUser.uid});
        if(error)throw error;
      }
      libraries=libraries.filter(x=>!ids.includes(x.id));
      ids.forEach(id=>delete libCounts[id]);
      exitSelectionModeLibraries();renderLibrariesGrid();renderHero(viewingUserData,0);
      showNotif(`${n} librar${n>1?'ies':'y'} deleted`,'success');
    }catch(err){showNotif('Failed to delete','error');}
  });
};

/* ── Edit library ── */
window.openEditLibrary=function(e,id){
  e.stopPropagation();
  const l=libraries.find(x=>x.id===id);if(!l)return;
  editingLibraryId=id;
  libThumbFile=null;libThumbCurrentUrl=l.thumbnail_url||null;
  document.getElementById('editLibraryName').value=l.name||'';
  document.getElementById('editLibraryDesc').value=l.description||'';
  const prev=document.getElementById('libThumbPreview');
  const placeholder=document.getElementById('libThumbPlaceholder');
  const actions=document.getElementById('libThumbActions');
  prev.querySelectorAll('img').forEach(img=>img.remove());
  if(l.thumbnail_url){
    const img=document.createElement('img');img.src=l.thumbnail_url;
    prev.insertBefore(img,placeholder);
    placeholder.style.display='none';actions.style.display='flex';
  } else {
    placeholder.style.display='flex';actions.style.display='none';
  }
  document.getElementById('editLibrarySheet').classList.add('show');
};
window.closeEditLibrary=function(){document.getElementById('editLibrarySheet').classList.remove('show');editingLibraryId=null;libThumbFile=null;};
window.handleLibThumb=function(input){
  const f=input.files[0];if(!f)return;
  if(f.size>5*1024*1024){showNotif('Max 5MB','warning');input.value='';return;}
  libThumbFile=f;
  const r=new FileReader();
  r.onload=ev=>{
    const prev=document.getElementById('libThumbPreview');
    const placeholder=document.getElementById('libThumbPlaceholder');
    prev.querySelectorAll('img').forEach(img=>img.remove());
    const img=document.createElement('img');img.src=ev.target.result;
    prev.insertBefore(img,placeholder);
    placeholder.style.display='none';
    document.getElementById('libThumbActions').style.display='flex';
  };
  r.readAsDataURL(f);
};
window.removeLibThumb=function(){
  const prev=document.getElementById('libThumbPreview');
  prev.querySelectorAll('img').forEach(img=>img.remove());
  document.getElementById('libThumbPlaceholder').style.display='flex';
  document.getElementById('libThumbActions').style.display='none';
  document.getElementById('libThumbInput').value='';
  libThumbFile=null;libThumbCurrentUrl=null;
};
window.saveLibrary=async function(){
  if(!editingLibraryId)return;
  const name=document.getElementById('editLibraryName').value.trim();
  const desc=document.getElementById('editLibraryDesc').value.trim();
  if(!name){showNotif('Name required','warning');return;}
  const btn=document.getElementById('saveLibraryBtn');btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';
  try{
    let thumbUrl=libThumbCurrentUrl;
    if(libThumbFile){
      const ext=libThumbFile.name.split('.').pop();
      const path=`library-thumbnails/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const{data,error:upErr}=await supabase.storage.from('media').upload(path,libThumbFile,{cacheControl:'3600',upsert:false});
      if(upErr)throw upErr;
      const{data:{publicUrl}}=supabase.storage.from('media').getPublicUrl(data.path);
      thumbUrl=publicUrl;
    }
    const{error}=await supabase.rpc('update_playlist',{
      p_playlist_id:editingLibraryId,
      p_firebase_uid:currentUser.uid,
      p_name:name,
      p_description:desc||null,
      p_thumbnail_url:thumbUrl||null
    });

    if(error)throw error;
    const idx=libraries.findIndex(x=>x.id===editingLibraryId);
    if(idx!==-1){libraries[idx].name=name;libraries[idx].description=desc;libraries[idx].thumbnail_url=thumbUrl||null;}
    closeEditLibrary();renderLibrariesGrid();showNotif('Library updated','success');
  }catch(err){console.error(err);showNotif('Failed to save','error');}
  btn.disabled=false;btn.innerHTML='<i class="fas fa-check"></i> Save';
};
document.getElementById('editLibrarySheet').addEventListener('click',e=>{if(e.target===e.currentTarget)closeEditLibrary();});

/* ── Edit Profile — now includes freely-editable Name & Username ── */
window.validateUsernameInput=function(input){
  const hint=document.getElementById('usernameHint');
  let v=input.value.replace(/[^a-zA-Z0-9_]/g,'').toLowerCase();
  if(v!==input.value)input.value=v;
  if(v.length===0){
    usernameIsValid=false;
    hint.textContent='Username is required.';
    hint.classList.add('error');
    return;
  }
  if(v.length<3){
    usernameIsValid=false;
    hint.textContent='Must be at least 3 characters.';
    hint.classList.add('error');
    return;
  }
  usernameIsValid=true;
  hint.textContent='Letters, numbers, and underscores only.';
  hint.classList.remove('error');
};

window.openEditProfile=function(){
  if(!currentUserData)return;
  const bio=currentUserData.bio||'';
  document.getElementById('bioInputEdit').value=bio;
  document.getElementById('bioCharCount').textContent=`${bio.length}/300`;
  document.getElementById('fullNameInputEdit').value=currentUserData.full_name||'';
  document.getElementById('usernameInputEdit').value=currentUserData.username||'';
  usernameIsValid=true;
  document.getElementById('usernameHint').textContent='Letters, numbers, and underscores only.';
  document.getElementById('usernameHint').classList.remove('error');
  const prev=document.getElementById('avatarPreviewCircle');
  const rb=document.getElementById('removeAvatarBtn');
  if(currentUserData.pfp){prev.innerHTML=`<img src="${currentUserData.pfp}">`;rb.style.display='flex';}
  else{prev.innerHTML=`<i class="fas fa-user"></i>`;rb.style.display='none';}
  selectedAvatarDataUrl=null;
  document.getElementById('editProfileSheet').classList.add('show');
};
window.closeEditProfile=function(){document.getElementById('editProfileSheet').classList.remove('show');selectedAvatarDataUrl=null;document.getElementById('fileInputAvatar').value='';};
window.handleAvatarSelect=function(event){
  const f=event.target.files[0];if(!f)return;
  if(f.size>2*1024*1024){showNotif('Max 2MB','warning');event.target.value='';return;}
  const r=new FileReader();
  r.onload=e=>{selectedAvatarDataUrl=e.target.result;document.getElementById('avatarPreviewCircle').innerHTML=`<img src="${selectedAvatarDataUrl}">`;document.getElementById('removeAvatarBtn').style.display='flex';};
  r.readAsDataURL(f);
};
window.removeAvatar=function(){selectedAvatarDataUrl='';document.getElementById('avatarPreviewCircle').innerHTML=`<i class="fas fa-user"></i>`;document.getElementById('removeAvatarBtn').style.display='none';document.getElementById('fileInputAvatar').value='';};
window.saveProfile=async function(){
  if(!currentUser||!isOwnProfile)return;

  const fullName=document.getElementById('fullNameInputEdit').value.trim();
  const username=document.getElementById('usernameInputEdit').value.trim().toLowerCase();
  const bio=document.getElementById('bioInputEdit').value.trim();

  if(!username||!usernameIsValid){showNotif('Please choose a valid username','warning');return;}

  const btn=document.getElementById('saveProfileBtn');btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';
  try{
    // Guard against clashing with another account's username before
    // writing, since usernames are now freely editable.
    if(username!==(currentUserData.username||'').toLowerCase()){
      const{data:clash}=await supabase.from('users').select('id').eq('username',username).neq('firebase_uid',currentUser.uid).maybeSingle();
      if(clash){
        showNotif('That username is already taken','error');
        btn.disabled=false;btn.innerHTML='<i class="fas fa-check"></i> Save';
        return;
      }
    }

    const pfpProvided=selectedAvatarDataUrl!==null;
    const{error}=await supabase.rpc('update_user_profile',{
      p_firebase_uid:currentUser.uid,
      p_bio:bio,
      p_pfp:pfpProvided?(selectedAvatarDataUrl||null):null,
      p_pfp_provided:pfpProvided,
      p_full_name:fullName||null,
      p_username:username
    });
    if(error)throw error;
    const{data:refreshed}=await supabase.from('users').select('*').eq('firebase_uid',currentUser.uid).single();
    if(refreshed){currentUserData=refreshed;viewingUserData=refreshed;}
    closeEditProfile();
    const{count:fc}=await supabase.from('subscriptions').select('*',{count:'exact',head:true}).eq('author_id',currentUserData.id);
    renderHero(currentUserData,fc||0);
    // Keep the URL's ?username= in sync so a share link / refresh
    // still resolves to this profile after a rename.
    if(getParam('username') && refreshed?.username){
      const url=new URL(location.href);
      url.searchParams.set('username',refreshed.username);
      history.replaceState(null,'',url);
    }
    showNotif('Profile updated','success');
  }catch(err){console.error(err);showNotif('Failed to save','error');}
  btn.disabled=false;btn.innerHTML='<i class="fas fa-check"></i> Save';
};
document.getElementById('editProfileSheet').addEventListener('click',e=>{if(e.target===e.currentTarget)closeEditProfile();});

onAuthStateChanged(auth,async user=>{currentUser=user||null;await loadProfile(user);});
