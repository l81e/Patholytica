/* ── Emoji rendering system ── */
const EMOJI_MAP={
  '🔍':'emo-magnify','❗':'emo-urgent','📌':'emo-pinned','🔥':'emo-fire','💎':'emo-diamond',
  '🟡':'emo-yellow','🔵':'emo-blue','🟢':'emo-green','🟣':'emo-purple','🔴':'emo-red',
  '⚫':'emo-dark','🧠':'emo-brain','📖':'emo-book','💡':'emo-idea','🎯':'emo-target',
  '🧩':'emo-puzzle','🏷️':'emo-tag','🔬':'emo-micro','⚠️':'emo-warning','✅':'emo-check',
  '❌':'emo-cross','⏳':'emo-hourglass','🔒':'emo-lock','🔓':'emo-unlock','⚡':'emo-lightning',
  '🌊':'emo-wave','🌀':'emo-spin','💫':'emo-float','🚀':'emo-rocket','🎬':'emo-cinematic',
  '🌟':'emo-star','✨':'emo-sparkle','🌈':'emo-rainbow','👑':'emo-crown','🪄':'emo-magic',
  '❤️':'emo-heart','😄':'emo-happy','😌':'emo-calm','😮':'emo-surprised','😎':'emo-cool',
  '🤖':'emo-robot','🧪':'emo-science','🏛️':'emo-temple','🌍':'emo-earth','💰':'emo-money',
  '⚖️':'emo-balance','📡':'emo-signal','🎵':'emo-music','🧊':'emo-ice','🔊':'emo-sound',
};
function buildEmojiPattern(){
  const keys=Object.keys(EMOJI_MAP).sort((a,b)=>b.length-a.length);
  const escaped=keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  return new RegExp(`(${escaped})([\\s\\S]*?)\\1`,'gu');
}
function escHtmlET(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function renderEmojiText(text){
  const re=buildEmojiPattern();
  let result='',lastIndex=0,match;
  while((match=re.exec(text))!==null){
    result+=escHtmlET(text.slice(lastIndex,match.index));
    const cls=EMOJI_MAP[match[1]];
    result+=`<span class="${cls}">${renderEmojiText(match[2])}</span>`;
    lastIndex=re.lastIndex;
  }
  result+=escHtmlET(text.slice(lastIndex));
  return result;
}

/* ── OG meta updater ── */
function updateOGMeta(ud, articleCount, followerCount){
  const displayName = ud.full_name || ud.username || 'User';
  const username = ud.username || '';
  const bio = ud.bio || '';
  const pfp = ud.pfp || 'https://patholytica.com/IMG_3220.png';
  const url = `https://patholytica.com/profile.html?username=${encodeURIComponent(username)}`;

  const title = `${displayName} (@${username}) — Patholytica`;
  const desc = bio
    ? `${bio.slice(0,120)}${bio.length>120?'…':''} · ${followerCount} followers · ${articleCount} articles`
    : `${followerCount} followers · ${articleCount} articles on Patholytica`;

  const setMeta = (sel, attr, val) => { const el=document.querySelector(sel); if(el) el.setAttribute(attr,val); };
  setMeta('#og-title','content',title);
  setMeta('#og-description','content',desc);
  setMeta('#og-image','content',pfp);
  setMeta('#og-url','content',url);
  setMeta('#tw-title','content',title);
  setMeta('#tw-description','content',desc);
  setMeta('#tw-image','content',pfp);
  document.title = title;
}

/* ── Theme toggle — shares localStorage keys with the homepage
   (pref_theme / pref_fontfam) so a choice made on either page is
   reflected on the other. This header button only cycles theme
   (light/dark); font family stays whatever was last set from the
   homepage's settings popover. ── */
window.toggleTheme=function(){
  const isLight=document.body.classList.contains('theme-light');
  document.body.classList.remove('theme-dark','theme-light');
  document.body.classList.add(isLight?'theme-dark':'theme-light');
  localStorage.setItem('pref_theme', isLight?'theme-dark':'theme-light');
};
