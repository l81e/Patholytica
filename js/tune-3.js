window._isLoggedIn = false;

const COMMUNITY_NOTIFS = [
  {
    id:'__discord__', cls:'discord', icon:'fa-brands fa-discord',
    msg:'🎉 Join our early community on Discord — be among the first members!',
    time:'Patholytica Community',
    target:'https://discord.gg/cx6cWF4KTf'
  },
  {
    id:'__insta__', cls:'insta', icon:'fa-brands fa-instagram',
    msg:'📸 Follow us on Instagram @patholytica for updates and highlights.',
    time:'Patholytica Community',
    target:'https://www.instagram.com/patholytica'
  }
];

function communityNotifsHTML(){
  return COMMUNITY_NOTIFS.map(n=>`
    <div class="notif-item" data-target="${n.target}" onclick="window.open('${n.target}','_blank')">
      <div class="notif-icon ${n.cls}"><i class="fas ${n.icon}"></i></div>
      <div class="notif-text">
        <div class="notif-msg">${n.msg}</div>
        <div class="notif-time">${n.time}</div>
      </div>
      <i class="fas fa-external-link-alt" style="font-size:9px;color:var(--text-secondary);flex-shrink:0;margin-top:2px;"></i>
    </div>`).join('');
}

window.handleHeaderBell = function(btn){
  const panel = document.getElementById('notifPanel');
  const isOpen = panel.classList.contains('open');
  window.closeSettings();
  document.getElementById('savedPanel').classList.remove('open');
  if(isOpen){ panel.classList.remove('open'); return; }
  if(!window._isLoggedIn){
    document.getElementById('notifList').innerHTML = communityNotifsHTML() + `
      <div class="notif-empty">
        <i class="fas fa-bell"></i>
        <p>Log in to see your notifications</p>
        <a href="login.html">Log in</a>
      </div>`;
    positionPanel(panel, btn);
    return;
  }
  positionPanel(panel, btn);
  if(window._supabaseNotifLoader) window._supabaseNotifLoader();
};

function positionPanel(panel, anchor){
  const r = anchor.getBoundingClientRect();
  panel.style.top = (r.bottom + 8) + 'px';
  let left = r.right - 310;
  if(left < 8) left = 8;
  panel.style.left = left + 'px';
  panel.style.right = 'auto';
  panel.classList.add('open');
  setTimeout(()=>document.addEventListener('click', function oc(e){
    if(!panel.contains(e.target) && !anchor.contains(e.target)){
      panel.classList.remove('open');
    }
    document.removeEventListener('click', oc);
  }, 10));
}
