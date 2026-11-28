window.shareArticle=function(articleId,title){
  const url=`${location.origin}/dailyfeed?article=${articleId}`;
  function showToast(msg){const t=document.getElementById('shareToast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200);}
  if(navigator.share){
    navigator.share({title:title||'Patholytica Article',url}).catch(()=>{});
  }else{
    navigator.clipboard.writeText(url).then(()=>showToast('🔗 Link copied!')).catch(()=>showToast('🔗 '+url));
  }
  window._recordShareInteraction(articleId);
};
function showFeedToast(msg){const t=document.getElementById('shareToast');t.textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2500);}
