import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig={apiKey:"AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",authDomain:"patholytica.firebaseapp.com",databaseURL:"https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",projectId:"patholytica",storageBucket:"patholytica.firebasestorage.app",messagingSenderId:"738430635282",appId:"1:738430635282:web:8451ef380447c7611137cb"};
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const supabase=window.supabase.createClient("https://ltxgafwywkdcxdlobcah.supabase.co","eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE");

let currentUser=null,viewingUserData=null,isOwnProfile=false;
let articles=[];
let selectedArticles=new Set();
let inSel=false;
let editingArticleId=null;

function getParam(n){return new URLSearchParams(location.search).get(n);}
function fmt(n){if(n>=1e6)return(n/1e6).toFixed(1)+'M';if(n>=1000)return(n/1000).toFixed(1)+'K';return(n||0).toString();}
function fmtDate(d){const now=new Date(),ms=now-d,m=Math.floor(ms/60000),h=Math.floor(ms/3600000),dy=Math.floor(ms/86400000);if(m<60)return m+'m ago';if(h<24)return h+'h ago';if(dy<7)return dy+'d ago';return d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
function isMCQ(c){return typeof c==='string'&&c.trimStart().startsWith('❔');}
function escHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

window.showNotif=function(msg,type='success'){
  const el=document.getElementById('notif');
  el.querySelector('i').className=type==='success'?'fas fa-check-circle':type==='warning'?'fas fa-exclamation-triangle':'fas fa-exclamation-circle';
  document.getElementById('notifText').textContent=msg;
  el.className=`notif ${type} show`;
  clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),4000);
};
window.toggleTheme=function(){const l=document.body.classList.toggle('light-theme');localStorage.setItem('theme',l?'light':'dark');};
window.goBack=function(){if(document.referrer&&document.referrer.includes(location.host))history.back();else location.href='index.html';};

function parseMCQ(content){
  const lines=content.trim().split('\n').map(l=>l.trim()).filter(Boolean);
  const question=lines[0].replace(/^❔/,'').trim();
  const options=lines.slice(1).map(line=>({label:line.replace(/^✅/,'').trim(),correct:line.startsWith('✅')}));
  for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
  return{question,options};
}

async function loadArticles(loggedInUser){
  currentUser=loggedInUser;
  const usernameParam=getParam('username');
  try{
    let ud,userFirebaseId;
    if(usernameParam){
      const{data:pu,error}=await supabase.from('users').select('*').eq('username',usernameParam).single();
      if(error||!pu){renderEmptyNoUser();return;}
      ud=pu;userFirebaseId=pu.firebase_uid;
      isOwnProfile=!!(loggedInUser&&loggedInUser.uid===userFirebaseId);
    } else {
      if(!loggedInUser){setTimeout(()=>location.href='login.html',1200);return;}
      const{data:own}=await supabase.from('users').select('*').eq('firebase_uid',loggedInUser.uid).single();
      if(!own)return;
      ud=own;userFirebaseId=loggedInUser.uid;
      isOwnProfile=true;
    }
    viewingUserData=ud;

    const{data:arts}=await supabase.from('articles').select('*').eq('firebase_user_id',userFirebaseId).order('created_at',{ascending:false});
    articles=arts||[];

    const displayName=ud.full_name||ud.username||'User';
    document.getElementById('headerTitle').textContent='Articles';
    document.getElementById('headerSub').textContent=`@${ud.username||'user'} · ${articles.length} article${articles.length!==1?'s':''}`;

    renderArticlesList();
  }catch(e){console.error(e);}
}

function renderEmptyNoUser(){
  document.getElementById('headerSub').textContent='';
  document.getElementById('articlesList').innerHTML=`<div class="feed-empty"><i class="fas fa-file-alt"></i><h3>User not found</h3></div>`;
}

/* ══════════════════════════════════
   ARTICLE CARD RENDERING
══════════════════════════════════ */
function renderArticlesList(){
  const el=document.getElementById('articlesList');
  if(!articles.length){
    el.innerHTML=`<div class="feed-empty"><i class="fas fa-file-alt"></i><h3>No articles yet</h3><p>${isOwnProfile?"You haven't written anything yet.":"No articles from this user."}</p></div>`;
    return;
  }
  el.innerHTML='';
  articles.forEach((a)=>{
    const mcq=isMCQ(a.content);
    const ud=viewingUserData;
    const avatarHTML=ud?.pfp?`<img src="${escHtml(ud.pfp)}" alt="pfp">`:(ud?.username||'U')[0].toUpperCase();
    const displayName=ud?.full_name||ud?.username||'User';

    const div=document.createElement('div');
    div.className='article-card';
    div.dataset.id=a.id;

    let contentHTML='';
    if(mcq){
      const{question,options}=parseMCQ(a.content);
      const letters=['A','B','C','D','E','F'];
      const optsHTML=options.map((opt,i)=>`
        <button class="card-mcq-opt" data-correct="${opt.correct}">
          <span class="opt-l">${letters[i]||i+1}</span>
          <span>${renderEmojiText(opt.label)}</span>
        </button>`).join('');
      contentHTML=`
        <div class="card-mcq-preview">
          <div class="card-mcq-q">${renderEmojiText(question)}</div>
          <div class="card-mcq-opts">${optsHTML}</div>
          <div class="card-mcq-result" id="mcq-res-${a.id}"></div>
        </div>`;
    } else {
      const excerpt=(a.content||'').replace(/\n/g,' ').slice(0,140);
      contentHTML=`<div class="card-excerpt">${renderEmojiText(excerpt)}${(a.content||'').length>140?'…':''}</div>`;
    }

    div.innerHTML=`
      <div class="card-select-box"><i class="fas fa-check" style="font-size:8px;"></i></div>
      <div class="card-left">
        <div class="card-avatar">${avatarHTML}</div>
      </div>
      <div class="card-right">
        <div class="card-meta-row">
          <span class="card-author">${escHtml(displayName)}</span>
          <span class="card-handle">@${escHtml(ud?.username||'user')}</span>
          <span class="card-dot">·</span>
          <span class="card-time">${fmtDate(new Date(a.created_at))}</span>
          ${mcq?'<span class="mcq-badge-sm"><i class="fas fa-question-circle"></i> MCQ</span>':''}
        </div>
        ${mcq?'':`<div class="card-title">${renderEmojiText(a.title||'Untitled')}</div>`}
        ${contentHTML}
        <div class="card-actions-row">
          <button class="card-action" title="Views"><i class="fas fa-eye"></i> ${fmt(a.views||0)}</button>
          <button class="card-action" title="Likes"><i class="fas fa-heart"></i> ${fmt(a.likes||0)}</button>
          <div class="card-action-spacer"></div>
          ${isOwnProfile?`
          <button class="card-action" onclick="openEditArticle(event,${a.id})" title="Edit"><i class="fas fa-pen"></i></button>
          <button class="card-action danger" onclick="confirmDeleteArticle(event,${a.id})" title="Delete"><i class="fas fa-trash"></i></button>`:''}
        </div>
      </div>`;

    if(mcq){
      let answered=false;
      div.querySelectorAll('.card-mcq-opt').forEach(btn=>{
        btn.addEventListener('click',e=>{
          e.stopPropagation();
          if(answered)return;
          answered=true;
          const isCorrect=btn.dataset.correct==='true';
          div.querySelectorAll('.card-mcq-opt').forEach(b=>b.disabled=true);
          const res=document.getElementById(`mcq-res-${a.id}`);
          if(isCorrect){
            btn.classList.add('correct');
            if(res){res.textContent='✓ Correct!';res.className='card-mcq-result correct';}
          } else {
            btn.classList.add('wrong');
            const correctBtn=div.querySelector('.card-mcq-opt[data-correct="true"]');
            if(correctBtn)correctBtn.classList.add('reveal');
            if(res){res.textContent='✗ Incorrect';res.className='card-mcq-result wrong';}
          }
        });
      });
    }

    if(isOwnProfile){
      let pt,startX,startY;
      div.addEventListener('pointerdown',e=>{
        startX=e.clientX;startY=e.clientY;
        pt=setTimeout(()=>{enterSel();toggleSel(a.id);},600);
      });
      div.addEventListener('pointermove',e=>{
        if(Math.abs(e.clientX-startX)>8||Math.abs(e.clientY-startY)>8)clearTimeout(pt);
      });
      div.addEventListener('pointerup',()=>clearTimeout(pt));
      div.addEventListener('pointerleave',()=>clearTimeout(pt));
      div.addEventListener('pointercancel',()=>clearTimeout(pt));
      div.addEventListener('click',e=>{
        if(e.target.closest('.card-action'))return;
        if(inSel){toggleSel(a.id);return;}
        location.href=`https://patholytica.com/dailyfeed.html?article=${a.id}`;
      });
    } else {
      div.addEventListener('click',e=>{
        if(e.target.closest('.card-mcq-opt'))return;
        location.href=`https://patholytica.com/dailyfeed.html?article=${a.id}`;
      });
    }

    el.appendChild(div);
  });
}

/* ── Selection ── */
function enterSel(){inSel=true;document.getElementById('articlesList').classList.add('selection-mode');document.getElementById('selBar').classList.add('show');}
window.exitSelectionMode=function(){inSel=false;selectedArticles.clear();document.getElementById('articlesList').classList.remove('selection-mode');document.getElementById('selBar').classList.remove('show');document.querySelectorAll('.article-card').forEach(e=>e.classList.remove('selected'));updSel();};
function toggleSel(id){const el=document.querySelector(`.article-card[data-id="${id}"]`);if(!el)return;if(selectedArticles.has(id)){selectedArticles.delete(id);el.classList.remove('selected');}else{selectedArticles.add(id);el.classList.add('selected');}updSel();}
function updSel(){document.getElementById('selCount').textContent=`${selectedArticles.size} selected`;}
window.selectAllArticles=function(){if(!inSel)enterSel();articles.forEach(a=>{selectedArticles.add(a.id);const el=document.querySelector(`.article-card[data-id="${a.id}"]`);if(el)el.classList.add('selected');});updSel();};

/* ── Confirm sheet ── */
function openConfirmSheet(title,msg,cb){
  document.getElementById('confirmTitle').textContent=title;
  document.getElementById('confirmMsg').textContent=msg;
  const btn=document.getElementById('confirmActionBtn');
  btn.onclick=async()=>{btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i> Deleting…';await cb();btn.disabled=false;btn.innerHTML='<i class="fas fa-trash"></i> Delete';closeConfirmSheet();};
  document.getElementById('confirmSheet').classList.add('show');
}
window.closeConfirmSheet=function(){document.getElementById('confirmSheet').classList.remove('show');};
document.getElementById('confirmSheet').addEventListener('click',e=>{if(e.target===e.currentTarget)closeConfirmSheet();});

/* ── Delete article ── */
window.confirmDeleteArticle=function(e,id){
  e.stopPropagation();
  const a=articles.find(x=>x.id===id);
  openConfirmSheet('Delete Article',`"${(a?.title||'').slice(0,60)}" will be permanently deleted.`,async()=>{
    try{
      const{data:success,error}=await supabase.rpc('delete_article_owned',{p_article_id:id,p_firebase_uid:currentUser.uid});
      if(error)throw error;
      if(!success){showNotif('Could not delete — not your article','error');return;}
      articles=articles.filter(x=>x.id!==id);
      renderArticlesList();
      document.getElementById('headerSub').textContent=`@${viewingUserData?.username||'user'} · ${articles.length} article${articles.length!==1?'s':''}`;
      showNotif('Article deleted','success');
    }catch(err){showNotif('Failed to delete','error');}
  });
};

window.confirmBulkDeleteArticles=function(){
  if(!selectedArticles.size){showNotif('None selected','warning');return;}
  const n=selectedArticles.size;
  openConfirmSheet(`Delete ${n} Article${n>1?'s':''}`,`${n} article${n>1?'s':''} will be permanently deleted.`,async()=>{
    try{
      const ids=[...selectedArticles];
      const{data:deletedCount,error}=await supabase.rpc('delete_articles_owned',{p_article_ids:ids,p_firebase_uid:currentUser.uid});
      if(error)throw error;
      articles=articles.filter(x=>!ids.includes(x.id));
      exitSelectionMode();renderArticlesList();
      document.getElementById('headerSub').textContent=`@${viewingUserData?.username||'user'} · ${articles.length} article${articles.length!==1?'s':''}`;
      if(deletedCount<n){
        showNotif(`${deletedCount} of ${n} deleted`,'warning');
      }else{
        showNotif(`${n} article${n>1?'s':''} deleted`,'success');
      }
    }catch(err){showNotif('Failed to delete','error');}
  });
};

/* ── Edit article ── */
window.openEditArticle=function(e,id){
  e.stopPropagation();
  const a=articles.find(x=>x.id===id);if(!a)return;
  editingArticleId=id;
  document.getElementById('editArticleTitle').value=a.title||'';
  document.getElementById('editArticleContent').value=a.content||'';
  document.getElementById('editArticleSheet').classList.add('show');
};
window.closeEditArticle=function(){document.getElementById('editArticleSheet').classList.remove('show');editingArticleId=null;};
window.saveArticle=async function(){
  if(!editingArticleId)return;
  const title=document.getElementById('editArticleTitle').value.trim();
  const content=document.getElementById('editArticleContent').value.trim();
  if(!title){showNotif('Title required','warning');return;}
  const btn=document.getElementById('saveArticleBtn');btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';
  try{
    const{error}=await supabase.rpc('update_article',{
      p_article_id:editingArticleId,
      p_title:title,
      p_content:content
    });
    if(error)throw error;
    const idx=articles.findIndex(x=>x.id===editingArticleId);
    if(idx!==-1){articles[idx].title=title;articles[idx].content=content;}
    closeEditArticle();renderArticlesList();showNotif('Saved','success');
  }catch(err){showNotif('Failed to save','error');}
  btn.disabled=false;btn.innerHTML='<i class="fas fa-check"></i> Save';
};
document.getElementById('editArticleSheet').addEventListener('click',e=>{if(e.target===e.currentTarget)closeEditArticle();});

onAuthStateChanged(auth,async user=>{currentUser=user||null;await loadArticles(user);});
