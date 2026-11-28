window.openCreateMenu=function(){
  document.getElementById('createMenuOverlay').classList.add('open');
};
window.closeCreateMenu=function(e){
  if(!e||e.target===document.getElementById('createMenuOverlay'))
    document.getElementById('createMenuOverlay').classList.remove('open');
};
