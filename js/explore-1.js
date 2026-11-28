(function(){
  const theme = localStorage.getItem('pref_theme') || 'theme-dark';
  document.body.className = (theme === 'theme-light') ? 'theme-light' : 'theme-dark';
})();
