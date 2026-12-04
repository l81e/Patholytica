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
    queueMeta();
    if(instant){place(el);return;}
    settle(el, v);
  }

  /* Full view carries over: once an article is in full view, the next one opens in full view too. */
  let fullOn = false, carrying = false;
  const isArticle = el => el && el.matches && el.matches('.article-card,.mcq-card');
  function setFV(c, on){
    // No transition to watch: the class is applied with transitions off, then they come back after paint.
    if(c.classList.contains('full-view-mode') === on) return;
    c.classList.add('fv-instant');
    c.classList.toggle('full-view-mode', on);
    if(!on) c.classList.remove('no-select-lp');
    void c.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove('fv-instant')));
  }
  // The card on screen and the two beside it already carry the mode, so a card arrives in full view.
  function syncFullView(){
    carrying = true;
    const list = cards(), ai = list.indexOf(active);
    list.forEach((c, i) => {
      if(!isArticle(c)) return;
      if(c === active) return;
      const near = ai >= 0 && Math.abs(i - ai) <= 1;
      setFV(c, fullOn && near);
    });
    const footer = document.getElementById('footerBar');
    if(footer && !(typeof isDesktop==='function' && isDesktop())) footer.classList.toggle('full-view-hidden', fullOn && isArticle(active));
    setTimeout(() => { carrying = false; }, 0);
  }
  function carryFullView(el){
    carrying = true;
    if(isArticle(el)) setFV(el, fullOn);
    else if(el) document.querySelectorAll('.article-card.full-view-mode,.mcq-card.full-view-mode').forEach(c => setFV(c, false));
    carrying = false;
    syncFullView();
  }
  new MutationObserver(muts => {
    if(carrying) return;
    let touched = false;
    muts.forEach(m => {
      const c = m.target;
      if(!isArticle(c) || c !== active) return;
      fullOn = c.classList.contains('full-view-mode');
      touched = true;
    });
    if(touched) syncFullView();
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
  /* Memory. YouTube embeds are only created on tap (still thumbnail until then) and are torn back
     down to the thumbnail when the reader is more than 2 cards away. Cards near the reader are
     marked so the looping emoji animations on the other cards are paused. */
  function trimMedia(){
    const list = cards(), ai = list.indexOf(active);
    if(ai < 0) return;
    list.forEach((c, i) => {
      const d = Math.abs(i - ai);
      c.classList.toggle('pg-near', d <= 1);
      if(d > 2) c.querySelectorAll('iframe').forEach(f => { if(f._facade) f.replaceWith(f._facade); });
    });
  }
  wrapper.addEventListener('click', e => {
    const fa = e.target.closest && e.target.closest('.yt-facade');
    if(!fa) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    const u = fa.dataset.embed || '';
    f.src = u + (u.indexOf('?') < 0 ? '?' : '&') + 'autoplay=1';
    f.title = fa.dataset.title || 'Video';
    f.allow = 'accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture';
    f.allowFullscreen = true;
    if(fa.dataset.round) f.style.cssText = 'width:100%;aspect-ratio:16/9;border:none;display:block;';
    f._facade = fa;
    fa.replaceWith(f);
  });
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

  /* Thin header: author and counts of the article on screen. */
  const meta = document.createElement('div');
  meta.className = 'feed-meta-bar';
  wrapper.parentNode.appendChild(meta);
  function metaPart(cls, icon, text){
    const sp = document.createElement('span');
    sp.className = cls;
    if(icon){const i = document.createElement('i');i.className = 'fas ' + icon;sp.appendChild(i);}
    sp.appendChild(document.createTextNode(text));
    return sp;
  }
  let metaRaf = 0;
  function updateMeta(){
    metaRaf = 0;
    const c = active;
    if(!c || !isArticle(c) || !wrapper.contains(c)){meta.classList.remove('on');return;}
    const q = sel => { const e = c.querySelector(sel); return e ? e.textContent.trim() : ''; };
    const author = q('.author-name') || 'Anonymous';
    meta.textContent = '';
    meta.appendChild(metaPart('fm-author', '', author));
    meta.appendChild(metaPart('fm-stat', 'fa-eye', q('.stat-item.views span') || '0'));
    meta.appendChild(metaPart('fm-stat', 'fa-heart', q('.stat-item.likes span') || '0'));
    meta.appendChild(metaPart('fm-stat', 'fa-comment', q('.comment-count') || '0'));
    meta.classList.add('on');
  }
  function queueMeta(){ if(!metaRaf) metaRaf = requestAnimationFrame(updateMeta); }
  // counts change when views, likes or comments update; the active card changes on every move
  new MutationObserver(queueMeta).observe(wrapper, {childList: true, characterData: true, subtree: true});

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

  // touch: the card follows the finger one to one, then finishes from where the finger left it.
  // The zone is decided from where the finger is, not where it started: a drag that begins in the
  // article and slides into the right third becomes a feed swipe at that moment (once), and a touch
  // that lands in the right third while an article is still coasting stops the article and pages the feed.
  let t = null;
  let frozen = [];
  function freezeScrollers(el){
    // Setting overflow hidden stops a native scroll (including coasting) on the spot.
    unfreezeScrollers();
    // The finger may be on an overlay (action buttons) while the article underneath is coasting,
    // so stop every inner scroller of the card on screen, not only the ones above the touch target.
    if(active) active.querySelectorAll('.article-scroll-region,.mcq-scroll-area').forEach(r => {
      frozen.push([r, r.style.overflowY, r.scrollTop]);
      r.style.overflowY = 'hidden';
    });
    while(el && el !== wrapper){
      if(el.nodeType === 1){
        const oy = getComputedStyle(el).overflowY;
        if((oy === 'auto' || oy === 'scroll') && !frozen.some(f => f[0] === el)){
          frozen.push([el, el.style.overflowY, el.scrollTop]);
          el.style.overflowY = 'hidden';
        }
      }
      el = el.parentNode;
    }
    // Belt and braces for iOS momentum: hold every frozen scroller at the exact position it had.
    if(!pinRaf && frozen.length) pinRaf = requestAnimationFrame(pinLoop);
  }
  let pinRaf = 0;
  function pinLoop(){
    frozen.forEach(f => { if(f[2] !== undefined && f[0].scrollTop !== f[2]) f[0].scrollTop = f[2]; });
    pinRaf = frozen.length ? requestAnimationFrame(pinLoop) : 0;
  }
  function unfreezeScrollers(){
    frozen.forEach(f => { f[0].style.overflowY = f[1]; });
    frozen = [];
  }
  function startFeedDrag(p){
    t.mode = 'feed';
    t.base = wrapper.scrollTop;
    t.y0 = p.clientY;
    t.s = [];
    dragging = true;
  }
  const onTouchStart = e => {
    unfreezeScrollers();
    if(e.touches.length !== 1){t = null;return;}
    const p = e.touches[0];
    if(anim){cancelAnimationFrame(anim);anim = null;}
    t = {x: p.clientX, y: p.clientY, mode: null, feed: movesFeed(p.clientX, e.target), base: 0, y0: 0, s: [], target: e.target};
    if(inRightThird(p.clientX)) freezeScrollers(e.target);
  };
  const onTouchMove = e => {
    if(!t) return;
    const p = e.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
    if(t.mode === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)){
      t.vertical = Math.abs(dy) > Math.abs(dx);
      if(t.feed && t.vertical) startFeedDrag(p);
      else t.mode = 'native';
    }
    // Started in the article, now in the right third, moving vertically: hand over to the feed.
    if(t.mode === 'native' && !t.handedOver && t.vertical &&
       (p.clientX - wrapper.getBoundingClientRect().left) > wrapper.clientWidth * 2 / 3 + 12){
      t.handedOver = true;
      freezeScrollers(t.target);
      startFeedDrag(p);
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
  };
  function endTouch(cancel){
    unfreezeScrollers();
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
  const edge = document.createElement('div');
  edge.className = 'feed-edge-capture';
  wrapper.parentNode.appendChild(edge);
  [wrapper, edge].forEach(el => {
    el.addEventListener('touchstart', onTouchStart, {passive: true});
    el.addEventListener('touchmove', onTouchMove, {passive: false});
    el.addEventListener('touchend', () => endTouch(false), {passive: true});
    el.addEventListener('touchcancel', () => endTouch(true), {passive: true});
  });
  /* iOS keeps coasting an article after the finger lifts, and a new touch over it is handed to
     that scroller. While any article is moving, a transparent layer sits over the right third so a
     touch there never reaches the article; the article is stopped and the feed follows the finger. */
  let edgeOn = false, edgeT = 0;
  function showEdge(){
    if(edgeOn) return;
    const r = wrapper.getBoundingClientRect();
    edge.style.left = (r.left + r.width * 2 / 3) + 'px';
    edge.style.top = r.top + 'px';
    edge.style.width = (r.width / 3) + 'px';
    edge.style.height = r.height + 'px';
    edge.style.display = 'block';
    edgeOn = true;
  }
  function hideEdge(){
    if(t){edgeT = setTimeout(hideEdge, 250);return;}
    edge.style.display = 'none';
    edgeOn = false;
  }
  if('ontouchstart' in window){
    wrapper.addEventListener('scroll', e => {
      if(e.target === wrapper) return;
      showEdge();
      clearTimeout(edgeT);
      edgeT = setTimeout(hideEdge, 250);
    }, true);
  }
  // A tap that lands on the layer goes to whatever is underneath.
  edge.addEventListener('click', e => {
    edge.style.pointerEvents = 'none';
    const el = document.elementFromPoint(e.clientX, e.clientY);
    edge.style.pointerEvents = '';
    if(el && el !== edge && el.click) el.click();
  });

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
