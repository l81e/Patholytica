/* Patholytica theme helper: reading progress bar on article pages. */
(function(){
  function init(){
    if(!/article/.test(location.pathname))return;
    var b=document.createElement('div');b.id='px-progress';document.body.appendChild(b);
    document.addEventListener('scroll',function(e){
      var el=(e.target&&e.target.scrollHeight&&e.target!==document)?e.target:document.scrollingElement;
      if(!el)return;var h=el.scrollHeight-el.clientHeight;
      b.style.width=(h>0?Math.min(100,el.scrollTop/h*100):0)+'%';
    },true);
  }
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
