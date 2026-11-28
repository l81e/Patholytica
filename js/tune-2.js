(function(){
  const THEMES=['theme-dark','theme-light'];
  const FONTS = ['font-serif','font-slab','font-modern'];
  function applyTheme(val){
    THEMES.forEach(t=>document.body.classList.remove(t));
    document.body.classList.add(val);
    localStorage.setItem('pref_theme', val);
  }
  function applyFont(val){
    FONTS.forEach(f=>document.body.classList.remove(f));
    document.body.classList.add(val);
    localStorage.setItem('pref_fontfam', val);
  }
  function syncPills(){
    const curT = THEMES.find(t=>document.body.classList.contains(t))||'theme-dark';
    const curF = FONTS.find(f=>document.body.classList.contains(f))||'font-modern';
    document.querySelectorAll('#sp-themes [data-val]').forEach(b=>b.classList.toggle('active',b.dataset.val===curT));
    document.querySelectorAll('#sp-fonts [data-val]').forEach(b=>b.classList.toggle('active',b.dataset.val===curF));
  }
  document.getElementById('sp-themes').addEventListener('click',e=>{
    const b=e.target.closest('[data-val]');if(!b)return;applyTheme(b.dataset.val);syncPills();
  });
  document.getElementById('sp-fonts').addEventListener('click',e=>{
    const b=e.target.closest('[data-val]');if(!b)return;applyFont(b.dataset.val);syncPills();
  });
  let _open=false;
  window.closeSettings=function(){
    document.getElementById('settingsPopover').classList.remove('open');
    _open=false;
  };
  window.handleHeaderSettings=function(btn){
    const pop=document.getElementById('settingsPopover');
    _open=!_open;
    if(_open){
      document.getElementById('notifPanel').classList.remove('open');
      document.getElementById('savedPanel').classList.remove('open');
      const r=btn.getBoundingClientRect();
      pop.style.top=(r.bottom+8)+'px';
      let left=r.right-230;
      if(left<8) left=8;
      pop.style.left=left+'px';
      pop.style.right='auto';
      pop.classList.add('open');
      syncPills();
      setTimeout(()=>document.addEventListener('click',function oc(e){
        if(!pop.contains(e.target)&&!btn.contains(e.target)){
          pop.classList.remove('open');_open=false;
        }
        document.removeEventListener('click',oc);
      },10));
    } else {
      pop.classList.remove('open');
    }
  };
  document.addEventListener('DOMContentLoaded',syncPills);
})();
