(function(){
  const THEMES=['theme-dark','theme-light'];
  const FONTS=['font-serif','font-slab','font-modern'];
  const SIZES=['fontsize-sm','fontsize-md','fontsize-lg','fontsize-xl'];

  function applyTheme(val){
    THEMES.forEach(t=>document.body.classList.remove(t));
    document.body.classList.add(val);
    localStorage.setItem('pref_theme',val);
  }
  function applyFont(val){
    FONTS.forEach(f=>document.body.classList.remove(f));
    document.body.classList.add(val);
    localStorage.setItem('pref_fontfam',val);
  }
  function applySize(val){
    SIZES.forEach(s=>document.body.classList.remove(s));
    document.body.classList.add(val);
    localStorage.setItem('pref_fontsize',val);
  }
  function applyEmoji(on){
    document.body.classList.toggle('no-emoji-effects',!on);
    localStorage.setItem('pref_noEmoji',on?'0':'1');
  }

  function syncAllPills(){
    const curTheme=THEMES.find(t=>document.body.classList.contains(t))||'theme-dark';
    const curFont=FONTS.find(f=>document.body.classList.contains(f))||'font-serif';
    const curSize=SIZES.find(s=>document.body.classList.contains(s))||'fontsize-md';
    const emojiOn=!document.body.classList.contains('no-emoji-effects');
    ['sp-themes','ds-themes'].forEach(id=>{const el=document.getElementById(id);if(!el)return;el.querySelectorAll('[data-val]').forEach(b=>b.classList.toggle('active',b.dataset.val===curTheme));});
    ['sp-fonts','ds-fonts'].forEach(id=>{const el=document.getElementById(id);if(!el)return;el.querySelectorAll('[data-val]').forEach(b=>b.classList.toggle('active',b.dataset.val===curFont));});
    ['sp-sizes','ds-sizes'].forEach(id=>{const el=document.getElementById(id);if(!el)return;el.querySelectorAll('[data-val]').forEach(b=>b.classList.toggle('active',b.dataset.val===curSize));});
    ['sp-emoji-toggle','ds-emoji-toggle'].forEach(id=>{const el=document.getElementById(id);if(!el)return;el.classList.toggle('on',emojiOn);});
  }

  function setupGroup(containerId,applyFn){
    const el=document.getElementById(containerId);if(!el)return;
    el.addEventListener('click',e=>{const btn=e.target.closest('[data-val]');if(!btn)return;applyFn(btn.dataset.val);syncAllPills();});
  }
  setupGroup('sp-themes',applyTheme);setupGroup('ds-themes',applyTheme);
  setupGroup('sp-fonts',applyFont);setupGroup('ds-fonts',applyFont);
  setupGroup('sp-sizes',applySize);setupGroup('ds-sizes',applySize);
  ['sp-emoji-toggle','ds-emoji-toggle'].forEach(id=>{
    const el=document.getElementById(id);if(!el)return;
    el.addEventListener('click',()=>{const nowOn=document.body.classList.contains('no-emoji-effects');applyEmoji(nowOn);syncAllPills();});
  });

  let _popOpen=false;
  window.closeSettingsPopover=function(){document.getElementById('settingsPopover').classList.remove('open');_popOpen=false;};
  window.toggleSettingsPopover=function(btn){
    const pop=document.getElementById('settingsPopover');
    _popOpen=!_popOpen;
    if(_popOpen){
      const r=btn.getBoundingClientRect();
      pop.style.top=(r.bottom+8)+'px';
      pop.style.right=Math.max(8,window.innerWidth-r.right)+'px';
      pop.style.left='auto';
      pop.classList.add('open');
      syncAllPills();
      setTimeout(()=>document.addEventListener('click',function oc(e){if(!pop.contains(e.target)&&e.target!==btn&&!btn.contains(e.target)){pop.classList.remove('open');_popOpen=false;}document.removeEventListener('click',oc);},10));
    } else {
      pop.classList.remove('open');
    }
  };

  document.addEventListener('DOMContentLoaded',syncAllPills);
  window._syncSettingsPills=syncAllPills;
})();
