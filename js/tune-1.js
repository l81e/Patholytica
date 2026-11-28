(function(){
  const theme   = localStorage.getItem('pref_theme')   || 'theme-dark';
  const fontFam = localStorage.getItem('pref_fontfam') || 'font-modern';
  const safeTheme = (theme === 'theme-light') ? 'theme-light' : 'theme-dark';
  document.body.className = [safeTheme, fontFam].filter(Boolean).join(' ');
})();
