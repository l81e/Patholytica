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
    if(footer && !(typeof isDesktop==='function' && isDesktop())){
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
  let activeIdx = 0;
  let anim = null;

  const cards = () => Array.from(wrapper.children).filter(c => c.matches(CARD_SEL));
  const top = el => el.offsetTop - wrapper.offsetTop;

  function place(el){
    if(anim){cancelAnimationFrame(anim);anim=null;}
    wrapper.scrollTop = top(el);
  }
  function settle(el, v){
    // Finish a released gesture from where the finger left it, at the speed it was moving.
    if(anim) cancelAnimationFrame(anim);
    const from = wrapper.scrollTop, to = top(el), dist = Math.abs(to - from);
    if(dist < 2){place(el);return;}
    const speed = Math.max(Math.abs(v || 0), 0.7);
    const dur = Math.max(110, Math.min(300, dist / speed));
    const t0 = performance.now();
    const step = now => {
      if(!wrapper.contains(el)){anim = null;fixActive();wrapper.scrollTop = top(active);return;}
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 2);
      wrapper.scrollTop = from + (top(el) - from) * e;
      if(k < 1) anim = requestAnimationFrame(step);
      else{anim = null;wrapper.scrollTop = top(el);}
    };
    anim = requestAnimationFrame(step);
  }
  function setActive(el, instant, v){
    if(!el) return;
    active = el;
    activeIdx = Math.max(0, cards().indexOf(el));
    carryFullView(el);
    trimMedia();
    if(instant){place(el);return;}
    settle(el, v);
  }

  /* Full view carries over: once an article is in full view, the next one opens in full view too. */
  let fullOn = false, carrying = false;
  const isArticle = el => el && el.matches && el.matches('.article-card,.mcq-card');
  function carryFullView(el){
    carrying = true;
    const showing = fullOn && isArticle(el);
    document.querySelectorAll('.article-card.full-view-mode,.mcq-card.full-view-mode').forEach(c => {
      if(c !== el || !showing){c.classList.remove('full-view-mode');c.classList.remove('no-select-lp');}
    });
    if(showing){el.classList.add('full-view-mode');el.classList.add('no-select-lp');}
    const footer = document.getElementById('footerBar');
    if(footer && !(typeof isDesktop==='function' && isDesktop())) footer.classList.toggle('full-view-hidden', showing);
    setTimeout(() => { carrying = false; }, 0);
  }
  new MutationObserver(muts => {
    if(carrying) return;
    muts.forEach(m => {
      const c = m.target;
      if(!isArticle(c) || c !== active) return;
      fullOn = c.classList.contains('full-view-mode');
    });
  }).observe(wrapper, {attributes: true, attributeFilter: ['class'], subtree: true});
  function go(dir, v){
    const list = cards();
    if(!list.length) return;
    fixActive();
    let i = list.indexOf(active);
    if(i < 0) i = 0;
    const next = list[Math.max(0, Math.min(list.length - 1, i + dir))];
    if(next !== active) setActive(next, false, v);
  }
  /* Memory: every YouTube embed is a full page. Keep only the ones near the reader loaded;
     iPhone Safari kills the tab when too many pile up. Far cards keep their box, src is parked. */
  function trimMedia(){
    const list = cards(), ai = list.indexOf(active);
    if(ai < 0) return;
    list.forEach((c, i) => {
      const far = Math.abs(i - ai) > 2;
      c.querySelectorAll('iframe').forEach(f => {
        const cur = f.getAttribute('src');
        if(far && cur && cur !== 'about:blank'){f.dataset.parkedSrc = cur;f.setAttribute('src', 'about:blank');}
        else if(!far && f.dataset.parkedSrc && (!cur || cur === 'about:blank')){f.setAttribute('src', f.dataset.parkedSrc);delete f.dataset.parkedSrc;}
      });
    });
  }
  let dragging = false;
  function fixActive(){
    const list = cards();
    if(!list.length) return false;
    if(!active || !wrapper.contains(active)){
      active = list[Math.max(0, Math.min(activeIdx, list.length - 1))];
      carryFullView(active);
    }
    activeIdx = Math.max(0, list.indexOf(active));
    trimMedia();
    return true;
  }
  function realign(){
    if(anim || dragging) return;
    // If the active card was removed (e.g. the loading placeholder replaced by real cards), stay at
    // the same position in the list; never fall back to the first card.
    if(!fixActive()) return;
    if(Math.abs(wrapper.scrollTop - top(active)) > 1) wrapper.scrollTop = top(active);
  }

  // Used by the feed code to jump to a card (first article after load).
  window.feedPager = {goTo: (el, instant) => setActive(el, instant !== false), go: go, realign: realign};

  // Layout changes never move the reader: put the wrapper back on the active card.
  new MutationObserver(realign).observe(wrapper, {childList: true});
  new ResizeObserver(realign).observe(wrapper);
  window.addEventListener('resize', realign);
  // Anything else that moves the wrapper (focus scrolling, browser quirks) is undone.
  wrapper.addEventListener('scroll', () => { if(!anim && !dragging) realign(); }, {passive: true});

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

  // touch: the card follows the finger one to one, then finishes from where the finger left it
  let t = null;
  wrapper.addEventListener('touchstart', e => {
    if(e.touches.length !== 1){t = null;return;}
    const p = e.touches[0];
    if(anim){cancelAnimationFrame(anim);anim = null;}
    t = {x: p.clientX, y: p.clientY, mode: null, feed: movesFeed(p.clientX, e.target), base: 0, y0: 0, s: []};
  }, {passive: true});
  wrapper.addEventListener('touchmove', e => {
    if(!t) return;
    const p = e.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
    if(t.mode === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)){
      t.mode = (t.feed && Math.abs(dy) > Math.abs(dx)) ? 'feed' : 'native';
      if(t.mode === 'feed'){t.base = wrapper.scrollTop;t.y0 = p.clientY;dragging = true;}
    }
    if(t.mode !== 'feed') return;
    if(e.cancelable) e.preventDefault();
    const list = cards();
    const min = list.length ? top(list[0]) : 0, max = list.length ? top(list[list.length - 1]) : 0;
    let pos = t.base - (p.clientY - t.y0);
    if(pos < min) pos = min - (min - pos) * 0.3;
    if(pos > max) pos = max + (pos - max) * 0.3;
    wrapper.scrollTop = pos;
    t.s.push([performance.now(), p.clientY]);
    if(t.s.length > 6) t.s.shift();
  }, {passive: false});
  function endTouch(cancel){
    if(!t) return;
    const was = t;
    t = null;
    if(was.mode !== 'feed'){return;}
    dragging = false;
    fixActive();
    let v = 0;
    const s = was.s;
    if(s.length > 1){
      const a = s[0], b = s[s.length - 1];
      v = -(b[1] - a[1]) / Math.max(1, b[0] - a[0]); // px/ms, positive = toward next card
    }
    const list = cards();
    let i = list.indexOf(active);
    if(i < 0) i = 0;
    const h = wrapper.clientHeight || 1;
    // How far this gesture moved the feed. Measured from where the finger took over, so grabbing a
    // card that is still finishing a move continues toward its destination instead of reversing.
    const dg = wrapper.scrollTop - was.base;
    let target = active;
    if(!cancel){
      if(dg > h * 0.2 || (v > 0.35 && dg > 8)) target = list[Math.min(list.length - 1, i + 1)];
      else if(dg < -h * 0.2 || (v < -0.35 && dg < -8)) target = list[Math.max(0, i - 1)];
    }
    setActive(target, false, v);
  }
  wrapper.addEventListener('touchend', () => endTouch(false), {passive: true});
  wrapper.addEventListener('touchcancel', () => endTouch(true), {passive: true});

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
