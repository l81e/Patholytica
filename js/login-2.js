/* ── TOAST ── */
function showToast(msg, type, ms) {
  ms = ms || 2800;
  var el = document.getElementById('toast');
  el.textContent = msg;
  el.className = type || '';
  el.style.display = 'block';
  clearTimeout(el._t);
  el._t = setTimeout(function() { el.style.display = 'none'; }, ms);
}

/* ── PW TOGGLE ── */
document.getElementById('pw-toggle').addEventListener('click', function() {
  var inp = document.getElementById('inp-pw');
  var icon = document.getElementById('pw-icon');
  if (inp.type === 'password') { inp.type = 'text'; icon.className = 'fas fa-eye-slash'; }
  else { inp.type = 'password'; icon.className = 'fas fa-eye'; }
});

/* ── BACKGROUND IMAGES ── */
var BG_IMAGES = [
  'https://images.unsplash.com/photo-1475274047050-1d0c0975c63e?w=1400&q=80',
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1400&q=80',
  'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=1400&q=80',
  'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?w=1400&q=80',
  'https://images.unsplash.com/photo-1464802686167-b939a6910659?w=1400&q=80',
  'https://images.unsplash.com/photo-1543722530-d2c3201371e7?w=1400&q=80',
  'https://images.unsplash.com/photo-1502481851512-e9e2529bfbf9?w=1400&q=80',
  'https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?w=1400&q=80'
];
var bgIdx = Math.floor(Math.random() * BG_IMAGES.length);
var bgEl = document.getElementById('bg-layer');

function loadBG(src) {
  var img = new Image();
  img.onload = function() { bgEl.style.backgroundImage = "url('" + src + "')"; };
  img.src = src;
}
loadBG(BG_IMAGES[bgIdx]);
setInterval(function() { bgIdx = (bgIdx + 1) % BG_IMAGES.length; loadBG(BG_IMAGES[bgIdx]); }, 7000);

/* ── PARALLAX ── */
document.addEventListener('mousemove', function(e) {
  var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
  var dx = (e.clientX - cx) / cx, dy = (e.clientY - cy) / cy;
  bgEl.style.transform = 'translate(' + (dx * -14) + 'px,' + (dy * -10) + 'px) scale(1.06)';
});
if (window.DeviceOrientationEvent) {
  window.addEventListener('deviceorientation', function(e) {
    var x = Math.max(-12, Math.min(12, e.gamma || 0));
    var y = Math.max(-12, Math.min(12, (e.beta || 0) - 45));
    bgEl.style.transform = 'translate(' + (x * .5) + 'px,' + (y * .5) + 'px) scale(1.06)';
  }, { passive: true });
}

/* ── KEYBOARD PUSH ── */
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', function() {
    var offset = window.innerHeight - window.visualViewport.height;
    document.getElementById('scene').style.transform = offset > 60
      ? 'translateY(-' + Math.min(offset * 0.45, 110) + 'px)' : '';
  });
}

/* ── FLOATING CARDS ── */
var FC_TEMPLATES = [
  function() {
    return '<div class="fc-title"><i class="fas fa-sticky-note"></i>Note</div>' +
      '<div class="fc-line" style="width:80%"></div>' +
      '<div class="fc-line s"></div><div class="fc-line xs"></div>';
  },
  function() {
    return '<div class="fc-title"><i class="fas fa-check-square"></i>To-Do</div>' +
      '<div class="fc-check"><div class="fc-cb done"></div><div class="fc-ct done"></div></div>' +
      '<div class="fc-check"><div class="fc-cb done"></div><div class="fc-ct done" style="width:70%"></div></div>' +
      '<div class="fc-check"><div class="fc-cb"></div><div class="fc-ct"></div></div>';
  },
  function() {
    var now = new Date();
    var h = String(now.getHours()).padStart(2,'0'), m = String(now.getMinutes()).padStart(2,'0'), s = String(now.getSeconds()).padStart(2,'0');
    return '<div class="fc-time">' + h + ':' + m + ':' + s + '</div>' +
      '<div class="fc-date">' + now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}) + '</div>';
  },
  function() {
    var q = ['The obstacle is the way.','Stay curious, stay humble.','Small steps every day.','Clarity is power.'];
    return '<div class="fc-title"><i class="fas fa-quote-right"></i>Quote</div>' +
      '<div class="fc-qt">' + q[Math.floor(Math.random() * q.length)] + '</div>';
  },
  function() {
    var html = '<div class="fc-title"><i class="fas fa-seedling"></i>Habits</div>';
    ['Read','Exercise','Journal'].forEach(function(r) {
      html += '<div class="fc-habit"><div class="fc-hname">' + r + '</div><div class="fc-hdots">';
      for (var i = 0; i < 7; i++) html += '<div class="fc-hdot' + (Math.random() > .4 ? ' on' : '') + '"></div>';
      html += '</div></div>';
    });
    return html;
  }
];

function spawnCard() {
  var container = document.getElementById('float-cards');
  var tmpl = FC_TEMPLATES[Math.floor(Math.random() * FC_TEMPLATES.length)];
  var w = 150 + Math.floor(Math.random() * 40), h = 110 + Math.floor(Math.random() * 50);
  var el = document.createElement('div');
  el.className = 'fc';
  var side = Math.random(), x, y;
  if (side < .25) { x = -20 - Math.random() * 100; y = Math.random() * (window.innerHeight - h); }
  else if (side < .5) { x = window.innerWidth + 20; y = Math.random() * (window.innerHeight - h); }
  else if (side < .75) { x = Math.random() * (window.innerWidth - w); y = -20 - Math.random() * 60; }
  else { x = Math.random() * (window.innerWidth - w); y = window.innerHeight + 20; }
  /* avoid center */
  var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
  var dx = x + w/2 - cx, dy = y + h/2 - cy, dist = Math.sqrt(dx*dx + dy*dy);
  if (dist < 260) { x += (dx/dist)*(260-dist+40); y += (dy/dist)*(260-dist+40); }
  var rot = (Math.random()-.5)*8, dur = 14 + Math.random()*12, maxOp = .1 + Math.random()*.13;
  el.style.cssText = 'left:'+x+'px;top:'+y+'px;width:'+w+'px;--rot:'+rot+'deg;--max-op:'+maxOp+';animation-duration:'+dur+'s;animation-delay:'+(Math.random()*-dur)+'s';
  el.innerHTML = tmpl();
  container.appendChild(el);
  setTimeout(function() { el.remove(); }, (dur + 2) * 1000);
}
for (var i = 0; i < 7; i++) spawnCard();
setInterval(spawnCard, 3200);
