/* ══════════════════════════════════════
 UI lock/unlock + reset (called from the module script above)
══════════════════════════════════════ */
function lockUI(){
  ['publishBtn','libraryBtn'].forEach(id=>{const el=document.getElementById(id);if(el)el.disabled=true;});
  document.getElementById('progressOverlay').classList.add('show');
}
function unlockUI(){
  document.getElementById('progressOverlay').classList.remove('show');
  syncGlobalButtons();
}
function resetAllCards(){
  initCards();
}

/* Expose functions the module script calls back into */
window.cards=cards;
window.activeIdx=activeIdx;
window.cardIsValid=cardIsValid;
window.commitActiveTextBlocks=commitActiveTextBlocks;
window.lockUI=lockUI;
window.unlockUI=unlockUI;
window.resetAllCards=resetAllCards;
window.showToast=showToast;
window.setProgress=setProgress;
window.populateUser=populateUser;

/* Keep window.cards pointing at the live array even after reassignment inside initCards() */
const _origInitCards=initCards;
initCards=function(){
  _origInitCards();
  window.cards=cards;
};

/* init on load */
initCards();
