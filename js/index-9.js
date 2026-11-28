(function(){
  const LP_DURATION = 480;
  const LP_MOVE_TOLERANCE = 10;
  const LP_DESELECT_GUARD = 400;

  let lpTimer = null;
  let lpStartX = 0, lpStartY = 0;
  let lpArmedCard = null;
  let lpFired = false;
  let lpSuppressClickUntil = 0;
  let lpDeselectGuardTimer = null;

  function isInteractive(el){
    return !!el.closest('button,a,.term-link,.action-buttons,.author-name,.author-avatar,.follow-btn,.card-edit-btn,.mcq-option,input,.article-title-link,.mcq-question-link');
  }

  function clearLpTimer(){
    if(lpTimer){clearTimeout(lpTimer);lpTimer=null;}
  }

  function armCard(card){
    card.classList.add('no-select-lp');
  }
  function disarmCard(card){
    if(!card.classList.contains('full-view-mode')){
      card.classList.remove('no-select-lp');
    }
  }

  function toggleFullView(card){
    const wasFullView = card.classList.contains('full-view-mode');
    if(wasFullView){
      card.classList.remove('full-view-mode');
      // Keep selection/callout suppressed for a short guard window after
      // turning full-view OFF. The long-press that triggers this toggle
      // is still an active touch/press at this instant — if we strip
      // user-select immediately, the OS can interpret the tail end of
      // that same press as a text-selection / callout gesture, which is
      // exactly the "text editor" popup bug. We release the guard on the
      // same timescale as lpSuppressClickUntil below, once the physical
      // press has actually ended.
      if(lpDeselectGuardTimer){clearTimeout(lpDeselectGuardTimer);}
      lpDeselectGuardTimer = setTimeout(()=>{
        if(!card.classList.contains('full-view-mode')){
          card.classList.remove('no-select-lp');
        }
        lpDeselectGuardTimer = null;
      }, LP_DESELECT_GUARD);
    }else{
      document.querySelectorAll('.article-card.full-view-mode,.mcq-card.full-view-mode').forEach(c=>{
        if(c!==card){
          c.classList.remove('full-view-mode');
          c.classList.remove('no-select-lp');
        }
      });
      card.classList.add('full-view-mode');
      card.classList.add('no-select-lp');
    }
    const footer = document.getElementById('footerBar');
    if(footer && !isDesktop()){
      const anyExpanded = !!document.querySelector('.article-card.full-view-mode,.mcq-card.full-view-mode');
      footer.classList.toggle('full-view-hidden', anyExpanded);
    }
  }

  function onPressStart(e, card){
    if(isInteractive(e.target))return;
    if(e.touches && e.touches.length > 1)return;

    const point = e.touches ? e.touches[0] : e;
    lpStartX = point.clientX;
    lpStartY = point.clientY;
    lpFired = false;
    lpArmedCard = card;
    armCard(card);

    clearLpTimer();
    lpTimer = setTimeout(()=>{
      lpFired = true;
      toggleFullView(card);
      lpSuppressClickUntil = Date.now() + 400;
      lpTimer = null;
    }, LP_DURATION);
  }

  function onPressMove(e){
    if(!lpArmedCard)return;
    const point = e.touches ? e.touches[0] : e;
    const dx = Math.abs(point.clientX - lpStartX);
    const dy = Math.abs(point.clientY - lpStartY);
    if(dx > LP_MOVE_TOLERANCE || dy > LP_MOVE_TOLERANCE){
      clearLpTimer();
      if(lpArmedCard && !lpFired)disarmCard(lpArmedCard);
      lpArmedCard = null;
    }
  }

  function onPressEnd(){
    clearLpTimer();
    if(lpArmedCard && !lpFired)disarmCard(lpArmedCard);
    lpArmedCard = null;
  }

  const wrapper = document.getElementById('postsWrapper');

  wrapper.addEventListener('touchstart', function(e){
    const card = e.target.closest('.article-card,.mcq-card');
    if(!card)return;
    onPressStart(e, card);
  }, {passive:true});
  wrapper.addEventListener('touchmove', onPressMove, {passive:true});
  wrapper.addEventListener('touchend', onPressEnd, {passive:true});
  wrapper.addEventListener('touchcancel', onPressEnd, {passive:true});

  wrapper.addEventListener('mousedown', function(e){
    if(e.button !== 0)return;
    const card = e.target.closest('.article-card,.mcq-card');
    if(!card)return;
    onPressStart(e, card);
  });
  wrapper.addEventListener('mousemove', onPressMove);
  window.addEventListener('mouseup', onPressEnd);

  wrapper.addEventListener('contextmenu', function(e){
    const card = e.target.closest('.article-card,.mcq-card');
    if(card && !isInteractive(e.target)){
      e.preventDefault();
    }
  });

  wrapper.addEventListener('click', function(e){
    if(Date.now() < lpSuppressClickUntil){
      const card = e.target.closest('.article-card,.mcq-card');
      if(card && !isInteractive(e.target)){
        e.preventDefault();
        e.stopPropagation();
      }
    }
  }, true);
})();
