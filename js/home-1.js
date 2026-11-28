/* preferences (shared keys with the other pages) */
(function(){
  let t='theme-dark',f='font-modern';
  try{t=localStorage.getItem('pref_theme')||t;f=localStorage.getItem('pref_fontfam')||f;}catch(e){}
  document.body.className=[t==='theme-light'?'theme-light':'theme-dark',['font-serif','font-slab','font-modern'].includes(f)?f:'font-modern'].join(' ');
})();

/* block copying + zoom (form fields stay normal) */
(function(){
  const ff=el=>el&&(el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.isContentEditable);
  ['copy','cut','contextmenu','selectstart','dragstart'].forEach(ev=>document.addEventListener(ev,e=>{if(!ff(e.target))e.preventDefault();}));
  ['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault()));
  document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault();},{passive:false});
  let last=0;
  document.addEventListener('touchend',e=>{const n=Date.now();if(!ff(e.target)&&n-last<=300)e.preventDefault();last=n;},{passive:false});
})();

/* helpers */
window.esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
window.fmtNum=n=>{n=n||0;if(n>=1e6)return(n/1e6).toFixed(1)+'M';if(n>=1000)return(n/1000).toFixed(1)+'K';return String(n);};
window.relTime=d=>{const ms=Date.now()-new Date(d).getTime(),m=Math.floor(ms/6e4),h=Math.floor(ms/36e5),dy=Math.floor(ms/864e5);if(m<1)return'just now';if(m<60)return m+'m ago';if(h<24)return h+'h ago';if(dy<7)return dy+'d ago';return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric'});};
window.showToast=m=>{const t=document.getElementById('toast');t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2400);};
const MARKERS=['🔍','❗','📌','🔥','💎','🟡','🔵','🟢','🟣','🔴','⚫','🧠','📖','💡','🎯','🧩','🏷️','🔬','⚠️','✅','❌','⏳','🔒','🔓','⚡','🌊','🌀','💫','🚀','🎬','🌟','✨','🌈','👑','🪄','❤️','😄','😌','😮','😎','🤖','🧪','🏛️','🌍','💰','⚖️','📡','🎵','🧊','🔊'];
const MRE=new RegExp(MARKERS.join('|'),'gu');
window.plainText=s=>String(s||'').replace(MRE,'').replace(/<[^>]{0,600}>/g,'').replace(/\s+/g,' ').trim();

/* saved libraries (same key as the feed picker) */
const LS_SAVED='patholytica_saved_libs';
function getSaved(){try{const r=JSON.parse(localStorage.getItem(LS_SAVED)||'[]');return Array.isArray(r)?r:[];}catch(e){return[];}}
function removeSaved(id){try{localStorage.setItem(LS_SAVED,JSON.stringify(getSaved().filter(l=>String(l.id)!==String(id))));}catch(e){}}

/* floating panels */
window.closeAllPanels=()=>['settingsPopover','notifPanel','savedPanel'].forEach(id=>document.getElementById(id).classList.remove('open'));
function togglePanel(id,anchor,width,onOpen){
  const p=document.getElementById(id),was=p.classList.contains('open');
  closeAllPanels();if(was)return;
  const w=Math.min(width,window.innerWidth-24),r=anchor.getBoundingClientRect();
  p.style.top=(r.bottom+8)+'px';
  p.style.left=Math.max(8,Math.min(r.right-w,window.innerWidth-w-8))+'px';
  p.classList.add('open');
  if(onOpen)onOpen();
  if(p._oc)document.removeEventListener('click',p._oc);
  p._oc=e=>{if(!p.classList.contains('open')){document.removeEventListener('click',p._oc);return;}if(!p.contains(e.target)&&!anchor.contains(e.target)){p.classList.remove('open');document.removeEventListener('click',p._oc);}};
  setTimeout(()=>document.addEventListener('click',p._oc),10);
}
window.addEventListener('scroll',closeAllPanels,{passive:true});

/* saved panel */
function renderSavedPanel(){
  const list=document.getElementById('savedList'),libs=getSaved();
  if(!libs.length){list.innerHTML='<div class="n-empty"><i class="fas fa-bookmark"></i><p>No saved libraries yet</p></div>';return;}
  list.innerHTML=libs.map(l=>{
    const c=l._count||0;
    const thumb=l.thumbnail_url?`<img src="${esc(l.thumbnail_url)}" alt="">`:'<i class="fas fa-layer-group"></i>';
    return `<div class="s-item" data-id="${esc(String(l.id))}"><div class="s-thumb">${thumb}</div><div class="s-info"><div class="s-name">${esc(l.name||'Untitled')}</div><div class="s-meta">${c} article${c!==1?'s':''}</div></div><button class="s-remove" title="Remove" aria-label="Remove"><i class="fas fa-times"></i></button></div>`;
  }).join('');
}
document.getElementById('savedList').addEventListener('click',e=>{
  const item=e.target.closest('.s-item');if(!item)return;
  const id=item.dataset.id;
  if(e.target.closest('.s-remove')){e.stopPropagation();removeSaved(id);renderSavedPanel();showToast('Removed from saved');return;}
  location.href='https://patholytica.com/dailyfeed?playlist='+encodeURIComponent(id);
});
window.handleBookmarkBtn=btn=>togglePanel('savedPanel',btn,320,renderSavedPanel);

const COMMUNITY=[
  {cls:'discord',icon:'fa-brands fa-discord',msg:'Join our early community on Discord — be among the first members.',href:'https://discord.gg/cx6cWF4KTf'},
  {cls:'insta',icon:'fa-brands fa-instagram',msg:'Follow @patholytica on Instagram for updates and highlights.',href:'https://www.instagram.com/patholytica'}
];
window.communityHTML=()=>COMMUNITY.map(n=>`<a class="n-item" href="${n.href}" target="_blank" rel="noopener"><div class="n-ico ${n.cls}"><i class="${n.icon}"></i></div><div class="n-text"><div class="n-msg">${n.msg}</div><div class="n-time">Patholytica Community</div></div></a>`).join('');
window.handleHeaderBell=btn=>togglePanel('notifPanel',btn,310,()=>{if(window._supabaseNotifLoader)window._supabaseNotifLoader(true);else document.getElementById('notifList').innerHTML=communityHTML();});

(function(){
  const T=['theme-dark','theme-light'],F=['font-serif','font-slab','font-modern'];
  function sync(){
    const t=T.find(x=>document.body.classList.contains(x))||'theme-dark',f=F.find(x=>document.body.classList.contains(x))||'font-modern';
    document.querySelectorAll('#sp-themes [data-val]').forEach(b=>b.classList.toggle('active',b.dataset.val===t));
    document.querySelectorAll('#sp-fonts [data-val]').forEach(b=>b.classList.toggle('active',b.dataset.val===f));
  }
  function wire(id,list,key){
    document.getElementById(id).addEventListener('click',e=>{
      const b=e.target.closest('[data-val]');if(!b)return;
      list.forEach(x=>document.body.classList.remove(x));document.body.classList.add(b.dataset.val);
      try{localStorage.setItem(key,b.dataset.val);}catch(err){}
      sync();
    });
  }
  wire('sp-themes',T,'pref_theme');wire('sp-fonts',F,'pref_fontfam');
  window.handleHeaderSettings=btn=>togglePanel('settingsPopover',btn,230,sync);
  sync();
})();
