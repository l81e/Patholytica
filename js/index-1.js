(function(){
  const theme   = localStorage.getItem('pref_theme')    || 'theme-dark';
  const fontFam = localStorage.getItem('pref_fontfam')  || 'font-serif';
  const fontSize= localStorage.getItem('pref_fontsize') || 'fontsize-md';
  const noEmoji = localStorage.getItem('pref_noEmoji')  === '1';
  const safeTheme = (theme === 'theme-light') ? 'theme-light' : 'theme-dark';
  document.body.className = [safeTheme, fontFam, fontSize, noEmoji ? 'no-emoji-effects' : ''].filter(Boolean).join(' ');
})();
