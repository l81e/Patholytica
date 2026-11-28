/* ══════════════════════════════════════
 STATE
══════════════════════════════════════ */
let libraries=[];
let activeLibrary=null;     // full detail object from get_playlist_detail
let activeLibraryMeta=null; // row from get_user_playlists (has is_owner)
let searchDebounce=null;
let addedArticleIds=new Set(); // articles just added in this search-sheet session (for UI state)

function escHtml(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function goBack(){if(document.referrer&&document.referrer.includes(location.host))history.back();else location.href='index.html';}
function autoResize(el){if(!el)return;el.style.height='auto';el.style.height=el.scrollHeight+'px';}
function showToast(msg,type='success'){
  const t=document.getElementById('toast');
  const icon=document.getElementById('toastIcon');
  document.getElementById('toastText').textContent=msg;
  t.className='toast '+type+' show';
  icon.className=type==='success'?'fas fa-check-circle':type==='warning'?'fas fa-exclamation-triangle':'fas fa-exclamation-circle';
  clearTimeout(t._t);
  t._t=setTimeout(()=>t.classList.remove('show'),3500);
}
function showProgress(label){document.getElementById('progressLabel').textContent=label;document.getElementById('progressOverlay').classList.add('show');}
function hideProgress(){document.getElementById('progressOverlay').classList.remove('show');}

/* ══════════════════════════════════════
 VIEW SWITCHING
══════════════════════════════════════ */
function showListView(){
  document.getElementById('listHdr').style.display='flex';
  document.getElementById('listView').classList.remove('hide');
  document.getElementById('createFab').style.display='flex';
  document.getElementById('detailHdr').style.display='none';
  document.getElementById('detailView').classList.remove('show');
  document.getElementById('detailToolbar').classList.remove('show');
  activeLibrary=null;activeLibraryMeta=null;
}
function showDetailView(){
  document.getElementById('listHdr').style.display='none';
  document.getElementById('listView').classList.add('hide');
  document.getElementById('createFab').style.display='none';
  document.getElementById('detailHdr').style.display='flex';
  document.getElementById('detailView').classList.add('show');
}
function closeDetail(){
  commitDetailEdits().then(()=>{showListView();loadLibraries();});
}

/* ══════════════════════════════════════
 LIST VIEW RENDER
══════════════════════════════════════ */
function renderLibraryList(){
  const wrap=document.getElementById('listView');
  document.getElementById('listHdrSub').textContent=`${libraries.length} librar${libraries.length!==1?'ies':'y'}`;
  if(libraries.length===0){
    wrap.innerHTML=`<div class="empty-state"><i class="fas fa-book"></i><p>No libraries yet.<br>Tap + to create your first one.</p></div>`;
    return;
  }
  wrap.innerHTML='';
  libraries.forEach(lib=>{
    const card=document.createElement('div');
    card.className='lib-card';
    card.onclick=()=>openLibrary(lib.id);
    const initial=(lib.name||'?')[0].toUpperCase();
    card.innerHTML=`
      <div class="lib-thumb">${lib.thumbnail_url?`<img src="${lib.thumbnail_url}">`:initial}</div>
      <div class="lib-card-info">
        <div class="lib-card-name">${escHtml(lib.name||'Untitled Library')}</div>
        <div class="lib-card-meta">
          <span>${lib.item_count} article${lib.item_count!==1?'s':''}</span>
          <span>·</span>
          <span>${lib.is_owner?'You':'@'+escHtml(lib.owner_username||'owner')}</span>
          ${lib.is_owner?'<span class="lib-badge">Owner</span>':'<span class="lib-badge collab">Collaborator</span>'}
        </div>
      </div>
      <i class="fas fa-chevron-right lib-card-chevron"></i>`;
    wrap.appendChild(card);
  });
}

/* ══════════════════════════════════════
 CREATE LIBRARY
══════════════════════════════════════ */
function openCreateSheet(){
  document.getElementById('createLibName').value='';
  document.getElementById('createLibDesc').value='';
  document.getElementById('createSheetOverlay').classList.add('show');
  setTimeout(()=>document.getElementById('createLibName').focus(),150);
}
function closeCreateSheet(){document.getElementById('createSheetOverlay').classList.remove('show');}
document.getElementById('createSheetOverlay').addEventListener('click',e=>{if(e.target===e.currentTarget)closeCreateSheet();});

async function submitCreateLibrary(){
  const name=document.getElementById('createLibName').value.trim();
  if(!name){showToast('Please enter a name','error');return;}
  if(!window._currentUser){showToast('Please log in first','error');return;}
  const desc=document.getElementById('createLibDesc').value.trim();
  closeCreateSheet();
  showProgress('Creating library…');
  try{
    await ensureSupabaseAuth();
    const{data:newId,error}=await supabase.rpc('insert_playlist',{
      p_firebase_uid:window._currentUser.uid,
      p_name:name,
      p_description:desc||null
    });
    if(error)throw error;
    hideProgress();
    showToast('Library created','success');
    await loadLibraries();
    openLibrary(newId);
  }catch(err){
    console.error('[create library]',err);
    hideProgress();
    showToast('Failed to create library','error');
  }
}

/* ══════════════════════════════════════
 LOAD LIBRARIES (list)
══════════════════════════════════════ */
async function loadLibraries(){
  if(!window._currentUser)return;
  try{
    await ensureSupabaseAuth();
    const{data,error}=await supabase.rpc('get_user_playlists',{p_firebase_uid:window._currentUser.uid});
    if(error)throw error;
    libraries=data||[];
    renderLibraryList();
  }catch(err){
    console.error('[load libraries]',err);
    document.getElementById('listView').innerHTML=`<div class="empty-state"><i class="fas fa-triangle-exclamation"></i><p>Couldn't load libraries.</p></div>`;
  }
}

/* ══════════════════════════════════════
 OPEN / RENDER LIBRARY DETAIL
══════════════════════════════════════ */
async function openLibrary(id){
  showProgress('Loading library…');
  try{
    await ensureSupabaseAuth();
    const{data,error}=await supabase.rpc('get_playlist_detail',{p_playlist_id:id,p_firebase_uid:window._currentUser.uid});
    if(error)throw error;
    activeLibrary=data;
    activeLibraryMeta=libraries.find(l=>l.id===id)||{is_owner:data.playlist.is_owner};
    hideProgress();
    showDetailView();
    renderLibraryDetail();
  }catch(err){
    console.error('[open library]',err);
    hideProgress();
    showToast('Failed to open library','error');
  }
}

function renderLibraryDetail(){
  if(!activeLibrary)return;
  const {playlist,items,collaborators}=activeLibrary;
  const isOwner=playlist.is_owner;

  document.getElementById('detailHdrTitle').textContent=playlist.name||'Untitled Library';
  document.getElementById('detailHdrSub').textContent=`${items.length} article${items.length!==1?'s':''}`;
  document.getElementById('deleteLibBtn').style.display=isOwner?'flex':'none';

  const nameInput=document.getElementById('detailNameInput');
  const descInput=document.getElementById('detailDescInput');
  nameInput.value=playlist.name||'';
  descInput.value=playlist.description||'';
  nameInput.disabled=!isOwner;
  descInput.disabled=!isOwner;
  nameInput.placeholder=isOwner?'Library name':'Untitled Library';
  descInput.placeholder=isOwner?'Add a description…':'';
  autoResize(nameInput);autoResize(descInput);

  document.getElementById('ownerChipAvatar').textContent=(playlist.owner_username||'?')[0].toUpperCase();
  document.getElementById('ownerChipName').textContent=isOwner?'You':'@'+(playlist.owner_username||'owner');

  renderCollaborators(collaborators,isOwner);
  renderArticleItems(items,isOwner || true /* collaborators can also remove per requirements */);

  document.getElementById('addArticleBtn').style.display='flex'; // owner + collaborators can add
}

function renderCollaborators(collaborators,isOwner){
  document.getElementById('collabCount').textContent=collaborators.length?`${collaborators.length}`:'';
  const strip=document.getElementById('collabStrip');
  strip.innerHTML='';
  if(collaborators.length===0){
    const note=document.createElement('div');
    note.className='collab-empty-note';
    note.textContent=isOwner?'No collaborators yet.':'No other collaborators.';
    strip.appendChild(note);
  } else {
    collaborators.forEach(c=>{
      const chip=document.createElement('div');
      chip.className='collab-chip';
      chip.innerHTML=`<div class="collab-chip-avatar">${c.pfp?`<img src="${c.pfp}">`:(c.username||'?')[0].toUpperCase()}</div><span>@${escHtml(c.username||'user')}</span>`;
      if(isOwner){
        const rm=document.createElement('button');
        rm.className='collab-chip-remove';
        rm.innerHTML='<i class="fas fa-times"></i>';
        rm.onclick=()=>removeCollaborator(c.user_id,c.username);
        chip.appendChild(rm);
      }
      strip.appendChild(chip);
    });
  }
  if(isOwner){
    const addChip=document.createElement('button');
    addChip.className='collab-add-chip';
    addChip.innerHTML='<i class="fas fa-plus"></i> Add';
    addChip.onclick=openCollabSheet;
    strip.appendChild(addChip);
  }
}

function renderArticleItems(items,canEdit){
  document.getElementById('articleCount').textContent=items.length?`${items.length}`:'';
  const wrap=document.getElementById('articlesListWrap');
  wrap.innerHTML='';
  if(items.length===0){
    wrap.innerHTML=`<div class="detail-empty"><i class="fas fa-file-circle-plus"></i><p>No articles in this library yet.<br>Tap + above to add some.</p></div>`;
    return;
  }
  items.forEach((it,idx)=>{
    const row=document.createElement('div');
    row.className='art-item-row';
    row.innerHTML=`
      <div class="art-item-num">${idx+1}</div>
      <div class="art-item-info">
        <div class="art-item-title">${escHtml(it.title||'(untitled)')}</div>
        <div class="art-item-meta">
          <span>by @${escHtml(it.author_username||'unknown')}</span>
          <span>·</span>
          <span><i class="fas fa-eye" style="font-size:9px;"></i> ${it.views||0}</span>
          <span>·</span>
          <span><i class="fas fa-heart" style="font-size:9px;"></i> ${it.likes||0}</span>
        </div>
      </div>
      ${canEdit?`<button class="art-item-remove" onclick="removeArticleItem(${it.item_id})"><i class="fas fa-trash"></i></button>`:''}
    `;
    wrap.appendChild(row);
  });
}

/* ══════════════════════════════════════
 EDIT NAME/DESC (debounced-ish: commit on blur / close)
══════════════════════════════════════ */
document.getElementById('detailNameInput').addEventListener('input',function(){autoResize(this);});
document.getElementById('detailDescInput').addEventListener('input',function(){autoResize(this);});

async function commitDetailEdits(){
  if(!activeLibrary||!activeLibrary.playlist.is_owner)return;
  const nameInput=document.getElementById('detailNameInput');
  const descInput=document.getElementById('detailDescInput');
  const newName=nameInput.value.trim();
  const newDesc=descInput.value.trim();
  if(newName===activeLibrary.playlist.name&&newDesc===(activeLibrary.playlist.description||''))return;
  if(!newName)return; // don't save an empty name
  try{
    await ensureSupabaseAuth();
    const{error}=await supabase.rpc('update_playlist_meta',{
      p_playlist_id:activeLibrary.playlist.id,
      p_firebase_uid:window._currentUser.uid,
      p_name:newName,
      p_description:newDesc||null
    });
    if(error)console.error('[update library meta]',error);
  }catch(err){console.error('[update library meta]',err);}
}

/* ══════════════════════════════════════
 COLLABORATORS: add / remove
══════════════════════════════════════ */
function openCollabSheet(){
  document.getElementById('collabUsernameInput').value='';
  document.getElementById('collabSheetOverlay').classList.add('show');
  setTimeout(()=>document.getElementById('collabUsernameInput').focus(),150);
}
function closeCollabSheet(){document.getElementById('collabSheetOverlay').classList.remove('show');}
document.getElementById('collabSheetOverlay').addEventListener('click',e=>{if(e.target===e.currentTarget)closeCollabSheet();});

async function submitAddCollaborator(){
  const username=document.getElementById('collabUsernameInput').value.trim().replace(/^@/,'');
  if(!username){showToast('Enter a username','error');return;}
  if(!activeLibrary){return;}
  closeCollabSheet();
  showProgress('Adding collaborator…');
  try{
    await ensureSupabaseAuth();
    const{data,error}=await supabase.rpc('add_playlist_collaborator',{
      p_playlist_id:activeLibrary.playlist.id,
      p_username:username,
      p_firebase_uid:window._currentUser.uid
    });
    if(error)throw error;
    hideProgress();
    showToast(`@${username} added`,'success');
    await refreshActiveLibrary();
  }catch(err){
    console.error('[add collaborator]',err);
    hideProgress();
    const msg=(err&&err.message)||'';
    showToast(msg.includes('No user found')?'No user with that username':'Failed to add collaborator','error');
  }
}

async function removeCollaborator(userId,username){
  if(!activeLibrary)return;
  showProgress('Removing…');
  try{
    await ensureSupabaseAuth();
    const{error}=await supabase.rpc('remove_playlist_collaborator',{
      p_playlist_id:activeLibrary.playlist.id,
      p_user_id:userId,
      p_firebase_uid:window._currentUser.uid
    });
    if(error)throw error;
    hideProgress();
    showToast(`@${username} removed`,'success');
    await refreshActiveLibrary();
  }catch(err){
    console.error('[remove collaborator]',err);
    hideProgress();
    showToast('Failed to remove collaborator','error');
  }
}

/* ══════════════════════════════════════
 ARTICLES: search / add / remove
══════════════════════════════════════ */
function openArticleSearchSheet(){
  document.getElementById('articleSearchInput').value='';
  document.getElementById('articleSearchResults').innerHTML='';
  addedArticleIds=new Set((activeLibrary?.items||[]).map(it=>it.article_id));
  document.getElementById('articleSheetOverlay').classList.add('show');
  runArticleSearch('');
  setTimeout(()=>document.getElementById('articleSearchInput').focus(),150);
}
function closeArticleSearchSheet(){
  document.getElementById('articleSheetOverlay').classList.remove('show');
  refreshActiveLibrary();
}
document.getElementById('articleSheetOverlay').addEventListener('click',e=>{if(e.target===e.currentTarget)closeArticleSearchSheet();});

document.getElementById('articleSearchInput').addEventListener('input',function(){
  clearTimeout(searchDebounce);
  const q=this.value;
  searchDebounce=setTimeout(()=>runArticleSearch(q),300);
});

async function runArticleSearch(query){
  const wrap=document.getElementById('articleSearchResults');
  wrap.innerHTML='<div class="search-loading">Searching…</div>';
  try{
    await ensureSupabaseAuth();
    const{data,error}=await supabase.rpc('search_articles',{p_query:query||'',p_limit:30});
    if(error)throw error;
    renderArticleSearchResults(data||[]);
  }catch(err){
    console.error('[search articles]',err);
    wrap.innerHTML='<div class="search-empty">Search failed. Try again.</div>';
  }
}

function renderArticleSearchResults(results){
  const wrap=document.getElementById('articleSearchResults');
  wrap.innerHTML='';
  if(results.length===0){
    wrap.innerHTML='<div class="search-empty">No articles found.</div>';
    return;
  }
  results.forEach(r=>{
    const already=addedArticleIds.has(r.id);
    const row=document.createElement('div');
    row.className='search-result-row';
    row.innerHTML=`
      <div class="search-result-info">
        <div class="search-result-title">${escHtml(r.title||'(untitled)')}</div>
        <div class="search-result-meta">by @${escHtml(r.author_username||'unknown')} · ${r.views||0} views</div>
      </div>
      <button class="search-result-add ${already?'added':''}" data-art="${r.id}">
        <i class="fas fa-${already?'check':'plus'}"></i>
      </button>`;
    row.querySelector('.search-result-add').addEventListener('click',(e)=>{
      e.stopPropagation();
      toggleArticleInLibrary(r.id,e.currentTarget);
    });
    wrap.appendChild(row);
  });
}

async function toggleArticleInLibrary(articleId,btnEl){
  if(!activeLibrary)return;
  const alreadyAdded=addedArticleIds.has(articleId);
  btnEl.disabled=true;
  try{
    await ensureSupabaseAuth();
    if(!alreadyAdded){
      const{error}=await supabase.rpc('add_article_to_playlist',{
        p_playlist_id:activeLibrary.playlist.id,
        p_article_id:articleId,
        p_firebase_uid:window._currentUser.uid
      });
      if(error)throw error;
      addedArticleIds.add(articleId);
      btnEl.classList.add('added');
      btnEl.querySelector('i').className='fas fa-check';
    } else {
      const item=activeLibrary.items.find(it=>it.article_id===articleId);
      if(item){
        const{error}=await supabase.rpc('remove_article_from_playlist',{
          p_item_id:item.item_id,
          p_firebase_uid:window._currentUser.uid
        });
        if(error)throw error;
      }
      addedArticleIds.delete(articleId);
      btnEl.classList.remove('added');
      btnEl.querySelector('i').className='fas fa-plus';
    }
    // keep local activeLibrary.items loosely in sync so counts feel live;
    // full authoritative refresh happens when the sheet closes
  }catch(err){
    console.error('[toggle article]',err);
    showToast('Action failed','error');
  }finally{
    btnEl.disabled=false;
  }
}

async function removeArticleItem(itemId){
  if(!activeLibrary)return;
  showProgress('Removing article…');
  try{
    await ensureSupabaseAuth();
    const{error}=await supabase.rpc('remove_article_from_playlist',{
      p_item_id:itemId,
      p_firebase_uid:window._currentUser.uid
    });
    if(error)throw error;
    hideProgress();
    showToast('Article removed','success');
    await refreshActiveLibrary();
  }catch(err){
    console.error('[remove article]',err);
    hideProgress();
    showToast('Failed to remove article','error');
  }
}

async function refreshActiveLibrary(){
  if(!activeLibrary)return;
  try{
    await ensureSupabaseAuth();
    const{data,error}=await supabase.rpc('get_playlist_detail',{p_playlist_id:activeLibrary.playlist.id,p_firebase_uid:window._currentUser.uid});
    if(error)throw error;
    activeLibrary=data;
    renderLibraryDetail();
  }catch(err){
    console.error('[refresh library]',err);
  }
}

/* ══════════════════════════════════════
 DELETE LIBRARY
══════════════════════════════════════ */
function confirmDeleteLibrary(){
  if(!activeLibrary)return;
  document.getElementById('confirmLibName').textContent=`"${activeLibrary.playlist.name||'this library'}"`;
  document.getElementById('confirmSheetOverlay').classList.add('show');
}
function closeConfirmSheet(){document.getElementById('confirmSheetOverlay').classList.remove('show');}
document.getElementById('confirmSheetOverlay').addEventListener('click',e=>{if(e.target===e.currentTarget)closeConfirmSheet();});

async function submitDeleteLibrary(){
  if(!activeLibrary)return;
  closeConfirmSheet();
  showProgress('Deleting library…');
  try{
    await ensureSupabaseAuth();
    const{error}=await supabase.rpc('delete_playlist',{
      p_playlist_id:activeLibrary.playlist.id,
      p_firebase_uid:window._currentUser.uid
    });
    if(error)throw error;
    hideProgress();
    showToast('Library deleted','success');
    showListView();
    await loadLibraries();
  }catch(err){
    console.error('[delete library]',err);
    hideProgress();
    showToast('Failed to delete library','error');
  }
      }
