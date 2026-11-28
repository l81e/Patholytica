import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const app=initializeApp({
  apiKey:"AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",
  authDomain:"patholytica.firebaseapp.com",
  databaseURL:"https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:"patholytica",
  storageBucket:"patholytica.firebasestorage.app",
  messagingSenderId:"738430635282",
  appId:"1:738430635282:web:8451ef380447c7611137cb"
});
const auth=getAuth(app);
const supabase=window.supabase.createClient(
  "https://ltxgafwywkdcxdlobcah.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"
);
const $=id=>document.getElementById(id);

let fbUser=null,me=null,authDone=false,dataLoaded=false,followerCount=0;
let myStats=[],notifs=[];

/* ── Create menu ── */
$('createBtn').addEventListener('click',()=>{closeAllPanels();$('createOverlay').classList.add('open');});
const closeCreate=()=>$('createOverlay').classList.remove('open');

/* ── Auth ── */
onAuthStateChanged(auth,async user=>{
  fbUser=user||null;me=null;
  if(user){
    try{
      const{data:ud,error}=await supabase.from('users').select('id,username,pfp,full_name,bio').eq('firebase_uid',user.uid).maybeSingle();
      if(ud&&!error)me={user_id:ud.id,...ud,firebase_uid:user.uid};
    }catch(e){console.error('[home] auth',e);}
  }
  authDone=true;
  updateSettingsProfile();renderHero();
  await Promise.all([loadNotifs(),loadMySpace(),loadFollowing()]);
});
window._doLogout=async()=>{try{await signOut(auth);}catch(e){}location.reload();};

function updateSettingsProfile(){
  const av=$('spAvatar'),nm=$('spName'),st=$('spStatus'),act=$('spAuthAction');
  if(fbUser){
    const l=((me&&(me.username||me.full_name))||'U')[0].toUpperCase();
    av.innerHTML=(me&&me.pfp)?`<img src="${esc(me.pfp)}" alt="">`:esc(l);
    nm.textContent=me?(me.username?'@'+me.username:(me.full_name||'User')):'Account';
    st.textContent='● Logged in';st.className='sp-status online';
    act.innerHTML='<button class="sp-btn sp-out" onclick="window._doLogout()"><i class="fas fa-sign-out-alt"></i> Log out</button>';
  }else{
    av.innerHTML='<i class="fas fa-user" style="font-size:15px;opacity:.5"></i>';
    nm.textContent='Guest';st.textContent='Not logged in';st.className='sp-status';
    act.innerHTML='<button class="sp-btn sp-in" onclick="location.href=\'login.html\'"><i class="fas fa-sign-in-alt"></i> Log in</button>';
  }
}
window.handleSpProfileClick=()=>{
  closeAllPanels();
  if(me&&me.username)location.href='profile.html?username='+encodeURIComponent(me.username);
  else location.href=fbUser?'profile.html':'login.html';
};

/* ── Hero ── */
function renderHero(){
  const body=$('heroBody');
  if(!fbUser){
    body.innerHTML=`<div class="hero-row"><div class="hero-text"><div class="greet">Welcome to</div><div class="hname">Your space</div><div class="hhandle">A quiet corner to create, reflect and keep what matters.</div></div></div>
    <div class="hactions"><a class="btn flex" href="login.html"><i class="fas fa-sign-in-alt"></i> Log in to begin</a></div>`;
    return;
  }
  const h=new Date().getHours();
  const greet=h<5?'Still up?':h<12?'Good morning,':h<18?'Good afternoon,':'Good evening,';
  const first=String((me&&(me.full_name||me.username))||'writer').trim().split(/\s+/)[0];
  const av=(me&&me.pfp)?`<img src="${esc(me.pfp)}" alt="">`:esc((first[0]||'W').toUpperCase());
  const u=me&&me.username;
  const prof=u?`profile.html?username=${encodeURIComponent(u)}`:'profile.html';
  const arts=u?`my-articles.html?username=${encodeURIComponent(u)}`:'my-articles.html';
  const d='–';
  const c=(v,l)=>`<div class="counter"><div class="cval">${v}</div><div class="clabel">${l}</div></div>`;
  body.innerHTML=`<div class="hero-row">
    <div class="hero-text"><div class="greet">${greet}</div><div class="hname">${esc(first)}</div>${u?`<div class="hhandle">@${esc(u)}</div>`:''}</div>
    <div class="havatar" data-href="${prof}">${av}</div></div>
    <div class="counters">${c(dataLoaded?fmtNum(myStats.length):d,'Articles')}${c(dataLoaded?fmtNum(myStats.reduce((s,a)=>s+(a.views||0),0)):d,'Views')}${c(dataLoaded?fmtNum(myStats.reduce((s,a)=>s+(a.likes||0),0)):d,'Likes')}${c(dataLoaded?fmtNum(followerCount):d,'Followers')}</div>
    <div class="hactions"><button class="btn flex" data-href="${prof}"><i class="fas fa-user"></i> Profile</button><button class="btn flex" data-href="${arts}"><i class="fas fa-file-alt"></i> My Articles</button></div>`;
}

/* ── My data ── */
async function loadMySpace(){
  myStats=[];followerCount=0;
  if(me){
    try{
      const[a,f]=await Promise.all([
        supabase.from('articles').select('id,title,views,likes,created_at').eq('firebase_user_id',me.firebase_uid).order('created_at',{ascending:false}),
        supabase.from('subscriptions').select('*',{count:'exact',head:true}).eq('author_id',me.user_id)
      ]);
      myStats=a.data||[];followerCount=f.count||0;
    }catch(e){console.error('[home] loadMySpace',e);}
  }
  dataLoaded=true;
  renderHero();renderWeek();
}

/* ── Your week ── */
const dk=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
function streakOf(keys){const d=new Date();if(!keys.has(dk(d)))d.setDate(d.getDate()-1);let n=0;while(keys.has(dk(d))){n++;d.setDate(d.getDate()-1);}return n;}
function renderWeek(){
  $('secWeek').hidden=!me;
  if(!me||!dataLoaded)return;
  const body=$('weekBody');
  if(!myStats.length){body.innerHTML='<div class="empty"><i class="fas fa-seedling"></i><p>Your week will take shape here once you publish your first article. Tap Create to begin.</p></div>';return;}
  const days=[];
  for(let i=6;i>=0;i--){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);days.push({d,k:dk(d),n:0});}
  const keys=new Set();
  myStats.forEach(a=>{const k=dk(new Date(a.created_at));keys.add(k);const x=days.find(y=>y.k===k);if(x)x.n++;});
  const total=days.reduce((s,x)=>s+x.n,0),max=Math.max(1,...days.map(x=>x.n)),streak=streakOf(keys);
  const avg=Math.round(myStats.reduce((s,a)=>s+(a.views||0),0)/myStats.length);
  let top=null;myStats.forEach(a=>{if(!top||(a.views||0)+(a.likes||0)>(top.views||0)+(top.likes||0))top=a;});
  const bars=days.map((x,i)=>`<div class="wk-col${i===6?' today':''}"><div class="wk-num">${x.n||''}</div><div class="wk-bar${x.n?' on':''}" style="height:${x.n?14+Math.round(x.n/max*54):6}px"></div><div class="wk-day">${'SMTWTFS'[x.d.getDay()]}</div></div>`).join('');
  const st=(v,l)=>`<div class="wk-stat"><div class="cval" style="font-size:16px">${v}</div><div class="clabel">${l}</div></div>`;
  body.innerHTML=`<div class="week">
    <div class="wk-head"><div><div class="wk-big">${total}</div><div class="wk-cap">${total===0?'A quiet week so far — even a few lines count.':'article'+(total!==1?'s':'')+' this week'}</div></div>${streak>0?`<div class="wk-streak"><i class="fas fa-fire"></i> ${streak}-day streak</div>`:''}</div>
    <div class="wk-chart">${bars}</div>
    <div class="wk-stats">${st(total,'This week')}${st(streak,streak===1?'Day streak':'Days streak')}${st(fmtNum(avg),'Avg. views')}</div>
    ${top&&((top.views||0)+(top.likes||0))>0?`<div class="wk-top" data-href="https://patholytica.com/dailyfeed?article=${top.id}"><i class="fas fa-trophy"></i><div class="wk-main"><div class="wk-lbl">Most appreciated</div><div class="wk-ttl">${esc(plainText(top.title)||'Untitled')}</div></div><div class="wk-meta"><span><i class="fas fa-eye"></i>${fmtNum(top.views||0)}</span><span><i class="fas fa-heart"></i>${fmtNum(top.likes||0)}</span></div></div>`:''}
  </div>`;
}

/* ── Following carousel ──
   People you follow. If you follow no one (or you're logged out),
   it shows up to 5 random active writers instead. ── */
async function loadFollowing(){
  const strip=$('followStrip'),sec=$('secFollowing');
  try{
    let list=[],following=false;
    if(me){
      const{data:subs}=await supabase.from('subscriptions').select('author_id').eq('follower_id',me.user_id);
      const ids=[...new Set((subs||[]).map(s=>s.author_id))];
      if(ids.length){
        const{data:us}=await supabase.from('users').select('id,firebase_uid,username,full_name,pfp').in('id',ids);
        list=us||[];following=list.length>0;
      }
    }
    if(!list.length){
      const{data:arts}=await supabase.from('articles').select('firebase_user_id').order('created_at',{ascending:false}).limit(400);
      const counts={};
      (arts||[]).forEach(a=>{if(a.firebase_user_id&&(!fbUser||a.firebase_user_id!==fbUser.uid))counts[a.firebase_user_id]=(counts[a.firebase_user_id]||0)+1;});
      const pool=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,20).map(([u])=>u);
      for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
      const uids=pool.slice(0,5);
      if(uids.length){
        const{data:us}=await supabase.from('users').select('id,firebase_uid,username,full_name,pfp').in('firebase_uid',uids);
        list=us||[];
      }
    }
    if(!list.length){sec.hidden=true;return;}
    $('followTitle').textContent=following?'Following':'Writers to discover';
    strip.innerHTML=list.map(u=>{
      const name=u.username?'@'+u.username:(u.full_name||'Writer');
      const init=(name.replace(/^@/,'')[0]||'?').toUpperCase();
      return `<div class="pill-w" data-username="${esc(u.username||'')}"><div class="circle">${u.pfp?`<img src="${esc(u.pfp)}" alt="">`:esc(init)}</div><div class="pname">${esc(name)}</div></div>`;
    }).join('');
    sec.hidden=false;
  }catch(e){console.error('[home] loadFollowing',e);sec.hidden=true;}
}
$('followStrip').addEventListener('click',e=>{
  const p=e.target.closest('.pill-w');if(!p)return;
  const u=p.dataset.username;
  if(u)location.href='profile.html?username='+encodeURIComponent(u);
  else showToast("This profile isn't available yet");
});

/* ── Notifications (bell panel) ── */
const SPIN='<div class="spin-wrap"><div class="spinner"></div></div>';
function nIcon(t){
  if(t==='like_article'||t==='like_comment')return{cls:'like',icon:'fa-heart'};
  if(t==='comment_on_article'||t==='reply_to_comment')return{cls:'comment',icon:'fa-comment'};
  if(t==='new_follower')return{cls:'follow',icon:'fa-user-plus'};
  if(t==='new_article_from_following')return{cls:'article',icon:'fa-file-alt'};
  return{cls:'follow',icon:'fa-bell'};
}
function nHTML(n){
  const{cls,icon}=nIcon(n.type);
  let t='#';
  if(n.article_id)t='https://patholytica.com/dailyfeed?article='+n.article_id;
  else if(n.playlist_id)t='https://patholytica.com/dailyfeed?playlist='+n.playlist_id;
  return `<div class="n-item${n.is_read?'':' unread'}" data-id="${n.id}" data-target="${esc(t)}"><div class="n-ico ${cls}"><i class="fas ${icon}"></i></div><div class="n-text"><div class="n-msg">${esc(n.message||'New notification')}</div><div class="n-time">${relTime(n.created_at)}</div></div></div>`;
}
function updateBadge(){
  const b=$('badge'),u=notifs.filter(n=>!n.is_read).length;
  if(u>0){b.textContent=u>9?'9+':u;b.classList.add('show');}else b.classList.remove('show');
}
async function loadNotifs(silent){
  const list=$('notifList');
  if(!me){
    if(!authDone){list.innerHTML=communityHTML()+SPIN;return;}
    list.innerHTML=communityHTML()+(fbUser
      ?'<div class="n-empty"><i class="fas fa-bell-slash"></i><p>We couldn\'t load your notifications.</p></div>'
      :'<div class="n-empty"><i class="fas fa-bell"></i><p>Log in to see your notifications</p><a class="n-login" href="login.html">Log in</a></div>');
    $('badge').classList.remove('show');return;
  }
  if(!silent||!notifs.length)list.innerHTML=communityHTML()+SPIN;
  try{
    const{data}=await supabase.from('notifications').select('*').eq('recipient_id',me.user_id).order('created_at',{ascending:false}).limit(30);
    notifs=data||[];
    list.innerHTML=communityHTML()+(notifs.length?notifs.map(nHTML).join(''):'<div class="n-empty"><i class="fas fa-bell-slash"></i><p>No notifications yet</p></div>');
    updateBadge();
  }catch(e){list.innerHTML=communityHTML()+'<div class="n-empty"><i class="fas fa-exclamation-triangle"></i><p>Failed to load</p></div>';}
}
window._supabaseNotifLoader=loadNotifs;

async function markOne(id){
  const n=notifs.find(x=>String(x.id)===String(id));
  if(n&&!n.is_read){
    n.is_read=true;
    document.querySelectorAll(`.n-item[data-id="${id}"]`).forEach(x=>x.classList.remove('unread'));
    updateBadge();
    try{await supabase.rpc('mark_notification_read',{p_notification_id:parseInt(id),p_firebase_uid:me.firebase_uid});}catch(e){}
  }
}
async function markAll(){
  if(!me)return;
  notifs.forEach(n=>{n.is_read=true;});
  document.querySelectorAll('.n-item.unread').forEach(x=>x.classList.remove('unread'));
  updateBadge();
  try{await supabase.rpc('mark_all_notifications_read',{p_firebase_uid:me.firebase_uid});}catch(e){}
}

/* ── Global clicks ── */
document.addEventListener('click',async e=>{
  if(e.target===$('createOverlay')){closeCreate();return;}
  const h=e.target.closest('[data-href]');
  if(h){location.href=h.dataset.href;return;}
  if(e.target.closest('[data-markall]')){markAll();return;}
  const ni=e.target.closest('.n-item[data-id]');
  if(ni){await markOne(ni.dataset.id);const t=ni.dataset.target;if(t&&t!=='#')location.href=t;}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeCreate();closeAllPanels();}});

/* ── Init ── */
$('heroDate').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
