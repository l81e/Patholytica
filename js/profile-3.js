window.showToast=function(msg,type='success'){
  const el=document.getElementById('toast');
  el.querySelector('i').className=type==='success'?'fas fa-check-circle':type==='warning'?'fas fa-exclamation-triangle':'fas fa-exclamation-circle';
  document.getElementById('toastText').textContent=msg;
  el.className=`toast ${type} show`;
  clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),3200);
};
// Back-compat alias — existing code below calls showNotif(...)
window.showNotif=window.showToast;
