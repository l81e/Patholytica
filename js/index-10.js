import { initializeApp }    from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig={
  apiKey:"AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",
  authDomain:"patholytica.firebaseapp.com",
  databaseURL:"https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:"patholytica",
  storageBucket:"patholytica.firebasestorage.app",
  messagingSenderId:"738430635282",
  appId:"1:738430635282:web:8451ef380447c7611137cb"
};
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const supabase=window.supabase.createClient(
  "https://ltxgafwywkdcxdlobcah.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"
);
window._supabase=supabase;

// ── State ──
let articles=[],userLikes=new Set(),userFollowing=new Set(),userFavLibs=new Set();
let currentArticleId=null,isLoading=false,hasMore=true,offset=0;
let usingPicksFeed=null;
let sawAnyPicks=false;
let randomModeForced=false;
const LIMIT=5;
let currentUser=null;
let currentFirebaseUser=null;

let _resolveAuthReady;
const authReady = new Promise(res=>{ _resolveAuthReady = res; });

let viewTimers={},viewedArticles=new Set();
let audioLoadTimers={};
let filteredArticleIds=null,anchorArticleId=null;
let _dsCurrentArticleId=null;
const _lpSelected=new Set();
let _loadingGifEl=null;

const shownArticleIds=new Set();

let _firstPaintRevealed=false;

/* ══════════════════════════════════════════════
   LOCALSTORAGE SAVED-LIBRARIES HELPERS
   Mirrors the same 'patholytica_saved_libs' key and
   shape used on the homepage (home.html), so a library
   saved from Home shows up here and vice versa.
══════════════════════════════════════════════ */
const LS_SAVED_KEY = 'patholytica_saved_libs';
function getSavedLibsLS(){
  try{ const raw=JSON.parse(localStorage.getItem(LS_SAVED_KEY)||'[]'); return Array.isArray(raw)?raw:[]; }catch(e){ return []; }
}

function isDesktop(){return window.innerWidth>=769;}

async function ensureSupabaseAuth(){
  if(!currentFirebaseUser) return false;
  try{
    const {error}=await supabase.rpc('set_current_user',{uid:currentFirebaseUser.uid});
    if(error){console.error('[RLS] set_current_user error:',error);return false;}
    return true;
  }catch(e){console.error('[RLS] set_current_user exception:',e);return false;}
}

function showLoadingGif(){
  if(_loadingGifEl)return;
  const isLight=document.body.classList.contains('theme-light');
  const gifSrc=isLight?'IMG_4856.gif':'IMG_4861.gif';
  const wrap=document.createElement('div');wrap.className='loading-gif-wrap';wrap.id='loadingGifWrap';
  wrap.innerHTML=`<img src="${gifSrc}" alt="Loading">`;
  document.body.appendChild(wrap);
  _loadingGifEl=wrap;
}
function hideLoadingGif(){
  if(_loadingGifEl){_loadingGifEl.remove();_loadingGifEl=null;}
  const el=document.getElementById('loadingGifWrap');if(el)el.remove();
}

(function(){
  const p=new URLSearchParams(location.search);
  const ap=p.get('article'),pp=p.get('playlist');
  if(ap){const id=parseInt(ap);if(!isNaN(id)&&id>0)anchorArticleId=id;}
  else if(pp){window._urlPlaylistId=parseInt(pp);}
})();

async function populateOGMeta(articleId){
  try{
    const{data:art}=await supabase.from('articles').select('id,title,content').eq('id',articleId).single();
    if(!art)return;
    const title=art.title||'Patholytica';
    const desc=(art.content||'').replace(/[🔍❗📌🔥💎🟡🔵🟢🟣🔴⚫🧠📖💡🎯🧩🏷️🔬⚠️✅❌⏳🔒🔓⚡🌊🌀💫🚀🎬🌟✨🌈👑🪄❤️😄😌😮😎🤖🧪🏛️🌍💰⚖️📡🎵🧊🔊]/gu,'').slice(0,160).trim();
    const{data:mediaArr}=await supabase.from('media').select('url,type').eq('article_id',articleId).eq('type','image').limit(1);
    const imgUrl=mediaArr&&mediaArr.length>0?mediaArr[0].url:'';
    document.getElementById('ogTitle').content=title;document.getElementById('ogDescription').content=desc;document.getElementById('ogImage').content=imgUrl;
    document.getElementById('twTitle').content=title;document.getElementById('twDescription').content=desc;document.getElementById('twImage').content=imgUrl;
    document.title=`${title} — Patholytica`;
  }catch(e){}
}
if(anchorArticleId!==null)populateOGMeta(anchorArticleId);

onAuthStateChanged(auth,async firebaseUser=>{
  currentFirebaseUser=firebaseUser;
  if(firebaseUser){
    await ensureSupabaseAuth();
    const{data:ud}=await supabase.from('users').select('user_id:id, username, pfp, full_name, bio').eq('firebase_uid',firebaseUser.uid).single();
    if(ud){
      currentUser=ud;
      await Promise.all([loadUserLikes(),loadUserFollowing(),loadUserFavLibs()]);
      refreshAuthorHeaders();
    }
  }else{
    currentUser=null;
    userLikes.clear();userFollowing.clear();userFavLibs.clear();
  }
  if(_resolveAuthReady){_resolveAuthReady();_resolveAuthReady=null;}
});

async function loadUserLikes(){
  if(!currentUser)return;
  try{
    const{data}=await supabase.from('likes').select('article_id').eq('user_id',currentUser.user_id);
    userLikes.clear();(data||[]).forEach(l=>userLikes.add(String(l.article_id)));
    updateLikeButtons();
  }catch(e){console.error('[loadUserLikes]',e);}
}
async function loadUserFollowing(){
  if(!currentUser)return;
  try{
    const{data}=await supabase.from('subscriptions').select('author_id').eq('follower_id',currentUser.user_id);
    userFollowing.clear();(data||[]).forEach(r=>userFollowing.add(String(r.author_id)));
    updateFollowButtons();
  }catch(e){console.error('[loadUserFollowing]',e);}
}
async function loadUserFavLibs(){
  if(!currentUser)return;
  try{
    const{data}=await supabase.from('favourite_playlists').select('playlist_id').eq('user_id',currentUser.user_id);
    userFavLibs.clear();(data||[]).forEach(r=>userFavLibs.add(String(r.playlist_id)));
  }catch(e){console.error('[loadUserFavLibs]',e);}
}
function updateLikeButtons(){document.querySelectorAll('.like-btn').forEach(btn=>btn.classList.toggle('liked',userLikes.has(String(btn.dataset.id))));}
function updateFollowButtons(){document.querySelectorAll('.follow-btn[data-supa-uid]').forEach(btn=>btn.classList.toggle('following',userFollowing.has(String(btn.dataset.supaUid))));}

function refreshAuthorHeaders(){
  document.querySelectorAll('.article-card,.mcq-card').forEach(card=>{
    const articleId=card.dataset.articleId;
    const article=articles.find(a=>String(a.id)===String(articleId));
    if(!article)return;
    const headerEl=card.querySelector('.article-header');
    if(headerEl)headerEl.innerHTML=buildAuthorHeader(article);
  });
}

function isMCQ(c){return typeof c==='string'&&c.trimStart().startsWith('❔');}
function parseMCQ(c){const lines=c.trim().split('\n').map(l=>l.trim()).filter(Boolean);const q=lines[0].replace(/^❔/,'').trim();const opts=lines.slice(1).map(l=>({label:l.replace(/^✅/,'').trim(),correct:l.startsWith('✅')}));for(let i=opts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]];}return{question:q,options:opts};}
function formatNumber(n){if(n>=1e6)return(n/1e6).toFixed(1)+'M';if(n>=1000)return(n/1000).toFixed(1)+'K';return(n||0).toString();}
function formatDate(d){const now=new Date(),ms=now-d,m=Math.floor(ms/60000),h=Math.floor(ms/3600000),dy=Math.floor(ms/86400000);if(m<60)return m+'m ago';if(h<24)return h+'h ago';if(dy<7)return dy+'d ago';return d.toLocaleDateString('en-US',{month:'short',day:'numeric'});}
function getAvatarContent(a){if(a.authorPfp)return`<img src="${a.authorPfp}" alt="">`;const s=a.authorUsername||a.author||'A';return s.replace('@','').charAt(0).toUpperCase();}
function isOwnArticle(a){if(!currentFirebaseUser)return false;return a.firebase_user_id===currentFirebaseUser.uid;}

function skeletonCardHTML(){return`<div class="skeleton-header"><div class="skeleton-avatar skeleton-base"></div><div class="skeleton-author-block"><div class="skeleton-name skeleton-base"></div><div class="skeleton-date skeleton-base"></div></div></div><div class="skeleton-title skeleton-base"></div><div class="skeleton-title-short skeleton-base"></div><div class="skeleton-stats"><div class="skeleton-stat skeleton-base"></div><div class="skeleton-stat skeleton-base"></div></div><div class="skeleton-line skeleton-base"></div><div class="skeleton-line w90 skeleton-base"></div><div class="skeleton-line w95 skeleton-base"></div><div class="skeleton-line w80 skeleton-base"></div><div class="skeleton-line skeleton-base"></div><div class="skeleton-line w75 skeleton-base"></div>`;}
function injectInitialSkeletons(count=3){const w=document.getElementById('postsWrapper');for(let i=0;i<count;i++){const sk=document.createElement('div');sk.className='skeleton-card';sk.innerHTML=skeletonCardHTML();w.appendChild(sk);}showLoadingGif();}
function clearSkeletons(){document.querySelectorAll('.skeleton-card').forEach(s=>s.remove());hideLoadingGif();}

function escHtmlLP(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

function commentsSkeletonHTML(){
  return `<div style="display:flex;flex-direction:column;gap:14px;padding:4px 0;">
    ${[1,2,3].map(()=>`<div style="display:flex;gap:10px;">
      <div style="width:30px;height:30px;border-radius:50%;background:var(--hover-bg);flex-shrink:0;"></div>
      <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
        <div style="height:11px;width:90px;background:var(--hover-bg);border-radius:4px;"></div>
        <div style="height:12px;width:80%;background:var(--hover-bg);border-radius:4px;"></div>
      </div>
    </div>`).join('')}
  </div>`;
}

function buildAuthorHeader(article){
  const avatarContent=getAvatarContent(article);
  const aSupaId=article.authorSupaUserId||'',aFbUid=article.firebase_user_id||'',aUser=article.authorUsername||'';
  const profileUrl=aUser?`profile.html?username=${encodeURIComponent(aUser)}`:(aFbUid?`profile.html?id=${encodeURIComponent(aFbUid)}`:'#');
  const isFollowing=aSupaId&&userFollowing.has(String(aSupaId));
  const showFollow=aSupaId&&currentUser&&String(currentUser.user_id)!==String(aSupaId);
  const showEdit=isOwnArticle(article);
  const followBtn=showFollow?`<button class="follow-btn${isFollowing?' following':''}" data-supa-uid="${aSupaId}" onclick="handleFollow(event,'${aFbUid}','${aSupaId}')"><svg class="icon-plus" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><svg class="icon-bell" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></button>`:'';
  const editBtn=showEdit?`<button class="card-edit-btn" title="Edit article" onclick="location.href='https://patholytica.com/create?article=${article.id}'"><i class="fas fa-pen"></i></button>`:'';
  return`<div class="author-avatar" onclick="location.href='${profileUrl}'">${avatarContent}</div><div class="author-info"><div class="author-name" onclick="location.href='${profileUrl}'">${article.author}</div><div class="article-date">${formatDate(new Date(article.created_at))}</div></div>${followBtn}${editBtn}`;
}

function createMediaElement(m,forArticleContent=false){
  const d=document.createElement('div');
  if(m.type==='image'){
    const wantsFullScale=/scale/i.test(m.caption||'');
    if(forArticleContent){d.className='article-full-img-wrap'+(wantsFullScale?' full-scale':'');d.innerHTML=`<img src="${m.url}" alt="${m.caption||''}" loading="lazy" decoding="async">${m.caption?`<div class="media-caption">${m.caption}</div>`:''}`;}
    else{d.className='media-embed';d.innerHTML=`<img src="${m.url}" alt="${m.caption||''}" loading="lazy" decoding="async">${m.caption?`<div class="media-caption">${m.caption}</div>`:''}`;}
  }else if(m.type==='youtube'){
    // Still thumbnail + play control. The real player is only created when tapped (see feed pager).
    const cap=m.caption?`<div class="media-caption"${forArticleContent?'':' style="padding:5px 0 0;"'}>${m.caption}</div>`:'';
    const idm=String(m.url||'').match(/(?:embed\/|v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{6,})/);
    const thumb=idm?`<img src="https://i.ytimg.com/vi/${idm[1]}/hqdefault.jpg" alt="" loading="lazy" decoding="async">`:'';
    const facade=`<div class="yt-facade" data-embed="${m.url}" data-title="${m.caption||'Video'}"${forArticleContent?'':' data-round="1"'}>${thumb}<button type="button" class="yt-play" aria-label="Play video"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button></div>`;
    if(forArticleContent){d.className='article-full-yt-wrap';d.innerHTML=facade+cap;}
    else{d.className='media-embed';d.style.cssText='border-radius:10px;overflow:hidden;background:#000;';d.innerHTML=facade+cap;}
  }else if(m.type==='audio'){
    d.className='media-embed';
    const aid='audio_'+Math.random().toString(36).substr(2,9);
    const bars=Array(15).fill(0).map(()=>`<div class="waveform-bar" style="height:${Math.random()*60+20}%"></div>`).join('');
    d.innerHTML=`<div class="custom-audio-player"><button class="play-btn" onclick="toggleAudio(this,'${aid}')"><i class="fas fa-play"></i></button><div class="audio-info"><div class="audio-title">${m.caption||'Audio'}</div><div class="waveform-container" onclick="seekAudio(event,this,'${aid}')"><div class="waveform-progress"></div><div class="waveform-bars">${bars}</div></div><div class="audio-time"><span class="current-time">0:00</span><span class="duration">0:00</span></div></div><audio id="${aid}" data-src="${m.url}" style="display:none;"></audio></div>`;
  }else if(m.type==='pdf'){
    d.className='media-embed';
    d.innerHTML=`<div style="background:var(--hover-bg);border:1px solid var(--border-color);border-radius:12px;overflow:hidden;"><div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--border-color);"><i class="fas fa-file-pdf" style="color:#c97a5a;font-size:16px;flex-shrink:0;"></i><span style="font-size:12px;font-weight:600;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text-primary);">${m.caption||'Document'}</span><a href="${m.url}" target="_blank" rel="noopener" style="font-size:10px;font-weight:700;color:var(--accent);background:var(--accent-soft);border:1px solid rgba(200,169,110,0.25);border-radius:7px;padding:3px 9px;text-decoration:none;white-space:nowrap;flex-shrink:0;">Open PDF</a></div><iframe src="${m.url}" style="width:100%;height:200px;border:none;display:block;"></iframe></div>`;
  }
  return d;
}

const LIKE_SVG=`<svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`;
const COMMENT_SVG=`<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`;
const SHARE_SVG=`<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>`;

function buildActionButtons(article){
  const liked=userLikes.has(String(article.id));
  const title=(article.title||'').replace(/"/g,'&quot;');
  return `<div class="action-buttons">
    <button class="action-btn like-btn${liked?' liked':''}" data-id="${article.id}">${LIKE_SVG}<span class="like-count">${formatNumber(article.likes||0)}</span></button>
    <button class="action-btn comment-btn" data-id="${article.id}">${COMMENT_SVG}<span class="comment-count">0</span></button>
    <button class="action-btn share-btn" data-id="${article.id}" data-title="${title}">${SHARE_SVG}<span>Share</span></button>
  </div>`;
}

function buildArticleCard(article,index){
  const div=document.createElement('div');div.className='article-card';div.dataset.index=index;div.dataset.articleId=article.id;
  div.innerHTML=`<div class="article-scroll-region"><div class="article-sticky-top"><div class="article-header">${buildAuthorHeader(article)}</div><div class="article-title article-title-link" onclick="location.href='https://patholytica.com/article?id=${article.id}'">${renderEmojiText(article.title||'Untitled')}</div><div class="article-stats"><div class="stat-item views"><i class="fas fa-eye"></i><span>${formatNumber(article.views||0)}</span></div><div class="stat-item likes"><i class="fas fa-heart"></i><span>${formatNumber(article.likes||0)}</span></div></div></div></div>${buildActionButtons(article)}`;
  const contentDiv=document.createElement('div');contentDiv.className='article-content';
  const paragraphs=(article.content||'').split('\n\n');
  let firstTextEmitted=false;
  paragraphs.forEach((para,pIdx)=>{
    if(!para.trim())return;
    const p=document.createElement('div');p.className='content-paragraph';p.innerHTML=renderEmojiText(para.trim());
    const assoc=(article.media||[]).filter(m=>m.display_order===pIdx);
    if(!firstTextEmitted){contentDiv.appendChild(p);firstTextEmitted=true;assoc.filter(m=>m.type==='image'||m.type==='youtube').forEach(m=>contentDiv.appendChild(createMediaElement(m,true)));}
    else{assoc.filter(m=>m.type==='image'||m.type==='youtube').forEach(m=>contentDiv.appendChild(createMediaElement(m,true)));contentDiv.appendChild(p);}
  });
  if(article.media){article.media.filter(m=>m.display_order>=paragraphs.length||(m.type!=='image'&&m.type!=='youtube')).forEach(m=>contentDiv.appendChild(createMediaElement(m,m.type==='image'||m.type==='youtube')));}
  div.querySelector('.article-scroll-region').appendChild(contentDiv);
  return div;
}

function buildMCQCard(article,index){
  const{question,options}=parseMCQ(article.content);
  const letters=['A','B','C','D','E','F'];
  const card=document.createElement('div');card.className='mcq-card';card.dataset.index=index;card.dataset.articleId=article.id;
  card.innerHTML=`<div class="article-header">${buildAuthorHeader(article)}</div><div class="mcq-badge">❔ Quick Question</div><div class="mcq-question mcq-question-link" onclick="location.href='https://patholytica.com/article?id=${article.id}'">${renderEmojiText(question)}</div><div class="mcq-media" id="mcq-media-${article.id}"></div><div class="mcq-scroll-area"><div class="mcq-options" id="mcq-opts-${article.id}"></div><div class="mcq-result-msg" id="mcq-msg-${article.id}"></div></div>${buildActionButtons(article)}`;
  if(article.media?.length){const mc=card.querySelector(`#mcq-media-${article.id}`);article.media.forEach(m=>mc.appendChild(createMediaElement(m,false)));}
  const optsContainer=card.querySelector(`#mcq-opts-${article.id}`),msgEl=card.querySelector(`#mcq-msg-${article.id}`);
  let answered=false;
  options.forEach((opt,i)=>{
    const btn=document.createElement('button');btn.className='mcq-option';
    btn.innerHTML=`<span class="opt-letter">${letters[i]||i+1}</span><span class="opt-text">${renderEmojiText(opt.label)}</span>`;
    btn.addEventListener('click',()=>{
      if(answered)return;answered=true;optsContainer.querySelectorAll('.mcq-option').forEach(b=>b.disabled=true);
      if(opt.correct){
        btn.classList.add('selected-correct');msgEl.textContent='✓ Correct!';msgEl.className='mcq-result-msg correct';window.launchConfetti(btn);
        if(currentUser){supabase.rpc('record_article_interaction',{p_user_id:currentUser.user_id,p_article_id:parseInt(article.id),p_interaction_type:'view'}).then(({error})=>{if(error)console.error('[record_article_interaction mcq-correct]',error);});}
      }
      else{
        btn.classList.add('selected-wrong');msgEl.className='mcq-result-msg wrong';const ci=options.findIndex(o=>o.correct);if(ci!==-1){optsContainer.querySelectorAll('.mcq-option')[ci].classList.add('reveal-correct');msgEl.textContent=`✗ The answer was: ${options[ci].label}`;}else msgEl.textContent='✗ Incorrect';
        if(currentUser){supabase.rpc('record_article_interaction',{p_user_id:currentUser.user_id,p_article_id:parseInt(article.id),p_interaction_type:'comment'}).then(({error})=>{if(error)console.error('[record_article_interaction mcq-wrong]',error);});}
      }
    });
    optsContainer.appendChild(btn);
  });
  return card;
}

function attachCardListeners(card,article){
  card.querySelector('.like-btn')?.addEventListener('click',handleLike);
  card.querySelector('.comment-btn')?.addEventListener('click',handleComments);
  card.querySelector('.share-btn')?.addEventListener('click',()=>shareArticle(article.id,article.title));
  setupDoubleTap(card,article.id);
  updateFollowButtons();
}

function setupDoubleTap(card,articleId){
  let lastTap=0;
  card.addEventListener('touchend',function(e){
    if(e.target.closest('button,a,.term-link,.action-buttons,.author-name,.author-avatar,.follow-btn,.card-edit-btn'))return;
    const now=Date.now(),touch=e.changedTouches[0];
    if(now-lastTap<320){triggerDoubleTapLike(card,articleId,touch.clientX,touch.clientY);e.preventDefault();}
    lastTap=now;
  },{passive:false});
  card.addEventListener('dblclick',function(e){
    if(e.target.closest('button,a,.term-link,.action-buttons,.author-name,.author-avatar,.follow-btn,.card-edit-btn'))return;
    triggerDoubleTapLike(card,articleId,e.clientX,e.clientY);
  });
}
function triggerDoubleTapLike(card,articleId,x,y){const likeBtn=card.querySelector('.like-btn');if(!likeBtn)return;if(!likeBtn.classList.contains('liked'))likeBtn.click();window.spawnHeartBurst(x,y);}

async function handleLike(e){
  const btn=e.currentTarget,id=String(btn.dataset.id),countSpan=btn.querySelector('.like-count');
  if(!currentFirebaseUser){location.href='https://patholytica.com/login';return;}
  if(!currentUser)return;
  if(btn.dataset.processing==='true')return;
  btn.dataset.processing='true';

  const wasLiked=userLikes.has(id);
  const artIdx=articles.findIndex(a=>String(a.id)===id);
  const prevCount=artIdx!==-1?(articles[artIdx].likes||0):0;
  const newCount=wasLiked?Math.max(0,prevCount-1):prevCount+1;

  if(wasLiked){userLikes.delete(id);btn.classList.remove('liked');}
  else{userLikes.add(id);btn.classList.add('liked');}
  countSpan.textContent=formatNumber(newCount);
  if(artIdx!==-1)articles[artIdx].likes=newCount;
  const card=btn.closest('.article-card,.mcq-card');
  if(card){const s=card.querySelector('.stat-item.likes span');if(s)s.textContent=formatNumber(newCount);}
    try{
    await ensureSupabaseAuth();
    if(wasLiked){
      const{error}=await supabase.rpc('unlike_article',{p_article_id:parseInt(id),p_firebase_uid:currentFirebaseUser.uid});
      if(error)throw error;
    }else{
      const{error}=await supabase.rpc('like_article',{p_article_id:parseInt(id),p_firebase_uid:currentFirebaseUser.uid});
      if(error)throw error;
      supabase.rpc('record_article_interaction',{p_user_id:currentUser.user_id,p_article_id:parseInt(id),p_interaction_type:'like'}).then(({error})=>{if(error)console.error('[record_article_interaction like]',error);});
    }
  }catch(err){
    console.error('[handleLike exception]',err);
    if(wasLiked){userLikes.add(id);btn.classList.add('liked');}
    else{userLikes.delete(id);btn.classList.remove('liked');}
    countSpan.textContent=formatNumber(prevCount);
    if(artIdx!==-1)articles[artIdx].likes=prevCount;
    if(card){const s=card.querySelector('.stat-item.likes span');if(s)s.textContent=formatNumber(prevCount);}
  }finally{btn.dataset.processing='false';}
}

window.handleFollow=async function(e,aFbUid,aSupaId){
  e.stopPropagation();
  if(!currentFirebaseUser){location.href='https://patholytica.com/login';return;}
  const btn=e.currentTarget;
  if(!currentUser)return;
  if(btn.dataset.processing==='true')return;btn.dataset.processing='true';
  const supaUid=String(aSupaId),wasFollowing=userFollowing.has(supaUid);
  if(wasFollowing)userFollowing.delete(supaUid);else userFollowing.add(supaUid);
  updateFollowButtons();
  if(!wasFollowing){setTimeout(()=>{btn.classList.add('ringing');btn.addEventListener('animationend',()=>btn.classList.remove('ringing'),{once:true});},260);}
  try{
    await ensureSupabaseAuth();
    if(wasFollowing){
      const{error}=await supabase.rpc('unfollow_user',{p_author_id:parseInt(aSupaId),p_firebase_uid:currentFirebaseUser.uid});
      if(error)throw error;
    }else{
      const{error}=await supabase.rpc('follow_user',{p_author_id:parseInt(aSupaId),p_firebase_uid:currentFirebaseUser.uid});
      if(error)throw error;
    }
  }catch(err){
    console.error('[handleFollow]',err);
    if(wasFollowing){userFollowing.add(supaUid);}else{userFollowing.delete(supaUid);}
    updateFollowButtons();
  }finally{btn.dataset.processing='false';}
};

function showPickerActionSurface(){
  if(isDesktop()){
    let bar=document.getElementById('lpDesktopActionbar');
    if(!bar)return;
    bar.innerHTML=`<button class="footer-picker-browseall" onclick="lpStartFeedAll()">Browse All</button>
      <button class="footer-picker-begin" id="footerBeginBtn" onclick="lpStartFeedSelected()"><i class="fas fa-play"></i> Begin <span id="footerSelLabel"></span></button>`;
    bar.classList.add('visible');
    bar.style.display='flex';
  }else{
    const bar=document.getElementById('footerBar');
    bar.innerHTML=`<div class="footer-picker-actions">
      <button class="footer-picker-browseall" onclick="lpStartFeedAll()">Browse All</button>
      <button class="footer-picker-begin" id="footerBeginBtn" onclick="lpStartFeedSelected()"><i class="fas fa-play"></i> Begin <span id="footerSelLabel"></span></button>
    </div>`;
  }
}
function restorePickerActionSurface(){
  if(isDesktop()){
    const bar=document.getElementById('lpDesktopActionbar');
    if(bar){bar.classList.remove('visible');bar.style.display='none';bar.innerHTML='';}
  }else{
    restoreFooterDefaultActions();
  }
}
function restoreFooterDefaultActions(){
  const bar=document.getElementById('footerBar');
  bar.innerHTML=`<div class="footer-default-actions" id="footerDefaultActions" style="display:flex;justify-content:space-around;align-items:center;width:100%;">
    <button class="footer-btn" onclick="location.href='https://patholytica.com/home'"><i class="fas fa-home"></i><span>Home</span></button>
    <button class="footer-btn active" onclick="location.href='https://patholytica.com/dailyfeed'"><i class="fas fa-scroll"></i><span>Feed</span></button>
    <button class="footer-btn" onclick="location.href='explore.html'"><i class="fas fa-search"></i><span>Explore</span></button>
    <button class="footer-btn" onclick="location.href='https://patholytica.com/space'"><i class="fas fa-th-large"></i><span>Space</span></button>
  </div>`;
}
function updateFooterSelLabel(n){
  const lbl=document.getElementById('footerSelLabel');
  if(lbl)lbl.textContent=n>0?`(${n})`:'';
}

async function initLibraryPicker(){
  if(anchorArticleId!==null){
    showLoadingGif();
    await authReady;
    await loadArticles(true);
    revealFeed();
    return;
  }
  if(window._urlPlaylistId){
    showLoadingGif();
    await authReady;
    try{const{data:items}=await supabase.from('playlist_items').select('article_id').eq('playlist_id',window._urlPlaylistId);filteredArticleIds=[...new Set((items||[]).map(r=>r.article_id))];}catch(e){filteredArticleIds=null;}
    await loadArticles(true);
    revealFeed();
    return;
  }

  const wrapper=document.getElementById('postsWrapper');
  const pickerCard=buildPickerCard();
  wrapper.appendChild(pickerCard);

  showLoadingGif();

  await authReady;
  await loadArticles(true);

  snapToFirstFeedCard();
  revealFeed();
}

function revealFeed(){
  if(_firstPaintRevealed)return;
  _firstPaintRevealed=true;
  const wrapper=document.getElementById('postsWrapper');
  wrapper.classList.remove('pre-reveal');
  hideLoadingGif();
}

function snapToFirstFeedCard(){
  const wrapper=document.getElementById('postsWrapper');
  const firstCard=wrapper.querySelector('.article-card,.mcq-card');
  if(firstCard)window.feedPager.goTo(firstCard,true);
}

/* ══════════════════════════════════════════════
   PICKER CARD — rebuilt body markup
   Structure is now:
     .lp-topbar               (unchanged)
     .lp-swipe-viewport        → one .lp-swipe-slide per saved
                                 library, each containing one
                                 .lp-big-card (big swipeable cover)
       ...or...
     .lp-empty-state          → shown instead when there are
                                 zero saved libraries
   loadPickerLibraries() below decides which of these renders,
   reading only from localStorage (getSavedLibsLS()) — it no
   longer queries Supabase for the full playlists table.
══════════════════════════════════════════════ */
function buildPickerCard(){
  const card=document.createElement('div');card.className='library-picker-card';card.id='libraryPickerCard';
  const topbar=document.createElement('div');topbar.className='lp-topbar';
  topbar.innerHTML=`<div class="lp-topbar-logo"><img src="IMG_3220.png" alt="Patholytica"></div><div class="lp-topbar-right"><button class="lp-picks-btn" id="lpPicksBtn" onclick="openPicksPanel()" title="Your feed right now"><i class="fas fa-list-ol"></i></button><button class="lp-settings-btn" id="lpSettingsBtn" onclick="toggleSettingsPopover(this)"><i class="fas fa-sliders-h"></i></button></div>`;
  card.appendChild(topbar);
  const body=document.createElement('div');body.className='lp-body';body.id='lpBody';
  body.innerHTML=`<div class="lp-loading"><div class="spinner" style="width:24px;height:24px;border-width:2px;"></div><div>Loading libraries…</div></div>`;
  card.appendChild(body);
  const desktopBar=document.createElement('div');desktopBar.className='lp-desktop-actionbar';desktopBar.id='lpDesktopActionbar';
  card.appendChild(desktopBar);
  loadPickerLibraries(body);
  return card;
}

/* Fisher-Yates isn't needed here — order follows saved_at (most
   recently saved first), same ordering used implicitly by
   getSavedLibsLS()/addSavedLib() on the homepage (unshift). */
function buildBigLibCardHTML(lib,index,total){
  const count=lib._count||0;
  const coverHTML = lib.thumbnail_url
    ? `<img src="${escHtmlLP(lib.thumbnail_url)}" alt="${escHtmlLP(lib.name||'Library')}" loading="lazy">`
    : `<div class="lp-big-card-fallback"><i class="fas fa-layer-group"></i></div>`;
  return `<div class="lp-swipe-slide" data-slide-index="${index}">
    <div class="lp-big-card" data-id="${escHtmlLP(String(lib.id))}">
      <div class="lp-big-card-media">
        ${coverHTML}
        <div class="lp-big-card-badge">Library</div>
        <div class="lp-big-card-checkmark"><i class="fas fa-check"></i></div>
      </div>
      <div class="lp-big-card-info">
        <div class="lp-big-card-title">${escHtmlLP(lib.name||'Untitled Library')}</div>
        <div class="lp-big-card-meta">${count} article${count!==1?'s':''}</div>
      </div>
    </div>
  </div>`;
}

function wireBigCardInteractions(body,libs){
  const viewport=body.querySelector('#lpSwipeViewport');
  const dotsWrap=body.querySelector('#lpSwipeDots');
  if(!viewport)return;

  // Tap-to-select on each big card
  viewport.querySelectorAll('.lp-big-card').forEach(cardEl=>{
    cardEl.addEventListener('click',()=>{
      const id=cardEl.dataset.id;
      if(_lpSelected.has(id)){
        _lpSelected.delete(id);
        cardEl.classList.remove('selected');
      }else{
        if(_lpSelected.size>=5)return;
        _lpSelected.add(id);
        cardEl.classList.add('selected');
      }
      const n=_lpSelected.size;
      if(n>0){
        if(document.getElementById('footerBeginBtn')===null)showPickerActionSurface();
        updateFooterSelLabel(n);
      }else{
        restorePickerActionSurface();
      }
    });
  });

  // Swipe dots — click to jump to a slide
  if(dotsWrap){
    dotsWrap.querySelectorAll('.lp-swipe-dot').forEach(dot=>{
      dot.addEventListener('click',()=>{
        const idx=parseInt(dot.dataset.slideIndex,10);
        const slide=viewport.querySelector(`.lp-swipe-slide[data-slide-index="${idx}"]`);
        if(slide)viewport.scrollTo({left:slide.offsetLeft,behavior:'smooth'});
      });
    });

    // Keep dots in sync while swiping
    let scrollRAF=null;
    viewport.addEventListener('scroll',()=>{
      if(scrollRAF)cancelAnimationFrame(scrollRAF);
      scrollRAF=requestAnimationFrame(()=>{
        const idx=Math.round(viewport.scrollLeft/viewport.clientWidth);
        dotsWrap.querySelectorAll('.lp-swipe-dot').forEach((d,i)=>d.classList.toggle('active',i===idx));
      });
    },{passive:true});
  }
}

function renderEmptyPickerState(body){
  body.innerHTML=`<div class="lp-empty-state">
    <div class="lp-empty-icon"><i class="fas fa-bookmark"></i></div>
    <div class="lp-empty-title">No saved libraries yet</div>
    <div class="lp-empty-sub">Save libraries from Home to see them here, or browse everything available.</div>
    <button class="lp-empty-browseall-btn" onclick="lpStartFeedAll()"><i class="fas fa-shuffle"></i> Browse All</button>
  </div>`;
}

async function loadPickerLibraries(body){
  try{
    const savedLibs=getSavedLibsLS();

    if(!savedLibs.length){
      renderEmptyPickerState(body);
      return;
    }

    const slidesHTML=savedLibs.map((lib,i)=>buildBigLibCardHTML(lib,i,savedLibs.length)).join('');
    const dotsHTML=savedLibs.length>1
      ? `<div class="lp-swipe-dots" id="lpSwipeDots">${savedLibs.map((_,i)=>`<div class="lp-swipe-dot${i===0?' active':''}" data-slide-index="${i}"></div>`).join('')}</div>`
      : '';
    const hintHTML=savedLibs.length>1
      ? `<div class="lp-swipe-hint"><i class="fas fa-arrows-left-right"></i> Swipe to browse your saved libraries</div>`
      : '';

    body.innerHTML=`<div class="lp-swipe-viewport" id="lpSwipeViewport">${slidesHTML}</div>${dotsHTML}${hintHTML}`;

    wireBigCardInteractions(body,savedLibs);
  }catch(e){
    body.innerHTML=`<div class="lp-empty-state">
      <div class="lp-empty-icon"><i class="fas fa-exclamation-triangle"></i></div>
      <div class="lp-empty-title">Couldn't load saved libraries</div>
      <div class="lp-empty-sub">Something went wrong reading your saved libraries.</div>
      <button class="lp-empty-browseall-btn" onclick="lpStartFeedAll()"><i class="fas fa-shuffle"></i> Browse All</button>
    </div>`;
  }
}

window.openPicksPanel=async function(){
  document.getElementById('picksPanelOverlay').classList.add('open');
  document.getElementById('picksPanel').classList.add('open');
  const body=document.getElementById('picksPanelBody');
  body.innerHTML=`<div style="display:flex;align-items:center;justify-content:center;padding:40px 0;"><div class="spinner" style="width:24px;height:24px;border-width:2px;"></div></div>`;

  if(!currentUser){
    body.innerHTML=`<div class="picks-empty-note">Log in to see your personalized picks build up here as you interact with articles.</div>`;
    return;
  }
  try{
    const{data:pickRows,error}=await supabase.rpc('get_user_picks',{p_firebase_uid:currentFirebaseUser.uid});
    if(error||!pickRows?.length){
      body.innerHTML=`<div class="picks-empty-note">Your feed isn't personalized yet — like, comment, share, or spend time on articles to start building it.</div>`;
      return;
    }
    const articleIds=pickRows.slice(0,50).map(r=>r.article_id);
    const{data:artData}=await supabase.from('articles').select('id,title').in('id',articleIds);
    const titleMap={};(artData||[]).forEach(a=>{titleMap[a.id]=a.title;});
    const items=pickRows.slice(0,50).map(r=>({article_id:r.article_id,articles:{title:titleMap[r.article_id]}}));
    const list=document.createElement('div');list.className='picks-row-list';
    items.forEach((item,idx)=>{
      const title=item.articles?.title&&item.articles.title.trim()?item.articles.title:('Article #'+item.article_id);
      const letter=(title||'?')[0].toUpperCase();
      const row=document.createElement('div');row.className='picks-row';
      row.innerHTML=`<div class="picks-rank">${idx+1}</div><div class="picks-avatar">${escHtmlLP(letter)}</div><div class="picks-content"><div class="picks-title">${escHtmlLP(title)}</div></div>`;
      list.appendChild(row);
    });
    body.innerHTML='';
    body.appendChild(list);
  }catch(e){
    body.innerHTML=`<div class="picks-empty-note">Could not load your picks preview right now.</div>`;
  }
};
window.closePicksPanel=function(){
  document.getElementById('picksPanelOverlay').classList.remove('open');
  document.getElementById('picksPanel').classList.remove('open');
};

window.lpStartFeedAll=function(){
  filteredArticleIds=null;
  _lpSelected.clear();
  restorePickerActionSurface();
  transitionToNewFeed(()=>loadArticles(true));
};
window.lpStartFeedSelected=async function(){
  if(!_lpSelected.size)return;
  const beginBtn=document.getElementById('footerBeginBtn');
  if(beginBtn){beginBtn.innerHTML='<i class="fas fa-spinner fa-spin"></i> Loading…';beginBtn.disabled=true;}
  const ids=[..._lpSelected].map(Number);
  const{data:items}=await supabase.from('playlist_items').select('article_id').in('playlist_id',ids);
  const articleIds=[...new Set((items||[]).map(r=>r.article_id))];
  filteredArticleIds=articleIds.length?articleIds:null;
  _lpSelected.clear();
  restorePickerActionSurface();
  transitionToNewFeed(()=>loadArticles(true));
};

function clearFeedAndShowSkeletons(){
  articles=[];offset=0;hasMore=true;isLoading=false;
  shownArticleIds.clear();
  const wrapper=document.getElementById('postsWrapper');
  wrapper.querySelectorAll('.article-card,.mcq-card,.end-feed-card').forEach(c=>c.remove());
  _endFeedCardShown=false;
  injectInitialSkeletons(3);
}

function transitionToNewFeed(loadFn){
  const wrapper=document.getElementById('postsWrapper');
  const visibleCard=wrapper.querySelector('.library-picker-card, .article-card, .mcq-card, .end-feed-card');
  if(!visibleCard){clearFeedAndShowSkeletons();loadFn();return;}

  visibleCard.classList.remove('feed-fade-exit','feed-fade-enter');
  void visibleCard.offsetWidth;
  visibleCard.classList.add('feed-fade-exit');

  let done=false;
  const finish=()=>{
    if(done)return;done=true;
    visibleCard.removeEventListener('animationend',finish);
    visibleCard.remove();
    clearFeedAndShowSkeletons();
    loadFn().then(()=>{
      fadeInNewFeedCards();
    });
  };
  visibleCard.addEventListener('animationend',finish,{once:true});
  setTimeout(finish,450);
}

function fadeInNewFeedCards(){
  const wrapper=document.getElementById('postsWrapper');
  const cards=wrapper.querySelectorAll('.article-card,.mcq-card,.end-feed-card');
  cards.forEach(c=>{
    c.classList.remove('feed-fade-enter');
    void c.offsetWidth;
    c.classList.add('feed-fade-enter');
    c.addEventListener('animationend',()=>c.classList.remove('feed-fade-enter'),{once:true});
  });
}

async function loadUserPicks(userId,excludeIds,limit){
  const{data:pickRows,error}=await supabase.rpc('get_user_picks',{p_firebase_uid:currentFirebaseUser.uid});
  if(error){console.error('[loadUserPicks] RPC failed:',error);return[];}
  if(!pickRows?.length)return[];
  let articleIds=pickRows.map(r=>r.article_id);
  if(excludeIds.size>0){
    articleIds=articleIds.filter(id=>!excludeIds.has(id));
  }
  articleIds=articleIds.slice(0,limit);
  if(!articleIds.length)return[];
  const{data:articlesData,error:artErr}=await supabase.from('articles').select('*').in('id',articleIds);
  if(artErr){console.error('[loadUserPicks] articles fetch failed:',artErr);return[];}
  const orderMap={};articleIds.forEach((id,i)=>{orderMap[id]=i;});
  return(articlesData||[]).sort((a,b)=>orderMap[a.id]-orderMap[b.id]);
}

function buildEndFeedCard(hasSeenAnyPicks){
  const div=document.createElement('div');
  div.className='end-feed-card';
  if(hasSeenAnyPicks){
    div.innerHTML=`<div class="end-feed-icon"><i class="fas fa-champagne-glasses"></i></div><div class="end-feed-title">You've caught up on your feed</div><div class="end-feed-sub">Keep exploring, liking, and commenting — new picks will keep building for you.</div><button class="end-feed-random-btn" onclick="startRandomFeed()"><i class="fas fa-shuffle"></i> Browse a random feed instead</button>`;
  }else{
    div.innerHTML=`<div class="end-feed-icon"><i class="fas fa-wand-magic-sparkles"></i></div><div class="end-feed-title">Your feed isn't personalized yet</div><div class="end-feed-sub">Interact with a few articles — like, comment, share, or just read — and your feed will start tailoring itself to you.</div><button class="end-feed-random-btn" onclick="startRandomFeed()"><i class="fas fa-shuffle"></i> Browse a random feed instead</button>`;
  }
  return div;
}

window.startRandomFeed=function(){
  randomModeForced=true;
  filteredArticleIds=null;
  transitionToNewFeed(()=>loadArticles(true));
};

async function loadArticles(isInitial=true){
  if(isLoading||(!isInitial&&!hasMore))return;isLoading=true;
  try{
    if(isInitial&&anchorArticleId!==null){
      const{data:anchor,error}=await supabase.from('articles').select('*').eq('id',anchorArticleId).single();
      if(!error&&anchor){const{data:rest}=await supabase.from('articles').select('*').order('created_at',{ascending:false}).lt('created_at',anchor.created_at).limit(LIMIT-1);await enrichAndRender([anchor,...(rest||[])],isInitial);isLoading=false;return;}
      anchorArticleId=null;
    }

    if(currentUser&&filteredArticleIds===null&&usingPicksFeed!==false&&!randomModeForced){
      const pickedArticles=await loadUserPicks(currentUser.user_id,shownArticleIds,LIMIT);
      if(pickedArticles.length){
        usingPicksFeed=true;
        sawAnyPicks=true;
        pickedArticles.forEach(a=>shownArticleIds.add(a.id));
        if(pickedArticles.length<LIMIT)hasMore=false;
        await enrichAndRender(pickedArticles,isInitial);isLoading=false;
        if(!hasMore)appendEndFeedCardIfNeeded();
        return;
      }
      usingPicksFeed=false;
      if(isInitial&&!sawAnyPicks)appendEndFeedCardIfNeeded(true);
    }

    let query=supabase.from('articles').select('*').order('created_at',{ascending:false}).range(offset,offset+LIMIT-1);
    if(filteredArticleIds!==null){if(!filteredArticleIds.length){clearSkeletons();isLoading=false;return;}query=query.in('id',filteredArticleIds);}
    const{data:data2,error}=await query;if(error)throw error;
    if(!data2?.length){clearSkeletons();hasMore=false;isLoading=false;return;}
    if(data2.length<LIMIT)hasMore=false;
    offset+=data2.length;
    data2.forEach(a=>shownArticleIds.add(a.id));
    await enrichAndRender(data2,isInitial);isLoading=false;
  }catch(e){console.error(e);clearSkeletons();isLoading=false;}
}

let _endFeedCardShown=false;
function appendEndFeedCardIfNeeded(forceNotPersonalized){
  if(_endFeedCardShown)return;
  _endFeedCardShown=true;
  const wrapper=document.getElementById('postsWrapper');
  const card=buildEndFeedCard(forceNotPersonalized?false:sawAnyPicks);
  wrapper.appendChild(card);
}

async function enrichAndRender(data2,isInitial){
  const uids=[...new Set(data2.map(a=>a.firebase_user_id).filter(Boolean))];
  let usersData=[];
  if(uids.length){const{data:u}=await supabase.from('users').select('firebase_uid,username,full_name,pfp,user_id:id').in('firebase_uid',uids);usersData=u||[];}
  const artIds=data2.map(a=>a.id);
  const{data:mediaData}=await supabase.from('media').select('*').in('article_id',artIds).order('display_order',{ascending:true});
  const newArts=data2.map(a=>{const u=usersData.find(x=>x.firebase_uid===a.firebase_user_id);return{...a,author:u?.username?`@${u.username}`:(u?.full_name||'Anonymous'),authorPfp:u?.pfp||null,authorUsername:u?.username||null,authorSupaUserId:u?.user_id||null,media:(mediaData||[]).filter(m=>m.article_id===a.id)};});
  articles=[...articles,...newArts];
  renderArticles(isInitial,newArts.length);
}

function renderArticles(isInitial=true,newCount=LIMIT){
  const wrapper=document.getElementById('postsWrapper');
  if(isInitial){clearSkeletons();wrapper.querySelectorAll('.article-card,.mcq-card').forEach(c=>c.remove());}
  else{const last=wrapper.lastElementChild;if(last?.classList.contains('skeleton-card'))last.remove();}
  const startIndex=isInitial?0:articles.length-newCount;
  for(let i=startIndex;i<articles.length;i++){
    const a=articles[i];
    const card=isMCQ(a.content)?buildMCQCard(a,i):buildArticleCard(a,i);
    wrapper.appendChild(card);attachCardListeners(card,a);
  }
  if(hasMore){const sk=document.createElement('div');sk.className='skeleton-card';sk.innerHTML=skeletonCardHTML();wrapper.appendChild(sk);}
  if(isInitial)wrapper.addEventListener('scroll',handleScroll);
  loadCommentCounts();
  setupIntersectionObserver();
}

function handleScroll(e){const c=e.target;if(c.scrollTop+c.clientHeight>=c.scrollHeight*0.8&&hasMore&&!isLoading)loadArticles(false);}

let _viewObserver=null;
function setupIntersectionObserver(){
  if(!_viewObserver){
    _viewObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{const id=entry.target.dataset.articleId;if(!id)return;if(entry.isIntersecting&&entry.intersectionRatio>=0.75){startViewTimer(id);startAudioLoadTimer(id);}else{clearViewTimer(id);clearAudioLoadTimer(id);}});},{threshold:[0.75]});
  }
  document.querySelectorAll('.article-card,.mcq-card').forEach(c=>{if(c.dataset.articleId)_viewObserver.observe(c);});
}
function startViewTimer(id){if(viewedArticles.has(id)||viewTimers[id])return;viewTimers[id]=setTimeout(async()=>await incrementView(id),5000);}
function clearViewTimer(id){if(viewTimers[id]){clearTimeout(viewTimers[id]);delete viewTimers[id];}}

function startAudioLoadTimer(articleId){
  if(audioLoadTimers[articleId])return;
  const card=document.querySelector(`.article-card[data-article-id="${articleId}"],.mcq-card[data-article-id="${articleId}"]`);
  if(!card)return;
  const audioEls=card.querySelectorAll('audio[data-src]');
  if(!audioEls.length)return;
  audioLoadTimers[articleId]=setTimeout(()=>{
    audioEls.forEach(a=>window.loadAudioIfNeeded(a.id));
  },10000);
}
function clearAudioLoadTimer(articleId){
  if(audioLoadTimers[articleId]){clearTimeout(audioLoadTimers[articleId]);delete audioLoadTimers[articleId];}
}

async function incrementView(id){
  if(viewedArticles.has(id))return;viewedArticles.add(id);
  try{
    const{data:nv,error}=await supabase.rpc('increment_views',{p_article_id:parseInt(id)});
    if(error)throw error;
    const idx=articles.findIndex(x=>String(x.id)===String(id));if(idx!==-1)articles[idx].views=nv;
    const card=document.querySelector(`.article-card[data-article-id="${id}"],.mcq-card[data-article-id="${id}"]`);
    if(card){const s=card.querySelector('.stat-item.views span');if(s)s.textContent=formatNumber(nv);}
    if(currentUser){
      supabase.rpc('record_article_interaction',{p_user_id:currentUser.user_id,p_article_id:parseInt(id),p_interaction_type:'view'}).then(({error})=>{if(error)console.error('[record_article_interaction view]',error);});
    }
  }catch(e){viewedArticles.delete(id);}
}

async function loadCommentCounts(){
  try{
    const btns=[...document.querySelectorAll('.comment-btn')];
    const ids=[...new Set(btns.map(b=>b.dataset.id).filter(Boolean))];
    if(!ids.length)return;
    const{data}=await supabase.from('comments').select('article_id').in('article_id',ids);
    const counts={};(data||[]).forEach(c=>{counts[c.article_id]=(counts[c.article_id]||0)+1;});
    btns.forEach(btn=>{btn.querySelector('.comment-count').textContent=counts[btn.dataset.id]||0;});
  }catch(e){}
}

/* ══════════════════════════════════════════════
   COMMENTS (shared by mobile popup + desktop sidebar)
══════════════════════════════════════════════ */
function openDesktopComments(articleId){
  _dsCurrentArticleId=articleId;
  document.getElementById('dsCommentsPanel').style.display='flex';
  document.getElementById('dsSettingsPanel').style.display='none';
}
window.hideDsComments=function(){
  document.getElementById('dsCommentsPanel').style.display='none';
  document.getElementById('dsSettingsPanel').style.display='flex';
  _dsCurrentArticleId=null;
};
window.openComments=()=>{document.getElementById('commentsPopup').classList.add('active');document.getElementById('commentsOverlay').classList.add('active');};
window.closeComments=()=>{document.getElementById('commentsPopup').classList.remove('active');document.getElementById('commentsOverlay').classList.remove('active');};

const EMPTY_MOBILE=`<div class="no-comments"><i class="fas fa-comments"></i><div>No comments yet</div><div style="font-size:11px;">Be the first to comment!</div></div>`;
const EMPTY_DESKTOP=`<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:80px;color:var(--text-secondary);gap:8px;font-size:12px;"><i class="fas fa-comments" style="font-size:24px;opacity:0.2;"></i>No comments yet</div>`;

async function loadComments(articleId,listEl,emptyHTML){
  try{
    const{data:comments}=await supabase.from('comments').select('*').eq('article_id',articleId).order('created_at',{ascending:true});
    if(!comments?.length){listEl.innerHTML=emptyHTML;return;}
    const uids=[...new Set(comments.map(c=>c.user_id).filter(Boolean))];
    const usersMap={};
    if(uids.length){
      const{data:users}=await supabase.from('users').select('user_id:id, username, pfp, full_name, bio').in('id',uids);
      (users||[]).forEach(u=>{usersMap[u.user_id]=u;});
    }
    listEl.innerHTML=comments.map(c=>{
      const u=usersMap[c.user_id];
      const author=u?.username?`@${u.username}`:(u?.full_name||'Anonymous');
      const av=u?.pfp?`<img src="${u.pfp}" alt="">`:(u?.username||'A')[0].toUpperCase();
      return `<div class="comment-item"><div class="comment-avatar">${av}</div><div class="comment-content"><div class="comment-author">${author}</div><div class="comment-text">${renderEmojiText(c.comment_text)}</div><div class="comment-time">${formatDate(new Date(c.created_at))}</div></div></div>`;
    }).join('');
  }catch(e){
    listEl.innerHTML='<div style="padding:12px;font-size:12px;color:var(--text-secondary);">Failed to load comments.</div>';
  }
}

async function handleComments(e){
  const articleId=e.currentTarget.dataset.id;
  currentArticleId=articleId;
  if(isDesktop()){
    openDesktopComments(articleId);
    const list=document.getElementById('dsCommentsList');
    list.innerHTML=commentsSkeletonHTML();
    loadComments(articleId,list,EMPTY_DESKTOP);
  }else{
    const list=document.getElementById('commentsList');
    list.innerHTML=commentsSkeletonHTML();
    openComments();
    loadComments(articleId,list,EMPTY_MOBILE);
  }
}

async function submitComment({articleId,inputEl,sendBtn,listEl,pendingLabel}){
  const text=inputEl.value.trim();
  if(!text||!articleId)return;
  if(!currentFirebaseUser){location.href='https://patholytica.com/login';return;}
  if(!currentUser)return;
  sendBtn.disabled=true;
  const authorName=currentUser.username?`@${currentUser.username}`:'You';
  const av=(currentUser.username||'Y')[0].toUpperCase();
  const tempId='tmp_'+Date.now();
  listEl.querySelector('.no-comments')?.remove();
  listEl.insertAdjacentHTML('beforeend',`<div class="comment-item" id="${tempId}"><div class="comment-avatar">${av}</div><div class="comment-content"><div class="comment-author">${authorName}</div><div class="comment-text">${renderEmojiText(text)}</div><div class="comment-time uploading">${pendingLabel}</div></div></div>`);
  listEl.scrollTop=listEl.scrollHeight;
  inputEl.value='';
  const countEl=document.querySelector(`.comment-btn[data-id="${articleId}"] .comment-count`);
  if(countEl)countEl.textContent=parseInt(countEl.textContent)+1;
  const timeEl=document.querySelector(`#${tempId} .comment-time`);
  try{
    await ensureSupabaseAuth();
    const{error}=await supabase.rpc('insert_comment',{p_article_id:parseInt(articleId),p_firebase_uid:currentFirebaseUser.uid,p_comment_text:text});
    if(error)throw error;
    timeEl.className='comment-time';
    timeEl.textContent='Just now';
    supabase.rpc('record_article_interaction',{p_user_id:currentUser.user_id,p_article_id:parseInt(articleId),p_interaction_type:'comment'}).then(({error})=>{if(error)console.error('[record_article_interaction comment]',error);});
  }catch(e){
    timeEl.className='comment-time upload-error';
    timeEl.textContent='Failed to send';
    if(countEl)countEl.textContent=Math.max(0,parseInt(countEl.textContent)-1);
  }finally{sendBtn.disabled=false;}
}

window.sendDsComment=()=>submitComment({articleId:_dsCurrentArticleId,inputEl:document.getElementById('dsCommentInput'),sendBtn:document.getElementById('dsSendBtn'),listEl:document.getElementById('dsCommentsList'),pendingLabel:'Sending…'});
window.sendComment=()=>submitComment({articleId:currentArticleId,inputEl:document.getElementById('commentInput'),sendBtn:document.getElementById('sendCommentBtn'),listEl:document.getElementById('commentsList'),pendingLabel:'Uploading…'});
document.getElementById('dsCommentInput')?.addEventListener('keypress',e=>{if(e.key==='Enter')window.sendDsComment();});
document.getElementById('commentInput').addEventListener('keypress',e=>{if(e.key==='Enter')window.sendComment();});

// ── Init ──
initLibraryPicker();
