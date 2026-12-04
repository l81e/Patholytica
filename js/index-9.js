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

/* ══════════════════════════════════════════════
   FEED PAGER
   The feed no longer uses native scroll-snap or native scrolling on
   #postsWrapper. The pager is the only thing that sets its position and
   it remembers the active CARD, not a pixel offset. Anything that
   changes the layout (cards added or removed, resize, media, keyboard)
   is followed by putting the wrapper back on the active card.

   Zones: the feed column is split into thirds. In the right third a
   vertical swipe or wheel moves to the previous/next card. In the left
   two thirds it scrolls inside the article. Where nothing under the
   finger can scroll (picker card, end card, short article) any part of
   the card moves the feed.
══════════════════════════════════════════════ */
(function(){
  const wrapper = document.getElementById('postsWrapper');
  if(!wrapper) return;
  const CARD_SEL = '.library-picker-card,.article-card,.mcq-card,.end-feed-card,.skeleton-card';
  let active = null;
  let anim = null;

  const cards = () => Array.from(wrapper.children).filter(c => c.matches(CARD_SEL));
  const top = el => el.offsetTop - wrapper.offsetTop;

  function place(el){
    if(anim){cancelAnimationFrame(anim);anim=null;}
    wrapper.scrollTop = top(el);
  }
  function setActive(el, instant){
    if(!el) return;
    active = el;
    if(instant){place(el);return;}
    const from = wrapper.scrollTop, to = top(el);
    if(Math.abs(to - from) < 2){place(el);return;}
    if(anim) cancelAnimationFrame(anim);
    const t0 = performance.now(), dur = 380;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      wrapper.scrollTop = from + (top(el) - from) * e;
      if(k < 1) anim = requestAnimationFrame(step);
      else{anim = null;wrapper.scrollTop = top(el);}
    };
    anim = requestAnimationFrame(step);
  }
  function go(dir){
    const list = cards();
    if(!list.length) return;
    let i = list.indexOf(active);
    if(i < 0) i = 0;
    const next = list[Math.max(0, Math.min(list.length - 1, i + dir))];
    if(next !== active) setActive(next, false);
  }
  function realign(){
    if(anim) return;
    const list = cards();
    if(!list.length) return;
    if(!active || !wrapper.contains(active)) active = list[0];
    if(Math.abs(wrapper.scrollTop - top(active)) > 1) wrapper.scrollTop = top(active);
  }

  // Used by the feed code to jump to a card (first article after load).
  window.feedPager = {goTo: (el, instant) => setActive(el, instant !== false), go: go, realign: realign};

  // Layout changes never move the reader: put the wrapper back on the active card.
  new MutationObserver(realign).observe(wrapper, {childList: true});
  new ResizeObserver(realign).observe(wrapper);
  window.addEventListener('resize', realign);
  // Anything else that moves the wrapper (focus scrolling, browser quirks) is undone.
  wrapper.addEventListener('scroll', () => { if(!anim) realign(); }, {passive: true});

  /* zones */
  function inRightThird(x){
    const r = wrapper.getBoundingClientRect();
    return (x - r.left) > r.width * 2 / 3;
  }
  function innerScroller(el){
    while(el && el !== wrapper){
      if(el.nodeType === 1){
        const oy = getComputedStyle(el).overflowY;
        if((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
      }
      el = el.parentNode;
    }
    return null;
  }
  const movesFeed = (x, target) => inRightThird(x) || !innerScroller(target);

  // touch
  let t = null;
  wrapper.addEventListener('touchstart', e => {
    if(e.touches.length !== 1){t = null;return;}
    const p = e.touches[0];
    t = {x: p.clientX, y: p.clientY, t: Date.now(), mode: null, feed: movesFeed(p.clientX, e.target)};
  }, {passive: true});
  wrapper.addEventListener('touchmove', e => {
    if(!t) return;
    const p = e.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
    if(t.mode === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)){
      t.mode = (t.feed && Math.abs(dy) > Math.abs(dx)) ? 'feed' : 'native';
    }
    if(t.mode === 'feed' && e.cancelable) e.preventDefault();
  }, {passive: false});
  wrapper.addEventListener('touchend', e => {
    if(!t) return;
    const c = e.changedTouches[0], dy = c.clientY - t.y, dt = Math.max(1, Date.now() - t.t);
    if(t.mode === 'feed' && (Math.abs(dy) > 50 || (Math.abs(dy) > 20 && Math.abs(dy) / dt > 0.4))) go(dy < 0 ? 1 : -1);
    t = null;
  }, {passive: true});
  wrapper.addEventListener('touchcancel', () => { t = null; }, {passive: true});

  // wheel / trackpad: one card per gesture
  let wheelLock = 0;
  wrapper.addEventListener('wheel', e => {
    if(!movesFeed(e.clientX, e.target)) return;
    e.preventDefault();
    const now = Date.now();
    if(now < wheelLock || Math.abs(e.deltaY) < 4) return;
    wheelLock = now + 650;
    go(e.deltaY > 0 ? 1 : -1);
  }, {passive: false});

  // keyboard
  document.addEventListener('keydown', e => {
    if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if(/INPUT|TEXTAREA|SELECT|BUTTON/.test(tag) || (document.activeElement && document.activeElement.isContentEditable)) return;
    if(e.key === 'ArrowDown' || e.key === 'PageDown'){e.preventDefault();go(1);}
    else if(e.key === 'ArrowUp' || e.key === 'PageUp'){e.preventDefault();go(-1);}
  });
})();
