window._termPopupOutside=null;
window.openTermPopup=function(term,explanation,event){
  const popup=document.getElementById('termPopup');
  document.getElementById('termPopupTerm').textContent=term;
  document.getElementById('termPopupBody').innerHTML=explanation;
  const PW=270,PH=150,M=8,vw=window.innerWidth,vh=window.innerHeight;
  let ax=event?event.clientX:vw/2,ay=event?event.clientY:vh/2;
  let left=ax-PW/2,top=ay+14;
  left=Math.max(M,Math.min(left,vw-PW-M));
  if(top+PH>vh-M)top=ay-PH-8;top=Math.max(M,top);
  popup.style.left=left+'px';popup.style.top=top+'px';
  popup.classList.add('active');
  if(window._termPopupOutside)document.removeEventListener('click',window._termPopupOutside);
  setTimeout(()=>{window._termPopupOutside=function(e){if(!popup.contains(e.target)&&!e.target.classList.contains('term-link'))closeTermPopup();};document.addEventListener('click',window._termPopupOutside,{once:true});},10);
};
window.closeTermPopup=function(){
  document.getElementById('termPopup').classList.remove('active');
  if(window._termPopupOutside){document.removeEventListener('click',window._termPopupOutside);window._termPopupOutside=null;}
};
