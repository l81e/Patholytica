const LS_SAVED_KEY = 'patholytica_saved_libs';
function getSavedLibs(){
  try{ const raw=JSON.parse(localStorage.getItem(LS_SAVED_KEY)||'[]'); return Array.isArray(raw)?raw:[]; }catch(e){ return []; }
}
function setSavedLibs(list){
  try{ localStorage.setItem(LS_SAVED_KEY, JSON.stringify(list)); }catch(e){}
}
function isLibSaved(id){ return getSavedLibs().some(l=>String(l.id)===String(id)); }
function addSavedLib(lib){
  const list=getSavedLibs().filter(l=>String(l.id)!==String(lib.id));
  list.unshift({ id:lib.id, name:lib.name||'Untitled Library', thumbnail_url:lib.thumbnail_url||null, _count:lib._count||0, saved_at:Date.now() });
  setSavedLibs(list);
}
function removeSavedLib(id){ setSavedLibs(getSavedLibs().filter(l=>String(l.id)!==String(id))); }

window.handleBookmarkBtn = function(btn){
  const panel = document.getElementById('savedPanel');
  const isOpen = panel.classList.contains('open');
  window.closeSettings();
  document.getElementById('notifPanel').classList.remove('open');
  if(isOpen){ panel.classList.remove('open'); return; }
  const r = btn.getBoundingClientRect();
  panel.style.top  = (r.bottom + 8) + 'px';
  let left = r.right - 320;
  if(left < 8) left = 8;
  panel.style.left  = left + 'px';
  panel.style.right = 'auto';
  panel.classList.add('open');
  setTimeout(()=>document.addEventListener('click', function oc(e){
    if(!panel.contains(e.target) && !btn.contains(e.target)){ panel.classList.remove('open'); }
    document.removeEventListener('click', oc);
  }, 10));
  renderSavedPanel();
};

function renderSavedPanel(){
  const list = document.getElementById('savedList');
  const libs = getSavedLibs();
  if(!libs.length){
    list.innerHTML=`<div class="saved-empty"><i class="fas fa-bookmark"></i><p>No saved libraries yet</p></div>`;
    return;
  }
  list.innerHTML = libs.map(lib=>{
    const cnt = lib._count||0;
    const thumb = lib.thumbnail_url
      ? `<img src="${esc(lib.thumbnail_url)}" alt="">`
      : `<i class="fas fa-layer-group"></i>`;
    return `<div class="saved-item" data-id="${esc(String(lib.id))}">
      <div class="saved-item-thumb" onclick="window.openCardPreview('library','${esc(String(lib.id))}');document.getElementById('savedPanel').classList.remove('open');">${thumb}</div>
      <div class="saved-item-info" onclick="window.openCardPreview('library','${esc(String(lib.id))}');document.getElementById('savedPanel').classList.remove('open');">
        <div class="saved-item-name">${esc(lib.name||'Untitled')}</div>
        <div class="saved-item-meta">${cnt} article${cnt!==1?'s':''}</div>
      </div>
      <button class="saved-item-remove" title="Remove" onclick="window._removeSavedFromPanel(event,'${esc(String(lib.id))}')">
        <i class="fas fa-times"></i>
      </button>
    </div>`;
  }).join('');
}

window._removeSavedFromPanel = function(e, id){
  e.stopPropagation();
  removeSavedLib(id);
  if(typeof userFavouritesLocalSync==='function') userFavouritesLocalSync();
  renderSavedPanel();
  showToast('Removed from saved');
  if(typeof window._refreshLibraryBadges==='function') window._refreshLibraryBadges();
};

window.esc=function(s){ const d=document.createElement('div');d.textContent=s;return d.innerHTML; };
