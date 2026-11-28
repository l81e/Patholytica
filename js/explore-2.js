import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",
  authDomain: "patholytica.firebaseapp.com",
  databaseURL: "https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "patholytica",
  storageBucket: "patholytica.firebasestorage.app",
  messagingSenderId: "738430635282",
  appId: "1:738430635282:web:8451ef380447c7611137cb"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const supabase = window.supabase.createClient(
  "https://ltxgafwywkdcxdlobcah.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"
);

let currentFilter = 'all';
let searchTimeout;
let currentQuery = '';
let currentOffset = 0;
let hasMore = false;
const RESULTS_PER_PAGE = 10;

const searchInput    = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const resultsList    = document.getElementById('resultsList');
const initialState   = document.getElementById('initialState');
const filterTabs     = document.querySelectorAll('.filter-tab');
const loadMoreContainer = document.getElementById('loadMoreContainer');
const loadMoreBtn    = document.getElementById('loadMoreBtn');

/* AUTH */
window.logOut = async function(){
  try{ await signOut(auth); window.location.reload(); }catch(e){}
};

onAuthStateChanged(auth, async (user) => {
  const authButtons = document.getElementById('authButtons');
  const userWelcome = document.getElementById('userWelcome');
  const welcomeText = document.getElementById('welcomeText');
  if(user){
    authButtons.classList.remove('show');
    userWelcome.classList.add('show');
    welcomeText.onclick = window.logOut;
    try{
      const{data:ud}=await supabase.from('users').select('username').eq('firebase_uid',user.uid).single();
      if(ud?.username) welcomeText.textContent=`@${ud.username}`;
    }catch(e){}
  } else {
    authButtons.classList.add('show');
    userWelcome.classList.remove('show');
  }
});

/* FILTER TABS */
filterTabs.forEach(tab=>{
  tab.addEventListener('click',()=>{
    filterTabs.forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter=tab.dataset.filter;
    const q=searchInput.value.trim();
    if(q){ currentOffset=0; performSearch(q,true); }
  });
});

/* CLEAR */
clearSearchBtn.addEventListener('click',()=>{
  searchInput.value='';
  clearSearchBtn.classList.remove('show');
  resultsList.innerHTML='';
  resultsList.appendChild(initialState);
  initialState.style.display='';
  loadMoreContainer.classList.remove('show');
  currentOffset=0; currentQuery='';
  searchInput.focus();
});

/* INPUT */
searchInput.addEventListener('input',(e)=>{
  const q=e.target.value.trim();
  if(q){ clearSearchBtn.classList.add('show'); }
  else{
    clearSearchBtn.classList.remove('show');
    resultsList.innerHTML=''; resultsList.appendChild(initialState);
    initialState.style.display='';
    loadMoreContainer.classList.remove('show');
    currentOffset=0; currentQuery=''; return;
  }
  clearTimeout(searchTimeout);
  searchTimeout=setTimeout(()=>{ currentOffset=0; performSearch(q,true); },300);
});

/* LOAD MORE */
loadMoreBtn.addEventListener('click',()=>{
  if(currentQuery) performSearch(currentQuery,false);
});

/* HELPERS */
function escHtml(s){
  const d=document.createElement('div');d.textContent=s||'';return d.innerHTML;
}
function highlightText(text,query){
  if(!text||!query) return escHtml(text);
  const escaped=escHtml(text);
  const re=new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi');
  return escaped.replace(re,'<mark>$1</mark>');
}
function handleImageError(img,fallback){
  img.style.display='none';
  img.parentElement.textContent=fallback;
}

/* SKELETONS */
function showSkeletons(n=5){
  resultsList.innerHTML='';
  for(let i=0;i<n;i++){
    const li=document.createElement('li');
    li.className='skeleton-item';
    li.innerHTML=`
      <div class="skeleton-base skeleton-avatar"></div>
      <div class="skeleton-content">
        <div class="skeleton-base skeleton-title"></div>
        <div class="skeleton-base skeleton-subtitle"></div>
      </div>
      <div class="skeleton-base skeleton-badge"></div>`;
    resultsList.appendChild(li);
  }
}

/* SEARCH */
async function performSearch(query, isNewSearch=true){
  if(!query) return;
  if(isNewSearch){
    currentQuery=query; currentOffset=0;
    initialState.style.display='none';
    showSkeletons(6);
    loadMoreContainer.classList.remove('show');
  } else {
    loadMoreBtn.disabled=true;
    loadMoreBtn.innerHTML='<div class="loading-spinner"></div>';
  }

  try{
    let results=[]; let totalCount=0;

    if(currentFilter==='all'||currentFilter==='users'){
      const{data:users,count}=await supabase.from('users').select('*',{count:'exact'})
        .ilike('username',`%${query}%`).range(currentOffset,currentOffset+RESULTS_PER_PAGE-1);
      if(users){ results.push(...users.map(u=>({...u,type:'user'}))); totalCount+=count||0; }
    }

    if(currentFilter==='all'||currentFilter==='articles'){
      const{data:articles,count}=await supabase.from('articles').select('*, media(url)',{count:'exact'})
        .ilike('title',`%${query}%`).range(currentOffset,currentOffset+RESULTS_PER_PAGE-1);
      if(articles){
        const fbUids=[...new Set(articles.map(a=>a.firebase_user_id).filter(Boolean))];
        let um={};
        if(fbUids.length){const{data:users}=await supabase.from('users').select('firebase_uid,username,pfp').in('firebase_uid',fbUids);if(users)users.forEach(u=>{um[u.firebase_uid]=u;});}
        results.push(...articles.map(a=>({...a,type:'article',authorUsername:um[a.firebase_user_id]?.username||'Unknown',articleImage:a.media?.length>0?a.media[0].url:null})));
        totalCount+=count||0;
      }
    }

    if(currentFilter==='article-content'){
      const{data:content,count}=await supabase.from('articles').select('*, media(url)',{count:'exact'})
        .ilike('content',`%${query}%`).range(currentOffset,currentOffset+RESULTS_PER_PAGE-1);
      if(content){
        const fbUids=[...new Set(content.map(a=>a.firebase_user_id).filter(Boolean))];
        let um={};
        if(fbUids.length){const{data:users}=await supabase.from('users').select('firebase_uid,username,pfp').in('firebase_uid',fbUids);if(users)users.forEach(u=>{um[u.firebase_uid]=u;});}
        results.push(...content.map(a=>{
          let excerpt='';
          if(a.content){
            const idx=a.content.toLowerCase().indexOf(query.toLowerCase());
            if(idx!==-1){
              const start=Math.max(0,idx-50),end=Math.min(a.content.length,idx+query.length+100);
              excerpt=(start>0?'…':'')+a.content.substring(start,end)+(end<a.content.length?'…':'');
            } else excerpt=a.content.substring(0,150)+(a.content.length>150?'…':'');
          }
          return{...a,type:'article-content',authorUsername:um[a.firebase_user_id]?.username||'Unknown',articleImage:a.media?.length>0?a.media[0].url:null,excerpt};
        }));
        totalCount+=count||0;
      }
    }

    if(currentFilter==='all'||currentFilter==='playlists'){
      const{data:playlists,count}=await supabase.from('playlists').select('*',{count:'exact'})
        .ilike('name',`%${query}%`).range(currentOffset,currentOffset+RESULTS_PER_PAGE-1);
      if(playlists){ results.push(...playlists.map(p=>({...p,type:'playlist'}))); totalCount+=count||0; }
    }

    hasMore=(currentOffset+results.length)<totalCount;
    displayResults(results,query,isNewSearch);
    currentOffset+=results.length;

    if(hasMore&&results.length>0){
      loadMoreContainer.classList.add('show');
      loadMoreBtn.disabled=false;
      loadMoreBtn.innerHTML='<i class="fas fa-chevron-down"></i> Load more';
    } else {
      loadMoreContainer.classList.remove('show');
    }

  }catch(err){
    console.error(err);
    if(isNewSearch){
      resultsList.innerHTML=`<li class="empty-state"><i class="fas fa-exclamation-triangle"></i><h3>Search failed</h3><p>Please try again</p></li>`;
    } else {
      loadMoreBtn.disabled=false;
      loadMoreBtn.innerHTML='<i class="fas fa-chevron-down"></i> Load more';
    }
  }
}

/* DISPLAY */
function displayResults(results,query,isNewSearch){
  if(results.length===0&&isNewSearch){
    resultsList.innerHTML=`<li class="empty-state"><i class="fas fa-search"></i><h3>No results found</h3><p>Try different keywords</p></li>`;
    return;
  }
  if(isNewSearch) resultsList.innerHTML='';

  results.forEach(result=>{
    const li=document.createElement('li');
    li.className='result-item';

    if(result.type==='user'){
      const init=(result.username||'U')[0].toUpperCase();
      const av=document.createElement('div');av.className='result-avatar';
      if(result.pfp){const img=document.createElement('img');img.src=result.pfp;img.alt=result.username||'';img.onerror=function(){handleImageError(this,init);};av.appendChild(img);}
      else av.textContent=init;
      const ct=document.createElement('div');ct.className='result-content';
      ct.innerHTML=`<div class="result-title">@${escHtml(result.username||'Unknown')}</div><div class="result-subtitle">${escHtml(result.bio||'No bio')}</div>`;
      const badge=document.createElement('span');badge.className='result-type-badge user';badge.textContent='User';
      li.appendChild(av);li.appendChild(ct);li.appendChild(badge);
      li.onclick=()=>location.href=`profile.html?username=${result.username}`;

    } else if(result.type==='article'){
      const init=(result.title||'A')[0].toUpperCase();
      const av=document.createElement('div');av.className='result-avatar article';
      if(result.articleImage){const img=document.createElement('img');img.src=result.articleImage;img.alt=result.title||'';img.onerror=function(){handleImageError(this,init);};av.appendChild(img);}
      else av.innerHTML='<i class="fas fa-file-alt" style="font-size:16px;"></i>';
      const date=new Date(result.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
      const ct=document.createElement('div');ct.className='result-content';
      ct.innerHTML=`<div class="result-title">${escHtml(result.title)}</div><div class="result-subtitle">by @${escHtml(result.authorUsername)} · ${date}</div>`;
      const badge=document.createElement('span');badge.className='result-type-badge article';badge.textContent='Article';
      li.appendChild(av);li.appendChild(ct);li.appendChild(badge);
      li.onclick=()=>location.href=`https://patholytica.com/dailyfeed?article=${result.id}`;

    } else if(result.type==='article-content'){
      const init=(result.title||'A')[0].toUpperCase();
      const av=document.createElement('div');av.className='result-avatar article-content';
      if(result.articleImage){const img=document.createElement('img');img.src=result.articleImage;img.alt=result.title||'';img.onerror=function(){handleImageError(this,init);};av.appendChild(img);}
      else av.innerHTML='<i class="fas fa-align-left" style="font-size:16px;"></i>';
      const date=new Date(result.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
      const ct=document.createElement('div');ct.className='result-content';
      ct.innerHTML=`<div class="result-title">${escHtml(result.title)}</div><div class="result-subtitle">by @${escHtml(result.authorUsername)} · ${date}</div><div class="result-excerpt">${highlightText(result.excerpt,query)}</div>`;
      const badge=document.createElement('span');badge.className='result-type-badge article-content';badge.textContent='Content';
      li.appendChild(av);li.appendChild(ct);li.appendChild(badge);
      li.onclick=()=>location.href=`https://patholytica.com/dailyfeed?article=${result.id}`;

    } else if(result.type==='playlist'){
      const init=(result.name||'L')[0].toUpperCase();
      const av=document.createElement('div');av.className='result-avatar playlist';
      av.innerHTML='<i class="fas fa-layer-group" style="font-size:16px;"></i>';
      const ct=document.createElement('div');ct.className='result-content';
      ct.innerHTML=`<div class="result-title">${escHtml(result.name)}</div><div class="result-subtitle">${result.article_count||0} article${(result.article_count||0)!==1?'s':''}</div>`;
      const badge=document.createElement('span');badge.className='result-type-badge playlist';badge.textContent='Library';
      li.appendChild(av);li.appendChild(ct);li.appendChild(badge);
      li.onclick=()=>location.href=`https://patholytica.com/dailyfeed?playlist=${result.id}`;
    }

    resultsList.appendChild(li);
  });
}

searchInput.focus();
