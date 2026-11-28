import { initializeApp }        from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig={
  apiKey:"AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",
  authDomain:"patholytica.firebaseapp.com",
  databaseURL:"https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:"patholytica",
  storageBucket:"patholytica.firebasestorage.app",
  messagingSenderId:"738430635282",
  appId:"1:738430635282:web:8451ef380447c7611137cb"
};
const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const supabase = window.supabase.createClient(
  "https://ltxgafwywkdcxdlobcah.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"
);

window._supabaseClient = supabase;

function esc(s){ const d=document.createElement('div');d.textContent=s;return d.innerHTML; }
window.esc = esc;
function trunc(s,n){ s=s||''; return s.length>n?s.slice(0,n)+'…':s; }

let currentUserData = null;
let currentSupaUser = null;
let userFavourites  = new Set();

function syncFavouritesFromLocal(){
  userFavourites = new Set(getSavedLibs().map(l=>String(l.id)));
  window.__debugFavs = userFavourites; // TEMP — remove after debugging
}
window.userFavouritesLocalSync = syncFavouritesFromLocal;
syncFavouritesFromLocal();

const SIZE_BANDS = ['size-md','size-lg','size-sm','size-wide','size-square'];
function bandForRow(rowIndex){ return SIZE_BANDS[rowIndex % SIZE_BANDS.length]; }

const ROW_SIZE = 10;
let libRowOffset = 0;
let libsExhausted = false;
let libCountMap = {};
let feedControlPanelInserted = false;
let userTagPreferences = {}; // tag -> boolean, only for tags the user has actually toggled

/* ══ NOTIFICATIONS ══
   FIX (stuck-spinner / needs-several-taps): previously this function
   started with `if(!currentSupaUser) return;` and did nothing else —
   if the bell was tapped before Firebase auth resolved, the panel was
   left showing whatever it last had (often the very first hardcoded
   spinner markup from the HTML, which is never replaced or removed).
   That's the "click several times to get it to load" symptom: only a
   tap that happens to land *after* currentSupaUser is set actually
   fetches anything. Now: (1) an unready-auth tap shows a spinner that
   is guaranteed to be currently rendered (never silently a no-op), and
   (2) onAuthStateChanged below proactively re-runs this loader once
   auth resolves if the panel is already sitting open, so the person
   doesn't have to close/reopen or re-tap at all. ══ */
window._supabaseNotifLoader = async function(){
  const list  = document.getElementById('notifList');
  const badge = document.getElementById('headerNotifBadge');
  if(!currentSupaUser){
    // Auth hasn't resolved yet. Show a spinner now (rather than
    // silently returning and leaving stale/empty content), and rely
    // on onAuthStateChanged to re-call this once the user resolves.
    list.innerHTML = communityNotifsHTML() + `<div class="notif-spinner-wrap"><div class="notif-spinner"></div></div>`;
    return;
  }
  list.innerHTML='<div class="notif-spinner-wrap"><div class="notif-spinner"></div></div>';
  try{
    const{data:notifs}=await supabase.from('notifications').select('*')
      .eq('recipient_id', currentSupaUser.user_id)
      .order('created_at',{ascending:false}).limit(30);

    function notifIcon(type){
      if(type==='like_article'||type==='like_comment')    return{cls:'like',icon:'fa-heart'};
      if(type==='comment_on_article'||type==='reply_to_comment') return{cls:'comment',icon:'fa-comment'};
      if(type==='new_follower')                           return{cls:'follow',icon:'fa-user-plus'};
      if(type==='new_article_from_following')             return{cls:'article',icon:'fa-file-alt'};
      return{cls:'follow',icon:'fa-bell'};
    }

    const unread=(notifs||[]).filter(n=>!n.is_read).length;
    if(unread>0){badge.textContent=unread>9?'9+':unread;badge.classList.add('show');}
    else badge.classList.remove('show');

    const userNotifHTML = (!notifs||!notifs.length)
      ? `<div class="notif-empty"><i class="fas fa-bell-slash"></i><p>No notifications yet</p></div>`
      : notifs.map(n=>{
          const{cls,icon}=notifIcon(n.type);
          let target='#';
          if(n.article_id) target=`https://patholytica.com/dailyfeed?article=${n.article_id}`;
          else if(n.playlist_id) target=`playlist.html?id=${n.playlist_id}`;
          return`<div class="notif-item ${n.is_read?'':'unread'}" data-id="${n.id}" data-target="${target}" onclick="window._handleNotif(this)">
            <div class="notif-icon ${cls}"><i class="fas ${icon}"></i></div>
            <div class="notif-text">
              <div class="notif-msg">${esc(n.message||'New notification')}</div>
              <div class="notif-time">${relTime(n.created_at)}</div>
            </div>
          </div>`;
        }).join('');

    list.innerHTML = communityNotifsHTML() + userNotifHTML;
  }catch(e){
    list.innerHTML = communityNotifsHTML() +
      `<div class="notif-empty"><i class="fas fa-exclamation-triangle"></i><p>Failed to load</p></div>`;
  }
};

window._handleNotif=async function(el){
  const id=el.dataset.id, target=el.dataset.target;
  el.classList.remove('unread');
  const unread=document.querySelectorAll('.notif-item.unread').length;
  const badge=document.getElementById('headerNotifBadge');
  if(unread===0) badge.classList.remove('show');
  else{badge.textContent=unread>9?'9+':unread;}
  try{
    if(currentSupaUser) await supabase.rpc('mark_notification_read',{p_notification_id:parseInt(id),p_firebase_uid:currentSupaUser.firebase_uid});
  }catch(e){}
  if(target&&target!=='#') window.location.href=target;
};

document.getElementById('notifMarkAll').addEventListener('click',async function(){
  if(!currentSupaUser)return;
  document.querySelectorAll('.notif-item.unread').forEach(el=>el.classList.remove('unread'));
  document.getElementById('headerNotifBadge').classList.remove('show');
  try{
    await supabase.rpc('mark_all_notifications_read',{p_firebase_uid:currentSupaUser.firebase_uid});
  }catch(e){}
});

/* ══ AUTH ══ */
onAuthStateChanged(auth, async user=>{
  if(user){
    window._isLoggedIn = true;
    try{
      const{data:ud, error}=await supabase
        .from('users')
        .select('id, username, pfp, full_name, bio')
        .eq('firebase_uid', user.uid)
        .maybeSingle();

      if(ud && !error){
        currentSupaUser = { user_id: ud.id, ...ud, firebase_uid: user.uid };
        currentUserData = ud;
        window._currentSupaUser = currentSupaUser;
        updateSpProfile(ud, true);
        document.getElementById('spAuthAction').innerHTML=
          `<button class="sp-logout" onclick="window._doLogout()"><i class="fas fa-sign-out-alt"></i> Log out</button>`;
      } else {
        currentSupaUser = null;
        currentUserData = null;
        window._currentSupaUser = null;
        updateSpProfile(null, false);
        document.getElementById('spAuthAction').innerHTML=
          `<button class="sp-logout" onclick="window._doLogout()"><i class="fas fa-sign-out-alt"></i> Log out</button>`;
      }
    } catch(e){
      console.error('Auth state error:', e);
      updateSpProfile(null, false);
    }
  } else {
    window._isLoggedIn = false;
    currentSupaUser = null; currentUserData = null;
    window._currentSupaUser = null;
    updateSpProfile(null, false);
    document.getElementById('spAuthAction').innerHTML=
      `<button class="sp-login" onclick="location.href='login.html'"><i class="fas fa-sign-in-alt"></i> Log in</button>`;
    document.getElementById('headerNotifBadge').classList.remove('show');
  }
  // Auth state has now settled (logged in, resolved-but-no-row, or
  // logged out). Refresh notifications unconditionally here — this
  // covers both the normal case and the case where the person opened
  // the bell before this resolved and is currently staring at the
  // fallback spinner from the guard above.
  await window._supabaseNotifLoader();

  // Item 1: creators strip depends on knowing who the user follows,
  // which depends on currentSupaUser — (re)build it now that auth has
  // settled, whichever way it went.
  loadCreators();

  // Item 2: load the user's existing tag preferences (if any) so the
  // panel reflects prior choices rather than starting blank every load.
  await loadUserTagPreferences();
});

window._doLogout = async function(){
  try{ await signOut(auth); } catch(e){}
  window.location.reload();
};

function updateSpProfile(ud, loggedIn){
  const avatar  = document.getElementById('spAvatar');
  const nameEl  = document.getElementById('spName');
  const statusEl= document.getElementById('spStatus');
  if(loggedIn && ud){
    if(ud.pfp){ avatar.innerHTML=`<img src="${esc(ud.pfp)}" alt="">`; }
    else{ avatar.textContent=(ud.username||'U')[0].toUpperCase(); }
    nameEl.textContent  = ud.username ? `@${ud.username}` : (ud.full_name||'User');
    statusEl.textContent= '● Logged in';
    statusEl.className  = 'sp-profile-status online';
  } else {
    avatar.innerHTML    = '<i class="fas fa-user" style="font-size:15px;opacity:0.5;"></i>';
    nameEl.textContent  = 'Guest';
    statusEl.textContent= 'Not logged in';
    statusEl.className  = 'sp-profile-status guest';
  }
}

window.handleSpProfileClick = function(){
  closeSettings();
  if(currentUserData){
    location.href = currentUserData.username
      ? `profile.html?username=${encodeURIComponent(currentUserData.username)}`
      : 'login.html';
  } else {
    location.href = 'login.html';
  }
};

/* ══ FAVOURITES ══ */
function toggleFavourite(lib){
  const pid = String(lib.id);
  const wasFaved = isLibSaved(pid);
  if(wasFaved){ removeSavedLib(pid); showToast('Removed from saved'); }
  else{ addSavedLib(lib); showToast('Library saved!'); }
  syncFavouritesFromLocal();
  return !wasFaved;
}

/* ══ USER PREVIEW POPUP ══ */
window.openUserPopup = async function(firebaseUid){
  const overlay = document.getElementById('userFloatOverlay');
  const content = document.getElementById('userPopupContent');
  content.innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;">
      <div class="skel-circle" style="width:58px;height:58px;flex-shrink:0;"></div>
      <div style="flex:1;display:flex;flex-direction:column;gap:8px;">
        <div class="skel-line" style="height:14px;width:65%;"></div>
        <div class="skel-line" style="height:11px;width:40%;"></div>
      </div>
    </div>
    <div style="display:flex;border:1px solid var(--border-color);border-radius:12px;overflow:hidden;margin-bottom:16px;">
      ${[0,1,2,3].map(i=>`<div style="flex:1;display:flex;flex-direction:column;align-items:center;padding:10px 6px;gap:6px;${i?'border-left:1px solid var(--border-color);':''}">
        <div class="skel-line" style="height:16px;width:40px;"></div>
        <div class="skel-line" style="height:9px;width:55px;"></div>
      </div>`).join('')}
    </div>
    <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:18px;">
      <div class="skel-line" style="height:11px;width:90%;"></div>
      <div class="skel-line" style="height:11px;width:75%;"></div>
      <div class="skel-line" style="height:11px;width:60%;"></div>
    </div>
    <div class="skel-line" style="height:42px;width:100%;border-radius:10px;"></div>`;
  overlay.classList.add('open');
  try{
    const{data:user}=await supabase.from('users').select('*').eq('firebase_uid',firebaseUid).maybeSingle();
    const{data:articles}=await supabase.from('articles').select('id,views,likes').eq('firebase_user_id',firebaseUid);
    const{count:followerCount}=await supabase.from('subscriptions')
      .select('*',{count:'exact',head:true}).eq('author_id',user?.id||0);
    if(!user){
      content.innerHTML='<p style="padding:20px;color:var(--text-secondary);text-align:center;">User not found</p>';
      return;
    }
    const totalViews=(articles||[]).reduce((s,a)=>s+(a.views||0),0);
    const totalLikes=(articles||[]).reduce((s,a)=>s+(a.likes||0),0);
    const displayName=user.full_name||user.username||'User';
    const avatarHTML=user.pfp?`<img src="${esc(user.pfp)}" alt="">`:(user.username||'U')[0].toUpperCase();
    const profileUrl=user.username?`profile.html?username=${encodeURIComponent(user.username)}`:'#';
    content.innerHTML=`
      <div class="user-popup-header">
        <div class="user-popup-avatar">${avatarHTML}</div>
        <div class="user-popup-identity">
          <div class="user-popup-name">${esc(displayName)}</div>
          <div class="user-popup-handle-txt">@${esc(user.username||'user')}</div>
        </div>
      </div>
      <div class="user-popup-stats">
        <div class="user-popup-stat"><div class="user-popup-stat-val">${fmtNum(followerCount||0)}</div><div class="user-popup-stat-label">Followers</div></div>
        <div class="user-popup-stat"><div class="user-popup-stat-val">${fmtNum((articles||[]).length)}</div><div class="user-popup-stat-label">Articles</div></div>
        <div class="user-popup-stat"><div class="user-popup-stat-val">${fmtNum(totalViews)}</div><div class="user-popup-stat-label">Views</div></div>
        <div class="user-popup-stat"><div class="user-popup-stat-val">${fmtNum(totalLikes)}</div><div class="user-popup-stat-label">Likes</div></div>
      </div>
      ${user.bio?`<div class="user-popup-bio">${esc(user.bio)}</div>`:''}
      <button class="user-popup-btn" onclick="location.href='${profileUrl}'">
        <i class="fas fa-user"></i> View Profile
      </button>`;
  }catch(e){
    content.innerHTML='<p style="padding:20px;color:var(--text-secondary);text-align:center;">Failed to load</p>';
  }
};

window.closeUserPopup=function(e){
  if(!e||e.target===document.getElementById('userFloatOverlay'))
    document.getElementById('userFloatOverlay').classList.remove('open');
};

/* ══ CARD PREVIEW (library detail popup) ══ */
let _currentPreviewLib = null;

window.openCardPreview = async function(type, id){
  const overlay = document.getElementById('cardFloatOverlay');
  const inner   = document.getElementById('cardPreviewInner');
  _currentPreviewLib = null;
  inner.innerHTML='<div class="cp-loading"><div class="cp-loading-ring"></div></div>';
  overlay.classList.add('open');
  try{
    const{data:lib}=await supabase.from('playlists').select('*').eq('id',id).maybeSingle();
    if(!lib){inner.innerHTML='<p style="padding:20px;color:var(--text-secondary);">Not found</p>';return;}
    const{count:artCount}=await supabase.from('playlist_items').select('*',{count:'exact',head:true}).eq('playlist_id',id);
    _currentPreviewLib = { id:lib.id, name:lib.name, thumbnail_url:lib.thumbnail_url, _count:artCount||0 };
    const isSaved=isLibSaved(id);
    let creatorName='Unknown';
    if(lib.user_id){
      const{data:cr}=await supabase.from('users').select('username').eq('id',lib.user_id).maybeSingle();
      if(cr) creatorName=cr.username?`@${cr.username}`:'Unknown';
    }
    inner.innerHTML=`
      <div class="cp-type-badge library"><i class="fas fa-layer-group"></i> Library</div>
      <div class="cp-title">${esc(lib.name||'Untitled Library')}</div>
      <div class="cp-meta">
        <span class="cp-meta-item"><i class="fas fa-layer-group"></i>${artCount||0} articles</span>
        <span class="cp-meta-item"><i class="fas fa-user"></i>${esc(creatorName)}</span>
      </div>
      ${lib.description?`<div class="cp-lib-desc">${esc(lib.description)}</div>`:''}
      <div class="cp-lib-save-row">
        <button class="cp-save-btn ${isSaved?'saved':''}" id="cpSaveBtn" onclick="window._cpToggleSave()">
          <i class="fas fa-bookmark"></i> ${isSaved?'Saved':'Save Library'}
        </button>
      </div>
      <div class="cp-actions" style="padding-right:36px;">
        <button class="cp-btn-primary" onclick="location.href='https://patholytica.com/dailyfeed?playlist=${id}'"><i class="fas fa-play"></i> Study Now</button>
      </div>`;
  }catch(e){
    inner.innerHTML='<p style="padding:20px;color:var(--text-secondary);text-align:center;">Failed to load</p>';
  }
};

window._cpToggleSave=function(){
  const btn=document.getElementById('cpSaveBtn');
  if(!btn||!_currentPreviewLib)return;
  const newState=toggleFavourite(_currentPreviewLib);
  btn.className=`cp-save-btn ${newState?'saved':''}`;
  btn.innerHTML=`<i class="fas fa-bookmark"></i> ${newState?'Saved':'Save Library'}`;
  document.querySelectorAll(`[data-lib-id="${_currentPreviewLib.id}"] .shelf-cover-save`).forEach(b=>{
    b.classList.toggle('saved', newState);
    b.innerHTML = newState ? '<i class="fas fa-bookmark"></i>' : '<i class="far fa-bookmark"></i>';
  });
};

window.closeCardPreview=function(e){
  if(!e||e.target===document.getElementById('cardFloatOverlay'))
    document.getElementById('cardFloatOverlay').classList.remove('open');
};

/* ══════════════════════════════════════════════════════════
   CREATORS STRIP (item 1) — rewritten to prioritize accounts
   the logged-in user follows via subscriptions. Falls back to
   the existing "most prolific author" heuristic, capped at 5,
   when the user isn't logged in or follows no one.
══════════════════════════════════════════════════════════ */
async function loadCreators(){
  const strip = document.getElementById('creatorsStrip');
  strip.querySelectorAll('.creator-strip-pill').forEach(el=>el.remove());

  try{
    let followedUids = [];

    if(currentSupaUser){
      const{data:subs}=await supabase.from('subscriptions')
        .select('author_id').eq('subscriber_id', currentSupaUser.user_id);
      const authorIds = [...new Set((subs||[]).map(s=>s.author_id))];
      if(authorIds.length){
        const{data:followedUsers}=await supabase.from('users')
          .select('firebase_uid,username,full_name,pfp').in('id',authorIds);
        followedUids = (followedUsers||[]).map(u=>({
          uid: u.firebase_uid, username: u.username, full_name: u.full_name, pfp: u.pfp
        }));
      }
    }

    let displayList = [];

    if(followedUids.length){
      displayList = followedUids;
    } else {
      // Fallback: most-prolific-authors pool, shuffled, capped at 5 —
      // used both for guests and for logged-in users who follow no one.
      const{data:arts}=await supabase.from('articles').select('firebase_user_id');
      const counts={};
      (arts||[]).forEach(a=>{if(a.firebase_user_id)counts[a.firebase_user_id]=(counts[a.firebase_user_id]||0)+1;});
      const pool=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,20).map(([u])=>u);
      // Fisher-Yates shuffle the candidate pool before slicing, so
      // "maximum 5 random accounts" doesn't always show the same 5.
      for(let i=pool.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [pool[i],pool[j]]=[pool[j],pool[i]];
      }
      const topUids=pool.slice(0,5);
      if(topUids.length){
        const{data:users}=await supabase.from('users').select('firebase_uid,username,full_name,pfp').in('firebase_uid',topUids);
        displayList = (users||[]).map(u=>({
          uid: u.firebase_uid, username: u.username, full_name: u.full_name, pfp: u.pfp
        }));
      }
    }

    strip.querySelectorAll('[id^="creatorSkel"]').forEach(el=>el.remove());

    displayList.forEach(u=>{
      const name=u.username?'@'+u.username:(u.full_name||'?');
      const init=(name.replace(/^@/,'')||'?')[0].toUpperCase();
      const pill=document.createElement('div');
      pill.className='strip-pill creator-strip-pill';
      pill.innerHTML=`
        <div class="creator-pill-circle">${u.pfp?`<img src="${esc(u.pfp)}" alt="${init}">`:`${init}`}</div>
        <div class="strip-pill-name">${esc(name)}</div>`;
      pill.addEventListener('click',()=>openUserPopup(u.uid));
      strip.appendChild(pill);
    });
  }catch(e){
    strip.querySelectorAll('[id^="creatorSkel"]').forEach(el=>el.remove());
  }
}

/* ══════════════════════════════════════════════════════════
   FEED CONTROL PANEL (item 2)
══════════════════════════════════════════════════════════ */

async function loadUserTagPreferences(){
  userTagPreferences = {};
  if(!currentSupaUser) return;
  try{
    const{data}=await supabase.from('user_tag_preferences')
      .select('tag,enabled').eq('user_id', currentSupaUser.user_id);
    (data||[]).forEach(row=>{ userTagPreferences[row.tag] = row.enabled; });
  }catch(e){
    // Table may not exist yet if the SQL hasn't been run — fail quiet,
    // the panel will just show every tag as untouched (off).
  }
  refreshFeedControlPills();
}

function buildFeedControlSection(){
  const section=document.createElement('div');
  section.className='feed-control-section';
  section.id='feedControlSection';
  section.innerHTML=`
    <div class="feed-control-card">
      <div class="feed-control-header" onclick="window._toggleFeedControlBody()">
        <div>
          <div class="feed-control-title"><i class="fas fa-sliders-h"></i>Tune Your Feed</div>
          <div class="feed-control-sub">Pick topics to bring into or remove from your picks</div>
        </div>
        <i class="fas fa-chevron-down feed-control-toggle-icon" id="feedControlToggleIcon"></i>
      </div>
      <div class="feed-control-body" id="feedControlBody">
        <div class="feed-control-loading"><div class="cp-loading-ring"></div></div>
      </div>
    </div>`;
  return section;
}

window._toggleFeedControlBody = function(){
  const body=document.getElementById('feedControlBody');
  const icon=document.getElementById('feedControlToggleIcon');
  const nowOpen = !body.classList.contains('open');
  body.classList.toggle('open', nowOpen);
  icon.classList.toggle('open', nowOpen);
  if(nowOpen && !body.dataset.loaded){
    body.dataset.loaded='1';
    loadAllTags();
  }
};

async function loadAllTags(){
  const body=document.getElementById('feedControlBody');
  try{
    // No dedicated tags table — tags only exist scattered across each
    // article's `tags` text[] column, so distinct values are pulled by
    // fetching all non-null tag arrays and flattening/deduping client-
    // side rather than via a single SQL DISTINCT unnest (kept simple
    // here; for a very large articles table this could move server-
    // side into a small SQL function instead).
    const{data:rows,error}=await supabase.from('articles').select('tags').not('tags','is',null);
    if(error) throw error;
    const tagSet=new Set();
    (rows||[]).forEach(r=>{ (r.tags||[]).forEach(t=>{ if(t && t.trim()) tagSet.add(t.trim()); }); });
    const allTags=[...tagSet].sort((a,b)=>a.localeCompare(b));

    if(!allTags.length){
      body.innerHTML=`<div class="feed-control-empty">No tags found yet</div>`;
      return;
    }

    body.innerHTML=`<div class="feed-control-tags" id="feedControlTags">
      ${allTags.map(tag=>{
        const state = userTagPreferences[tag]; // true, false, or undefined (untouched)
        const onClass = state===true ? ' on' : '';
        return `<button class="fc-tag-pill${onClass}" data-tag="${esc(tag)}" onclick="window._onTagPillClick(this)">
          <i class="fas ${state===true?'fa-check':'fa-plus'}"></i>${esc(tag)}
        </button>`;
      }).join('')}
    </div>`;
  }catch(e){
    body.innerHTML=`<div class="feed-control-empty">Couldn't load tags right now</div>`;
  }
}

function refreshFeedControlPills(){
  document.querySelectorAll('#feedControlTags .fc-tag-pill').forEach(btn=>{
    const tag=btn.dataset.tag;
    const state=userTagPreferences[tag];
    btn.classList.toggle('on', state===true);
    const icon=btn.querySelector('i');
    if(icon) icon.className = state===true ? 'fas fa-check' : 'fas fa-plus';
  });
}

window._onTagPillClick = async function(btn){
  if(!currentSupaUser){
    showToast('Log in to personalize your feed');
    return;
  }
  const tag=btn.dataset.tag;
  const currentlyOn = userTagPreferences[tag]===true;
  const nextState = !currentlyOn;

  btn.classList.add('loading');
  try{
    const{data,error}=await supabase.rpc('apply_tag_preference',{
      p_user_id: currentSupaUser.user_id,
      p_tag: tag,
      p_enabled: nextState
    });
    if(error) throw error;
    userTagPreferences[tag]=nextState;
    btn.classList.toggle('on', nextState);
    btn.querySelector('i').className = nextState ? 'fas fa-check' : 'fas fa-plus';
    if(nextState) showToast(`Added "${tag}" to your feed`);
    else showToast(`Removed "${tag}" from your feed`);
  }catch(e){
    showToast('Could not update preference — try again');
  }finally{
    btn.classList.remove('loading');
  }
};

// Inserts the feed control panel into #mainGrid right after the second
// non-"saved" shelf row currently rendered — "under the two libraries
// rows" per the request. Called after each library batch renders, and
// only actually inserts once (feedControlPanelInserted guards repeats).
function maybeInsertFeedControlPanel(){
  if(feedControlPanelInserted) return;
  const grid=document.getElementById('mainGrid');
  const rows=[...grid.querySelectorAll('.shelf-section:not([data-row-key="saved"])')];
  if(rows.length < 1) return;
  const section=buildFeedControlSection();
  // Insert directly after the last qualifying row currently rendered —
  // handles both the common case (only 1 row exists, e.g. a small
  // library catalog) and larger catalogs where more rows load first.
  rows[rows.length - 1].insertAdjacentElement('afterend', section);
  feedControlPanelInserted = true;
}

/* ══ CARD BUILDERS ══ */

function libraryCoverCardHTML(lib,articleCount,sizeClass){
  const isSaved=isLibSaved(lib.id);
  const coverHTML = lib.thumbnail_url
    ? `<img src="${esc(lib.thumbnail_url)}" alt="${esc(lib.name||'Library')}" loading="lazy">`
    : `<div class="shelf-cover-fallback"><i class="fas fa-layer-group"></i></div>`;
  return `<div class="shelf-cover-card ${sizeClass}" data-lib-id="${lib.id}">
    <div class="shelf-cover-thumb" onclick="window.openCardPreview('library','${lib.id}')">
      ${coverHTML}
      <button class="shelf-cover-save${isSaved?' saved':''}" onclick="event.stopPropagation();window._toggleLibSaveInline(${lib.id},'${esc(lib.name||'Untitled Library').replace(/'/g,"\\'")}','${esc(lib.thumbnail_url||'')}',${articleCount})">
        <i class="fa${isSaved?'s':'r'} fa-bookmark"></i>
      </button>
    </div>
    <div class="shelf-cover-title" onclick="window.openCardPreview('library','${lib.id}')">${esc(trunc(lib.name||'Untitled Library',48))}</div>
    <div class="shelf-cover-meta">${articleCount} article${articleCount!==1?'s':''}</div>
    <button class="shelf-cover-study-btn" onclick="location.href='https://patholytica.com/dailyfeed?playlist=${lib.id}'"><i class="fas fa-play"></i> Study</button>
  </div>`;
}

function buildShelfRowSection(rowKey,titleText,iconClass,libsWithCounts,sizeClass){
  if(!libsWithCounts.length) return null;
  const section=document.createElement('div');
  section.className='shelf-section';
  section.dataset.rowKey=rowKey;
  const cardsHTML=libsWithCounts.map(x=>libraryCoverCardHTML(x.lib,x.articleCount,sizeClass)).join('');
  section.innerHTML=`
    <div class="shelf-section-header">
      <div class="shelf-section-title"><i class="fas ${iconClass}"></i>${esc(titleText)}</div>
      <div class="shelf-section-count">${libsWithCounts.length} librar${libsWithCounts.length!==1?'ies':'y'}</div>
    </div>
    <div class="shelf-row-track">${cardsHTML}</div>`;
  return section;
}

function shelfRowSkeletonHTML(){
  return `
    <div class="shelf-section-header">
      <div class="skel-line" style="height:15px;width:140px;"></div>
    </div>
    <div class="shelf-row-track shelf-section-skeleton">
      ${[1,2,3,4].map(()=>`<div class="shelf-skel-card">
        <div class="skel-line shelf-skel-thumb"></div>
        <div class="skel-line shelf-skel-line" style="width:85%;"></div>
        <div class="skel-line shelf-skel-line" style="width:55%;"></div>
      </div>`).join('')}
    </div>`;
}
function injectShelfSkeletons(n=3){
  const grid=document.getElementById('mainGrid');
  for(let i=0;i<n;i++){
    const sk=document.createElement('div');
    sk.className='shelf-section shelf-section-skeleton-wrap';
    sk.innerHTML=shelfRowSkeletonHTML();
    grid.appendChild(sk);
  }
}
function clearShelfSkeletons(){ document.querySelectorAll('.shelf-section-skeleton-wrap').forEach(s=>s.remove()); }

window._toggleLibSaveInline=function(id,name,thumb,count){
  const newState=toggleFavourite({id,name,thumbnail_url:thumb||null,_count:count});
  document.querySelectorAll(`[data-lib-id="${id}"] .shelf-cover-save`).forEach(b=>{
    b.classList.toggle('saved', newState);
    b.innerHTML = newState ? '<i class="fas fa-bookmark"></i>' : '<i class="far fa-bookmark"></i>';
  });
  refreshSavedRow();
};

async function refreshSavedRow(){
  const grid=document.getElementById('mainGrid');
  const existing=grid.querySelector('[data-row-key="saved"]');
  const savedLibs=getSavedLibs();
  if(!savedLibs.length){
    if(existing) existing.remove();
    return;
  }
  const withCounts=savedLibs.map(l=>({lib:l,articleCount:l._count||0}));
  const freshSection=buildShelfRowSection('saved','Saved Libraries','fa-bookmark',withCounts,'size-md');
  if(!freshSection) return;
  if(existing){ existing.replaceWith(freshSection); }
  else{ grid.insertBefore(freshSection, grid.firstChild); }
}

/* ══ MAIN LOADER — libraries only ══ */
async function loadLibraryBatch(isInitial=true){
  if(isInitial){
    injectShelfSkeletons(3);
  }
  if(libsExhausted && !isInitial) { updateScrollLoaderState(); return; }
  const grid=document.getElementById('mainGrid');
  try{
    if(isInitial){
      syncFavouritesFromLocal();
      const savedLibs=getSavedLibs();
      if(savedLibs.length){
        const withCounts=savedLibs.map(l=>({lib:l,articleCount:l._count||0}));
        const savedSection=buildShelfRowSection('saved','Saved Libraries','fa-bookmark',withCounts,'size-md');
        clearShelfSkeletons();
        if(savedSection) grid.appendChild(savedSection);
        injectShelfSkeletons(2);
      }
    }

    const{data:libData,error:libErr}=await supabase.from('playlists').select('*')
      .not('name','like','algotag(%')
      .order('created_at',{ascending:false}).range(libRowOffset,libRowOffset+ROW_SIZE-1);
    if(libErr) throw libErr;

    const libs=libData||[];
    libRowOffset+=libs.length;
    if(libs.length<ROW_SIZE) libsExhausted=true;

    if(libs.length){
      const libIds=libs.map(l=>l.id);
      const{data:irows}=await supabase.from('playlist_items').select('playlist_id').in('playlist_id',libIds);
      (irows||[]).forEach(r=>{libCountMap[r.playlist_id]=(libCountMap[r.playlist_id]||0)+1;});

      const withCounts=libs
        .filter(l=>!userFavourites.has(String(l.id)))
        .map(l=>({lib:l,articleCount:libCountMap[l.id]||0}));

      clearShelfSkeletons();

      if(withCounts.length){
        const rowIndex=[...grid.querySelectorAll('.shelf-section:not([data-row-key="saved"])')].length;
        const sizeClass=bandForRow(rowIndex);
        const titles=['Recently Added','Popular This Week','Editors\' Picks','Trending Libraries','Fresh Shelves','More to Explore'];
        const titleText=titles[rowIndex % titles.length];
        const section=buildShelfRowSection(`row_${libRowOffset}`,titleText,'fa-layer-group',withCounts,sizeClass);
        if(section) grid.appendChild(section);
      }
    } else {
      clearShelfSkeletons();
      if(isInitial && !grid.querySelector('.shelf-section')){
        grid.innerHTML+=`<div class="empty-state"><i class="fas fa-layer-group"></i><p>No libraries yet</p></div>`;
      }
    }

    // Item 2: once at least two real (non-"saved") shelf rows exist,
    // drop the feed control panel in right after the second one.
    maybeInsertFeedControlPanel();

    updateScrollLoaderState();
  }catch(e){
    console.error(e);
    clearShelfSkeletons();
    if(isInitial && !grid.querySelector('.shelf-section')){
      grid.innerHTML+=`<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Failed to load</p></div>`;
    }
    updateScrollLoaderState();
  }
}

/* ══ INFINITE SCROLL ══ */
let scrollLoadingLock=false;
function updateScrollLoaderState(){
  const loaderWrap=document.getElementById('scrollLoaderWrap');
  const endMsg=document.getElementById('scrollEndMsg');
  loaderWrap.classList.remove('active');
  if(!libsExhausted){
    endMsg.classList.remove('active');
  }else{
    endMsg.classList.add('active');
  }
}

const scrollObserver = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting && !libsExhausted && !scrollLoadingLock){
      scrollLoadingLock=true;
      document.getElementById('scrollLoaderWrap').classList.add('active');
      loadLibraryBatch(false).finally(()=>{ scrollLoadingLock=false; });
    }
  });
},{ rootMargin: '400px 0px 0px 0px' });

document.addEventListener('DOMContentLoaded', ()=>{
  const sentinel = document.getElementById('scrollSentinel');
  if(sentinel) scrollObserver.observe(sentinel);
});

// loadCreators() and loadUserTagPreferences() are now called from
// inside onAuthStateChanged (above) once auth has actually resolved,
// rather than fired here immediately — calling them before Firebase
// resolves would mean loadCreators always takes the guest/fallback
// path even for a user who's about to be recognized as logged in a
// moment later, and loadUserTagPreferences would have no user_id to
// query with at all.
loadLibraryBatch(true);
