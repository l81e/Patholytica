/* Patholytica unified desktop menu. Shown at 820px and wider; phones keep each page's own bottom bar. */
(function () {
  if (window.__pxNav) return;
  window.__pxNav = true;
  var ICON = {
    home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    feed: '<path d="M4 4h16v4H4zM4 10h16v4H4zM4 16h10v4H4z"/>',
    explore: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.5 5.5l3.8 1-3.6 13.5-3.8-1z"/>',
    space: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
    map: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    create: '<path d="M12 5v14M5 12h14"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    toggle: '<path d="M9 6l6 6-6 6"/>'
  };
  var ITEMS = [
    ['home', 'Home', 'home.html'],
    ['feed', 'Feed', 'index.html'],
    ['explore', 'Explore', 'explore.html'],
    ['library', 'Library', 'library.html'],
    ['space', 'Space', 'space.html'],
    ['map', 'Map', 'worldmap.html'],
    ['create', 'Create', 'create.html'],
    ['profile', 'Profile', 'profile.html']
  ];
  var page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/i, '').toLowerCase() || 'index';
  var ACTIVE = {
    index: 'feed', dailyfeed: 'feed', home: 'home', tune: 'home', explore: 'explore',
    library: 'library', librarycreate: 'library', playlist: 'library', space: 'space',
    worldmap: 'map', create: 'create', studio: 'create', profile: 'profile',
    'my-article': 'profile', 'my-articles': 'profile', article: 'feed'
  };
  var current = ACTIVE[page] || '';

  function build() {
    if (document.getElementById('px-nav') || !document.body) return;
    var nav = document.createElement('nav');
    nav.id = 'px-nav';
    nav.setAttribute('aria-label', 'Main menu');
    var html = '<button type="button" class="px-toggle" id="pxToggle" aria-label="Expand menu" title="Expand menu"><svg viewBox="0 0 24 24">' + ICON.toggle + '</svg></button>';
    ITEMS.forEach(function (it) {
      html += '<a class="px-item' + (it[0] === current ? ' active' : '') + '" href="' + it[2] + '"' + (it[0] === current ? ' aria-current="page"' : '') + ' title="' + it[1] + '"><svg viewBox="0 0 24 24">' + ICON[it[0]] + '</svg><span>' + it[1] + '</span></a>';
    });
    nav.innerHTML = html;
    document.body.appendChild(nav);
    document.body.classList.add('px-has-nav');
    document.body.setAttribute('data-px', page);
    var open = false;
    try { open = localStorage.getItem('pxNavOpen') === '1'; } catch (e) {}
    function apply() {
      nav.classList.toggle('open', open);
      var t = document.getElementById('pxToggle');
      t.setAttribute('aria-label', open ? 'Collapse menu' : 'Expand menu');
      t.title = open ? 'Collapse menu' : 'Expand menu';
    }
    apply();
    document.getElementById('pxToggle').addEventListener('click', function () {
      open = !open;
      try { localStorage.setItem('pxNavOpen', open ? '1' : '0'); } catch (e) {}
      apply();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
