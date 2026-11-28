/* Patholytica shell v2: desktop sidebar (>=820px) and phone dock. Loaded by every page. */
(function () {
  if (window.__pxNav) return;
  window.__pxNav = true;
  var S = 'viewBox="0 0 24 24"';
  var ICON = {
    home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    feed: '<path d="M4 4h16v4H4zM4 10h16v4H4zM4 16h10v4H4z"/>',
    explore: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.5 5.5l3.8 1-3.6 13.5-3.8-1z"/>',
    space: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
    map: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    create: '<path d="M12 5v14M5 12h14"/>',
    batch: '<path d="M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4"/>',
    source: '<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h6"/>',
    tune: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    articles: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>'
  };
  var GROUPS = [
    ['Read', [['home', 'Home', 'home.html'], ['feed', 'Feed', 'index.html'], ['explore', 'Explore', 'explore.html'], ['library', 'Libraries', 'library.html']]],
    ['Make', [['create', 'Write', 'create.html'], ['batch', 'Batches', 'Create.html'], ['source', 'Sourced', 'Studio.html']]],
    ['Places', [['space', 'Space', 'space.html'], ['map', 'Map', 'worldmap.html'], ['tune', 'Tune feed', 'tune.html']]],
    ['You', [['profile', 'Profile', 'profile.html'], ['articles', 'My articles', 'my-articles.html']]]
  ];
  var DOCK = [['home', 'Home', 'home.html'], ['feed', 'Feed', 'index.html'], ['create', 'Write', 'create.html'], ['explore', 'Explore', 'explore.html'], ['profile', 'You', 'profile.html']];
  var path = location.pathname.split('/').pop() || 'index.html';
  var page = path.replace(/\.html$/i, '') || 'index';
  var key = page.toLowerCase();
  var ALIAS = { test3: 'index', test4: 'tune' };
  var rawKey = key;
  if (ALIAS[key]) key = ALIAS[key];
  var HREF_ACTIVE = {
    index: 'index.html', dailyfeed: 'index.html', article: 'index.html', playlist: 'library.html', librarycreate: 'library.html',
    'my-article': 'my-articles.html'
  };
  var activeHref = HREF_ACTIVE[key] || path.toLowerCase();
  function isActive(h) {
    if (h === 'create.html' || h === 'Create.html') return path === h;
    return h.toLowerCase() === activeHref;
  }
  function icon(n) { return '<svg ' + S + '>' + ICON[n] + '</svg>'; }
  var NO_DOCK = { index: 1, dailyfeed: 1, article: 1, create: 1, studio: 1, space: 1, worldmap: 1, 'my-article': 1, library: 1, playlist: 1, librarycreate: 1, login: 1, tune: 1 };

  function build() {
    if (document.getElementById('px-nav') || !document.body) return;
    document.body.setAttribute('data-px', key);
    if (rawKey === 'login' || (/^test/.test(rawKey) && !ALIAS[rawKey])) return;
    document.body.classList.add('px-has-nav');
    var d = new Date();
    var date = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    var h = '<a class="px-brand" href="home.html" aria-label="Patholytica home"><img src="IMG_3220.png" alt="Patholytica"></a>';
    h += '<div class="px-date">' + date + '</div>';
    h += '<a class="px-new" href="create.html">' + icon('create') + '<span>New article</span></a>';
    GROUPS.forEach(function (g) {
      h += '<div class="px-group"><div class="px-label">' + g[0] + '</div>';
      g[1].forEach(function (it) {
        var on = isActive(it[2]);
        h += '<a class="px-item' + (on ? ' active' : '') + '" href="' + it[2] + '"' + (on ? ' aria-current="page"' : '') + ' title="' + it[1] + '">' + icon(it[0]) + '<span>' + it[1] + '</span></a>';
      });
      h += '</div>';
    });
    var nav = document.createElement('nav');
    nav.id = 'px-nav';
    nav.setAttribute('aria-label', 'Main menu');
    nav.innerHTML = h;
    document.body.appendChild(nav);

    if (!NO_DOCK[key]) {
      var dock = document.createElement('nav');
      dock.id = 'px-dock';
      dock.setAttribute('aria-label', 'Tabs');
      var dh = '';
      DOCK.forEach(function (it) {
        var on = isActive(it[2]);
        dh += '<a class="pd-item' + (it[0] === 'create' ? ' pd-plus' : '') + (on ? ' active' : '') + '" href="' + it[2] + '">' + icon(it[0]) + '<span>' + it[1] + '</span></a>';
      });
      dock.innerHTML = dh;
      document.body.appendChild(dock);
      document.body.classList.add('px-has-dock');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
