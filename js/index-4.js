window.spawnHeartBurst=function(x,y){
  const el=document.createElement('div');el.className='heart-burst';
  el.style.left=x+'px';el.style.top=y+'px';
  el.innerHTML=`<svg viewBox="0 0 100 90" xmlns="http://www.w3.org/2000/svg"><path d="M50 85 C50 85 5 55 5 28 C5 14 16 5 28 5 C37 5 45 10 50 18 C55 10 63 5 72 5 C84 5 95 14 95 28 C95 55 50 85 50 85Z" fill="#c8a96e"/></svg>`;
  document.body.appendChild(el);el.addEventListener('animationend',()=>el.remove());
};
