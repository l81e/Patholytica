'use strict';
var uid=function(){return Math.random().toString(36).slice(2,11);};
var clamp=function(v,lo,hi){return Math.max(lo,Math.min(hi,v));};
var snap=function(v){return G.snapOn?Math.round(v/20)*20:v;};
var CMAP={yellow:'#3a8ef1',green:'#3dba72',blue:'#f1d19e',purple:'#a56fd4',red:'#ef4444'};
var NCOLORS=['yellow','green','blue','purple','red'];
var NFONTS=['DM Sans','DM Serif Display','DM Mono'];
var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
var DAYS=['Su','Mo','Tu','We','Th','Fr','Sa'];

var WMETA={
  note:    {icon:'fas fa-sticky-note',   label:'Note',      w:240,h:220},
  clock:   {icon:'fas fa-clock',         label:'Clock',     w:200,h:130},
  image:   {icon:'fas fa-image',         label:'Image',     w:240,h:200},
  youtube: {icon:'fab fa-youtube',       label:'YouTube',   w:320,h:200},
  pdf:     {icon:'fas fa-file-pdf',      label:'PDF',       w:320,h:420},
  audio:   {icon:'fas fa-headphones',    label:'Audio',     w:260,h:160},
  pomodoro:{icon:'fas fa-stopwatch',     label:'Pomodoro',  w:190,h:230},
  calendar:{icon:'fas fa-calendar-alt', label:'Calendar',  w:240,h:240},
  ambient: {icon:'fas fa-cloud-rain',    label:'Ambient',   w:200,h:200}
};

var WMAXSIZE={
  note:    {w:520,h:600},
  quote:   {w:500,h:320},clock:{w:400,h:220},
  pomodoro:{w:320,h:360},calendar:{w:360,h:360},ambient:{w:320,h:300},
  image:   {w:900,h:900},youtube:{w:900,h:600},
  pdf:     {w:800,h:1000},audio:{w:400,h:240}
};

var BG_PRESETS=[
  'linear-gradient(135deg,#0a0a0a,#111)',
  'linear-gradient(135deg,#0a1628,#0d2a4a,#072040)',
  'linear-gradient(135deg,#0a1a0f,#0f2a18,#081508)',
  'linear-gradient(135deg,#1a0a1e,#2a0d3a,#1a0828)',
  'linear-gradient(135deg,#1a0800,#2d1100,#1a0600)',
  'linear-gradient(135deg,#0d1117,#161b22)',
  'linear-gradient(135deg,#131619,#1c2028)',
  'linear-gradient(160deg,#050505,#0c0c0c)'
];

function toast(msg,ms){
  ms=ms||2200;
  var el=document.getElementById('toast');
  el.textContent=msg;el.style.display='block';
  clearTimeout(el._t);el._t=setTimeout(function(){el.style.display='none';},ms);
}
function toolbarHide(){document.getElementById('toolbar').classList.add('hidden');}
function toolbarShow(){document.getElementById('toolbar').classList.remove('hidden');}

/* ── CROP ── */
var Crop={
  _resolve:null,_src:null,
  _sx:0,_sy:0,_sw:0,_sh:0,
  _dragging:false,_ox:0,_oy:0,
  _iw:0,_ih:0,
  _attached:false,

  open:function(src,cb){
    var self=this;
    self._src=src;self._resolve=cb;
    self._sx=0;self._sy=0;self._sw=0;self._sh=0;
    if(!self._attached){self._attach();self._attached=true;}
    var ov=document.getElementById('crop-ov');
    var img=document.getElementById('crop-img');
    var sel=document.getElementById('crop-sel');
    sel.style.cssText='display:none';
    img.onload=function(){self._iw=img.naturalWidth;self._ih=img.naturalHeight;ov.classList.add('on');};
    img.src=src;
  },

  _rect:function(){return document.getElementById('crop-img').getBoundingClientRect();},

  _updateSel:function(){
    var sel=document.getElementById('crop-sel');
    var r=this._rect();
    var scaleX=r.width/this._iw,scaleY=r.height/this._ih;
    sel.style.display='block';
    sel.style.left=(this._sx*scaleX)+'px';
    sel.style.top=(this._sy*scaleY)+'px';
    sel.style.width=(this._sw*scaleX)+'px';
    sel.style.height=(this._sh*scaleY)+'px';
  },

  apply:function(){
    var self=this;
    var sw=self._sw||self._iw,sh=self._sh||self._ih,sx=self._sx,sy=self._sy;
    var canvas=document.createElement('canvas');
    canvas.width=sw;canvas.height=sh;
    var ctx=canvas.getContext('2d');
    var img2=new Image();
    img2.onload=function(){
      ctx.drawImage(img2,sx,sy,sw,sh,0,0,sw,sh);
      var out=canvas.toDataURL('image/jpeg',0.92);
      document.getElementById('crop-ov').classList.remove('on');
      if(self._resolve)self._resolve(out);
    };
    img2.src=self._src;
  },

  cancel:function(){document.getElementById('crop-ov').classList.remove('on');},

  _attach:function(){
    var self=this;
    var wrap=document.getElementById('crop-wrap');
    function evPos(e){
      var t=e.touches?e.touches[0]:e;
      var r=document.getElementById('crop-img').getBoundingClientRect();
      var scaleX=self._iw/r.width,scaleY=self._ih/r.height;
      return{x:clamp((t.clientX-r.left)*scaleX,0,self._iw),y:clamp((t.clientY-r.top)*scaleY,0,self._ih)};
    }
    function start(e){
      if(!e.target.closest('#crop-img')&&!e.target.closest('#crop-sel'))return;
      var p=evPos(e);self._ox=p.x;self._oy=p.y;self._dragging=true;
      self._sx=p.x;self._sy=p.y;self._sw=0;self._sh=0;
      document.getElementById('crop-sel').style.display='block';
    }
    function move(e){
      if(!self._dragging)return;e.preventDefault();
      var p=evPos(e);
      var x1=Math.min(self._ox,p.x),y1=Math.min(self._oy,p.y);
      var x2=Math.max(self._ox,p.x),y2=Math.max(self._oy,p.y);
      self._sx=x1;self._sy=y1;self._sw=x2-x1;self._sh=y2-y1;
      self._updateSel();
    }
    function end(){self._dragging=false;}
    wrap.addEventListener('mousedown',start);
    document.addEventListener('mousemove',move);
    document.addEventListener('mouseup',end);
    wrap.addEventListener('touchstart',start,{passive:true});
    document.addEventListener('touchmove',move,{passive:false});
    document.addEventListener('touchend',end);
  }
};
document.getElementById('crop-ok').addEventListener('click',function(){Crop.apply();});
document.getElementById('crop-cancel').addEventListener('click',function(){Crop.cancel();});

/* ── STATE ── */
var G={
  spaces:[],cur:0,editMode:false,snapOn:false,drawMode:false,
  connectMode:false,connectSrc:null,zCtr:10,selId:null,selTimer:null,

  get space(){return this.spaces[this.cur];},

  defSpace:function(name){
    return{id:uid(),name:name,widgets:[],
      bg:{type:'gradient',value:'linear-gradient(135deg,#0a0a0a,#111)',blur:0,brightness:100,dim:0,parallax:false},
      drawData:null,connections:[]};
  },

  init:function(){
    try{var d=JSON.parse(localStorage.getItem('msp8')||'null');
      if(d){this.spaces=d.spaces;this.cur=d.cur||0;this.zCtr=d.zCtr||10;}}catch(e){}
    if(!this.spaces||!this.spaces.length)this.spaces=[this.defSpace('Main')];
    if(this.cur>=this.spaces.length)this.cur=0;
  },

  save:function(){
    try{localStorage.setItem('msp8',JSON.stringify({spaces:this.spaces,cur:this.cur,zCtr:this.zCtr}));}catch(e){}
  },

  toggleEdit:function(){
    this.editMode=!this.editMode;
    document.getElementById('cv').classList.toggle('edit-mode',this.editMode);
    document.getElementById('edit-btn').classList.toggle('on',this.editMode);
    document.getElementById('edit-badge').classList.toggle('on',this.editMode);
    document.querySelectorAll('.widget').forEach(function(el){el.classList.toggle('locked',!G.editMode);});
    if(!this.editMode&&this.drawMode)Draw.toggle();
  },

  toggleSnap:function(){
    this.snapOn=!this.snapOn;
    document.getElementById('snap-btn').classList.toggle('on',this.snapOn);
    document.getElementById('snap-grid').classList.toggle('on',this.snapOn);
  },

  selectW:function(el,w){
    clearTimeout(this.selTimer);
    document.querySelectorAll('.widget.sel').forEach(function(e){e.classList.remove('sel');});
    el.classList.add('sel');this.selId=w.id;
    if(!(w.type==='youtube'&&w.ytEmbedUrl)&&!w.pinned){w.z=++this.zCtr;el.style.zIndex=w.z;}
    this.selTimer=setTimeout(function(){var e=document.querySelector('.widget.sel');if(e)e.classList.remove('sel');G.selId=null;},5000);
  },

  resetSel:function(){
    clearTimeout(this.selTimer);
    this.selTimer=setTimeout(function(){var e=document.querySelector('.widget.sel');if(e)e.classList.remove('sel');G.selId=null;},5000);
  }
};

/* ── VIEWPORT ── */
var VP=(function(){
  var tx=0,ty=0,sc=1;
  var MIN=0.2,MAX=3.5;
  function cv(){return document.getElementById('cv');}
  function apply(anim){
    var e=cv();
    e.style.transition=anim?'transform .25s ease':'none';
    e.style.transform='translate('+tx+'px,'+ty+'px) scale('+sc+')';
  }
  function constrain(){
    var W=window.innerWidth,H=window.innerHeight;
    tx=clamp(tx,-(4000*sc)+(W*.15),W*.85);
    ty=clamp(ty,-(4000*sc)+(H*.15),H*.85);
  }
  function zoomAt(cx,cy,delta){
    var ns=clamp(sc*delta,MIN,MAX),r=ns/sc;
    tx=cx-r*(cx-tx);ty=cy-r*(cy-ty);sc=ns;constrain();apply(false);
  }
  function reset(){sc=1;tx=window.innerWidth/2-2000;ty=80;constrain();apply(true);}

  document.getElementById('cvp').addEventListener('wheel',function(e){
    e.preventDefault();
    var d=e.ctrlKey?(1-e.deltaY*.01):(e.deltaY<0?1.08:1/1.08);
    zoomAt(e.clientX,e.clientY,d);
  },{passive:false});

  var mp=false,mpx,mpy;
  document.getElementById('cvp').addEventListener('mousedown',function(e){
    if(G.drawMode)return;
    if(e.button===1||(e.button===0&&!e.target.closest('.widget'))){mp=true;mpx=e.clientX-tx;mpy=e.clientY-ty;e.preventDefault();}
  });
  document.addEventListener('mousemove',function(e){if(!mp)return;tx=e.clientX-mpx;ty=e.clientY-mpy;constrain();apply(false);});
  document.addEventListener('mouseup',function(){mp=false;});

  var pts={},pinchDist=null,pinchMid=null,panStart=null,panTx,panTy;
  document.getElementById('cvp').addEventListener('touchstart',function(e){
    if(G.drawMode)return;
    for(var i=0;i<e.touches.length;i++){var t=e.touches[i];pts[t.identifier]={x:t.clientX,y:t.clientY};}
    if(e.touches.length===1){
      var t=e.touches[0];var tgt=document.elementFromPoint(t.clientX,t.clientY);
      if(!tgt||!tgt.closest('.widget')||!G.editMode){panStart={x:t.clientX,y:t.clientY};panTx=tx;panTy=ty;}else panStart=null;
    }else panStart=null;
    if(e.touches.length===2){var a=e.touches[0],b=e.touches[1];pinchDist=Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY);pinchMid={x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2};}
  },{passive:true});
  document.getElementById('cvp').addEventListener('touchmove',function(e){
    if(G.drawMode)return;e.preventDefault();
    for(var i=0;i<e.touches.length;i++){var t=e.touches[i];pts[t.identifier]={x:t.clientX,y:t.clientY};}
    if(e.touches.length===1&&panStart){var t=e.touches[0];tx=panTx+(t.clientX-panStart.x);ty=panTy+(t.clientY-panStart.y);constrain();apply(false);}
    if(e.touches.length===2){
      var a=e.touches[0],b=e.touches[1];
      var dist=Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY);
      var mid={x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2};
      if(pinchDist){zoomAt(mid.x,mid.y,dist/pinchDist);tx+=mid.x-pinchMid.x;ty+=mid.y-pinchMid.y;constrain();apply(false);}
      pinchDist=dist;pinchMid=mid;
    }
  },{passive:false});
  document.getElementById('cvp').addEventListener('touchend',function(e){
    if(G.drawMode)return;
    for(var i=0;i<e.changedTouches.length;i++)delete pts[e.changedTouches[i].identifier];
    if(e.touches.length<2){pinchDist=null;pinchMid=null;}
    if(e.touches.length===0)panStart=null;
  },{passive:true});

  return{reset:reset,zoomAt:zoomAt,
    toCanvas:function(vx,vy){return{x:(vx-tx)/sc,y:(vy-ty)/sc};},
    get scale(){return sc;},get tx(){return tx;},get ty(){return ty;}};
})();

/* ── BACKGROUND ── */
var BG=(function(){
  var parOn=false;
  function apply(){
    var bg=G.space.bg;
    var l=document.getElementById('bg-layer'),o=document.getElementById('bg-ov');
    if(bg.type==='gradient'){l.style.background=bg.value;l.style.backgroundSize='';}
    else{l.style.background="url('"+bg.value+"') center/cover no-repeat";}
    l.style.filter='blur('+(bg.blur||0)+'px) brightness('+(bg.brightness||100)+'%)';
    o.style.background='rgba(0,0,0,'+((bg.dim||0)/100)+')';
    document.getElementById('bg-blur').value=bg.blur||0;
    document.getElementById('bg-bright').value=bg.brightness||100;
    document.getElementById('bg-dim').value=bg.dim||0;
    document.getElementById('bg-par').checked=bg.parallax||false;
    if(bg.parallax)startPar();else stopPar();
  }
  function renderPresets(){
    var g=document.getElementById('preset-grid');g.innerHTML='';
    BG_PRESETS.forEach(function(v){
      var sw=document.createElement('div');
      sw.className='psw'+(G.space.bg.value===v?' on':'');
      sw.style.background=v;
      sw.addEventListener('click',function(){
        document.querySelectorAll('.psw').forEach(function(s){s.classList.remove('on');});
        sw.classList.add('on');G.space.bg.type='gradient';G.space.bg.value=v;apply();G.save();
      });
      g.appendChild(sw);
    });
  }
  function startPar(){
    if(parOn)return;parOn=true;
    if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function'){
      DeviceOrientationEvent.requestPermission().then(function(r){if(r==='granted')window.addEventListener('deviceorientation',gyro,{passive:true});});
    }else if('ontouchstart' in window){window.addEventListener('deviceorientation',gyro,{passive:true});}
    else window.addEventListener('mousemove',mouse);
  }
  function stopPar(){parOn=false;window.removeEventListener('deviceorientation',gyro);window.removeEventListener('mousemove',mouse);document.getElementById('bg-layer').style.transform='';}
  function gyro(e){var x=clamp(e.gamma||0,-15,15),y=clamp((e.beta||0)-45,-15,15);document.getElementById('bg-layer').style.transform='translate('+x*.5+'px,'+y*.5+'px) scale(1.05)';}
  function mouse(e){var cx=window.innerWidth/2,cy=window.innerHeight/2,dx=(e.clientX-cx)/cx,dy=(e.clientY-cy)/cy;document.getElementById('bg-layer').style.transform='translate('+dx*-15+'px,'+dy*-15+'px) scale(1.05)';}

  document.getElementById('bg-blur').addEventListener('input',function(e){G.space.bg.blur=parseInt(e.target.value);apply();G.save();});
  document.getElementById('bg-bright').addEventListener('input',function(e){G.space.bg.brightness=parseInt(e.target.value);apply();G.save();});
  document.getElementById('bg-dim').addEventListener('input',function(e){G.space.bg.dim=parseInt(e.target.value);apply();G.save();});
  document.getElementById('bg-par').addEventListener('change',function(e){G.space.bg.parallax=e.target.checked;G.save();if(e.target.checked)startPar();else stopPar();});
  document.getElementById('bg-file').addEventListener('change',function(e){
    var f=e.target.files[0];if(!f)return;
    var r=new FileReader();
    r.onload=function(ev){
      Crop.open(ev.target.result,function(cropped){G.space.bg.type='image';G.space.bg.value=cropped;apply();G.save();renderPresets();});
    };
    r.readAsDataURL(f);e.target.value='';
  });
  return{apply:apply,renderPresets:renderPresets};
})();

/* ── SHEETS ── */
var Sheets={
  open:function(id){this.closeAll(true);document.getElementById(id).classList.add('on');document.getElementById('sov').classList.add('on');toolbarHide();},
  closeAll:function(keep){
    if(!keep){document.getElementById('sov').classList.remove('on');toolbarShow();}
    ['sh-add','sh-opts','sh-bg'].forEach(function(id){document.getElementById(id).classList.remove('on');});
  }
};
document.getElementById('sov').addEventListener('click',function(){Sheets.closeAll();});
document.querySelectorAll('.shclose').forEach(function(btn){btn.addEventListener('click',function(){Sheets.closeAll();});});
['sh-add','sh-opts','sh-bg'].forEach(function(id){
  var el=document.getElementById(id),sy=0;
  el.addEventListener('touchstart',function(e){sy=e.touches[0].clientY;},{passive:true});
  el.addEventListener('touchmove',function(e){var dy=e.touches[0].clientY-sy;if(dy>0)el.style.transform='translateY('+dy+'px)';},{passive:true});
  el.addEventListener('touchend',function(e){el.style.transform='';if(e.changedTouches[0].clientY-sy>70)Sheets.closeAll();});
});

/* ── TOOLBAR ── */
document.getElementById('edit-btn').addEventListener('click',function(){G.toggleEdit();});
document.getElementById('snap-btn').addEventListener('click',function(){G.toggleSnap();});
document.getElementById('draw-btn').addEventListener('click',function(){Draw.toggle();});
document.getElementById('bg-btn').addEventListener('click',function(){BG.renderPresets();Sheets.open('sh-bg');});
document.getElementById('import-file').addEventListener('change',function(e){var f=e.target.files[0];if(f)IO.imp(f);});

document.getElementById('add-btn').addEventListener('click',function(){
  var g=document.getElementById('add-grid');g.innerHTML='';
  Object.keys(WMETA).forEach(function(type){
    var m=WMETA[type],d=document.createElement('div');
    d.className='aitem';d.innerHTML='<i class="'+m.icon+'"></i><span>'+m.label+'</span>';
    d.addEventListener('click',function(){addWidget(type);Sheets.closeAll();});
    g.appendChild(d);
  });
  Sheets.open('sh-add');
});

document.getElementById('opts-btn').addEventListener('click',function(){
  var b=document.getElementById('opts-body');b.innerHTML='';
  var items=[
    {i:'fas fa-download',t:'Export Layout',s:'Save JSON',fn:function(){IO.exp();Sheets.closeAll();}},
    {i:'fas fa-upload',t:'Import Layout',s:'Load JSON',fn:function(){document.getElementById('import-file').click();Sheets.closeAll();}},
    {i:'fas fa-broom',t:'Clear Space',s:'Remove all widgets',fn:function(){if(confirm('Clear all widgets?')){G.space.widgets=[];Render.all();G.save();Sheets.closeAll();}}},
    {i:'fas fa-trash-alt',t:'Clear Saved Data',s:'Wipe local storage & reload',fn:function(){if(confirm('This will permanently delete all spaces, widgets, drawings and background data stored on this device. Continue?')){try{localStorage.removeItem('msp8');}catch(e){}location.reload();}}}
  ];
  items.forEach(function(item){
    var d=document.createElement('div');
    d.style.cssText='display:flex;align-items:center;gap:12px;padding:13px 14px;background:var(--bg3);border:1px solid var(--border2);border-radius:11px;cursor:pointer;margin-bottom:7px';
    d.innerHTML='<i class="'+item.i+'" style="color:var(--text2);width:18px;text-align:center;font-size:15px"></i><div><div style="font-size:14px;font-weight:500;color:var(--text)">'+item.t+'</div><div style="font-size:11px;color:var(--text2)">'+item.s+'</div></div>';
    d.addEventListener('click',item.fn);b.appendChild(d);
  });
  Sheets.open('sh-opts');
});

/* ── CONTEXT MENU ── */
var Ctx={
  w:null,
  show:function(x,y,w){
    this.w=w;
    document.getElementById('ctx-lock').textContent=w.locked?'Unlock':'Lock';
    document.getElementById('ctx-pin').textContent=w.pinned?'Unpin from Surface':'Pin to Surface';
    var m=document.getElementById('ctx');m.style.display='block';m.style.left=x+'px';m.style.top=y+'px';
    var r=m.getBoundingClientRect();
    if(r.right>window.innerWidth)m.style.left=(x-r.width)+'px';
    if(r.bottom>window.innerHeight)m.style.top=(y-r.height)+'px';
  },
  hide:function(){document.getElementById('ctx').style.display='none';this.w=null;},
  do:function(act){
    var w=this.w;this.hide();if(!w)return;
    var el=document.querySelector('.widget[data-id="'+w.id+'"]');
    if(act==='del')delWidget(w.id);
    else if(act==='dup')dupWidget(w);
    else if(act==='fwd'){
      var all=G.space.widgets.slice().sort(function(a,b){return(a.z||1)-(b.z||1);});
      var idx=all.indexOf(w);
      if(idx<all.length-1){var above=all[idx+1];var tmp=w.z;w.z=above.z;above.z=tmp;var elA=document.querySelector('.widget[data-id="'+above.id+'"]');if(el)el.style.zIndex=w.z;if(elA)elA.style.zIndex=above.z;}
      else{w.z=++G.zCtr;if(el)el.style.zIndex=w.z;}G.save();
    }
    else if(act==='bk'){
      var all=G.space.widgets.slice().sort(function(a,b){return(a.z||1)-(b.z||1);});
      var idx=all.indexOf(w);
      if(idx>0){var below=all[idx-1];var tmp=w.z;w.z=below.z;below.z=tmp;var elB=document.querySelector('.widget[data-id="'+below.id+'"]');if(el)el.style.zIndex=w.z;if(elB)elB.style.zIndex=below.z;}
      else{w.z=Math.max(1,(w.z||10)-1);if(el)el.style.zIndex=w.z;}G.save();
    }
    else if(act==='pin'){
      w.pinned=!w.pinned;
      if(el){
        el.classList.toggle('pinned',w.pinned);
        el.style.zIndex=w.pinned?99990:w.z;
        var pinBtn=el.querySelector('.wh-pin');
        if(pinBtn)pinBtn.classList.toggle('on',w.pinned);
      }
      G.save();
      toast(w.pinned?'📌 Pinned to surface':'Unpinned');
    }
    else if(act==='lock'){w.locked=!w.locked;G.save();}
    else if(act==='connect'){G.connectMode=true;G.connectSrc=w.id;toast('Tap another widget to connect');}
  }
};
document.querySelectorAll('.ci').forEach(function(el){el.addEventListener('click',function(){Ctx.do(this.dataset.a);});});
document.addEventListener('click',function(e){if(!e.target.closest('#ctx'))Ctx.hide();});
document.addEventListener('touchstart',function(e){if(!e.target.closest('#ctx'))Ctx.hide();},{passive:true});

/* ── WIDGET HELPERS ── */
function findW(id){return G.space.widgets.find(function(w){return w.id===id;});}
function updW(id,patch){var w=findW(id);if(!w)return;Object.assign(w,patch);G.save();}

function spawnPos(w,h){
  var cx=(window.innerWidth/2-VP.tx)/VP.scale;
  var cy=(120-VP.ty)/VP.scale;
  return{x:snap(cx-w/2+(Math.random()-.5)*40),y:snap(Math.max(10,cy+(Math.random()-.5)*20))};
}

function addWidget(type){
  var m=WMETA[type],pos=spawnPos(m.w,m.h);
  var w={id:uid(),type:type,x:pos.x,y:pos.y,width:m.w,height:m.h,z:++G.zCtr,
    color:'yellow',font:'DM Sans',content:'',locked:false,pinned:false,createdAt:Date.now()};
  if(type==='pomodoro'){w.pomWork=25;w.pomBreak=5;w.pomLeft=1500;w.pomSess='work';}
  if(type==='calendar'){w.calY=new Date().getFullYear();w.calM=new Date().getMonth();}
  if(type==='ambient')w.playing=null;
  if(type==='clock'){w.clkStyle='style-minimal';w.clkTz='local';w.clkLabel='';}
  if(type==='pdf')w.pdfPage=1;
  G.space.widgets.push(w);
  var el=buildEl(w);document.getElementById('cv').appendChild(el);
  if(!G.editMode)G.toggleEdit();
  G.save();return w;
}

function delWidget(id){
  G.space.widgets=G.space.widgets.filter(function(w){return w.id!==id;});
  var el=document.querySelector('.widget[data-id="'+id+'"]');
  if(el){el.style.animation='wout .18s ease forwards';setTimeout(function(){el.remove();},180);}
  G.space.connections=(G.space.connections||[]).filter(function(c){return c.a!==id&&c.b!==id;});
  Conn.render();G.save();
}

function dupWidget(w){
  var n=JSON.parse(JSON.stringify(w));
  n.id=uid();n.x=snap(w.x+24);n.y=snap(w.y+24);n.z=++G.zCtr;n.pinned=false;
  G.space.widgets.push(n);document.getElementById('cv').appendChild(buildEl(n));G.save();
}

/* ── BUILD ELEMENT ── */
function buildEl(w){
  var el=document.createElement('div');
  el.className='widget '+w.type+'-widget';
  if(w.type==='clock'&&w.clkStyle)el.classList.add(w.clkStyle);
  if(w.pinned)el.classList.add('pinned');
  el.dataset.id=w.id;
  el.style.left=w.x+'px';el.style.top=w.y+'px';
  el.style.width=w.width+'px';el.style.height=w.height+'px';
  if(w.pinned){el.style.zIndex=99990;}
  else if(w.type==='youtube'&&w.ytEmbedUrl){el.style.zIndex=9000+(w.z||10);}
  else{el.style.zIndex=w.z||10;}
  var mx=WMAXSIZE[w.type];
  if(mx){el.style.maxWidth=mx.w+'px';el.style.maxHeight=mx.h+'px';}

  var dh=document.createElement('div');dh.className='wh-bar';
  dh.innerHTML=
    '<div class="wh-dots"><span></span><span></span><span></span><span></span><span></span><span></span></div>'+
    '<div class="wh-sp"></div>'+
    (w.type==='youtube'?'<button class="wh-link" title="Change video"><i class="fas fa-link"></i></button>':'')+
    '<button class="wh-pin'+(w.pinned?' on':'')+'" title="Pin to surface"><i class="fas fa-thumbtack"></i></button>'+
    '<button class="wh-del"><i class="fas fa-trash-alt"></i></button>';
  dh.querySelector('.wh-del').addEventListener('click',function(e){e.stopPropagation();delWidget(w.id);});
  dh.querySelector('.wh-pin').addEventListener('click',function(e){
    e.stopPropagation();
    w.pinned=!w.pinned;
    this.classList.toggle('on',w.pinned);
    el.classList.toggle('pinned',w.pinned);
    el.style.zIndex=w.pinned?99990:w.z;
    G.save();
    toast(w.pinned?'📌 Pinned to surface':'Unpinned');
  });
  if(w.type==='youtube'){
    dh.querySelector('.wh-link').addEventListener('click',function(e){
      e.stopPropagation();
      updW(w.id,{ytEmbedUrl:null});
      Render.one(w.id);
    });
  }
  el.appendChild(dh);

  var body=document.createElement('div');body.className='wb';body.style.height='100%';
  body.appendChild(buildInner(w));el.appendChild(body);

  var rh=document.createElement('div');rh.className='wrz';el.appendChild(rh);

  el.addEventListener('click',function(){
    if(!G.connectMode)return;
    if(G.connectSrc===w.id){G.connectMode=false;G.connectSrc=null;return;}
    if(!G.space.connections)G.space.connections=[];
    var ex=G.space.connections.find(function(c){return(c.a===G.connectSrc&&c.b===w.id)||(c.a===w.id&&c.b===G.connectSrc);});
    if(!ex){G.space.connections.push({a:G.connectSrc,b:w.id});Conn.render();G.save();toast('Connected!');}
    G.connectMode=false;G.connectSrc=null;
  });

  el.addEventListener('contextmenu',function(e){e.preventDefault();G.selectW(el,w);Ctx.show(e.clientX,e.clientY,w);});
  el.addEventListener('mousedown',function(){G.selectW(el,w);});
  el.addEventListener('touchstart',function(){G.selectW(el,w);},{passive:true});
  el.addEventListener('mousemove',function(){if(G.selId===w.id)G.resetSel();});

  attachDrag(dh,el,w);attachResize(rh,el,w);attachLP(el,w);
  if(!G.editMode)el.classList.add('locked');
  return el;
}

/* ── INNER CONTENT ── */
function buildInner(w){
  var wrap=document.createElement('div');wrap.style.height='100%';
  var id=w.id;

  if(w.type==='note'){
    var taH='calc(100% - 70px)';
    var html='<div class="wh"><i class="fas fa-sticky-note"></i>Note<span class="whs"></span><select class="note-fsz">';
    NFONTS.forEach(function(f){html+='<option'+(w.font===f?' selected':'')+'>'+f+'</option>';});
    html+='</select></div>';
    html+='<textarea class="note-ta" placeholder="Write something…" style="font-family:'+(w.font||'DM Sans')+';height:'+taH+';overflow-y:auto">'+(w.content||'')+'</textarea>';
    html+='<div class="note-colors">';
    NCOLORS.forEach(function(c){html+='<div class="nc'+(w.color===c?' on':'')+'" style="background:'+CMAP[c]+'" data-c="'+c+'"></div>';});
    html+='</div>';
    wrap.innerHTML=html;
    var ta=wrap.querySelector('textarea');
    ta.addEventListener('input',function(){updW(id,{content:ta.value});G.resetSel();});
    ta.addEventListener('touchstart',function(e){e.stopPropagation();},{passive:true});
    ta.addEventListener('mousedown',function(e){if(G.editMode)e.stopPropagation();});
    wrap.querySelector('.note-fsz').addEventListener('change',function(){
      updW(id,{font:this.value});
      var t=document.querySelector('.widget[data-id="'+id+'"] .note-ta');if(t)t.style.fontFamily=this.value;
    });
    wrap.querySelectorAll('.nc').forEach(function(dot){dot.addEventListener('click',function(){setNoteColor(id,this.dataset.c);});});
  }

  else if(w.type==='clock'){buildClock(w,wrap);}

  else if(w.type==='image'){
    var has=w.url&&w.url.length;
    wrap.innerHTML='<div class="img-body">'+(has?'<img src="'+w.url+'" alt="">'+'<button class="img-crop-btn" title="Crop"><i class="fas fa-crop-simple"></i></button>':'<div class="img-ph"><i class="fas fa-image"></i><span>Tap to add</span></div>')+'</div><input type="file" id="iu-'+id+'" accept="image/*" style="display:none">';
    var fi=wrap.querySelector('#iu-'+id);
    fi.addEventListener('change',function(e){
      var f=e.target.files[0];if(!f)return;
      var r=new FileReader();
      r.onload=function(ev){Crop.open(ev.target.result,function(cropped){updW(id,{url:cropped});Render.one(id);G.save();});};
      r.readAsDataURL(f);e.target.value='';
    });
    if(has){
      var cropBtn=wrap.querySelector('.img-crop-btn');
      cropBtn.addEventListener('click',function(e){
        e.stopPropagation();
        var srcImg=w.origUrl||w.url;
        Crop.open(srcImg,function(cropped){updW(id,{url:cropped,origUrl:srcImg});Render.one(id);G.save();});
      });
    }
    wrap.querySelector('.img-body').addEventListener('click',function(e){
      if(e.target.closest('.img-crop-btn'))return;
      if(G.editMode||!has)fi.click();
    });
  }

  else if(w.type==='youtube'){buildYouTube(w,wrap);}
  else if(w.type==='pdf'){buildPDF(w,wrap);}
  else if(w.type==='audio'){buildAudio(w,wrap);}
  else if(w.type==='pomodoro')buildPomo(w,wrap);
  else if(w.type==='calendar')buildCal(w,wrap);
  else if(w.type==='ambient')buildAmbient(w,wrap);

  return wrap;
}

/* ── PDF ── */
function pdfNavTo(id,page){
  var w=findW(id);if(!w)return;
  page=Math.max(1,page);
  w.pdfPage=page;
  var pg=document.getElementById('pdf-pg-'+id);if(pg)pg.textContent='Page '+page;
  var prevBtn=document.getElementById('pdf-prev-'+id);if(prevBtn)prevBtn.disabled=(page<=1);
  var wrapEl=document.getElementById('pdfw-'+id);
  if(wrapEl){
    var nf=document.createElement('iframe');
    nf.id='pdff-'+id;
    nf.style.cssText='width:100%;flex:1;border:none;display:block';
    nf.setAttribute('type','application/pdf');
    nf.src=w.pdfData+'#page='+page;
    wrapEl.innerHTML='';wrapEl.appendChild(nf);
  }
  G.save();
}
function buildPDF(w,wrap){
  if(!w.pdfPage)w.pdfPage=1;
  var id=w.id;
  if(w.pdfData){
    wrap.innerHTML=
      '<div class="wh"><i class="fas fa-file-pdf" style="color:#ef4444"></i>'+
      '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;font-size:10px">'+(w.pdfName||'PDF')+'</span>'+
      '<button class="note-fsz" id="pdf-fsb-'+id+'" title="Fullscreen"><i class="fas fa-expand"></i></button>'+
      '<button class="note-fsz" id="pdf-change-'+id+'" title="Change PDF"><i class="fas fa-sync-alt"></i></button></div>'+
      '<div class="pdf-iframe-wrap" id="pdfw-'+id+'">'+
        '<iframe id="pdff-'+id+'" src="'+w.pdfData+'#page='+(w.pdfPage||1)+'" type="application/pdf"></iframe>'+
      '</div>'+
      '<div class="pdf-nav">'+
        '<button class="pbtn" id="pdf-prev-'+id+'"'+(w.pdfPage<=1?' disabled':'')+'>'+
          '<i class="fas fa-chevron-left"></i></button>'+
        '<span class="pdf-pg" id="pdf-pg-'+id+'">Page '+(w.pdfPage||1)+'</span>'+
        '<button class="pbtn" id="pdf-next-'+id+'"><i class="fas fa-chevron-right"></i></button>'+
      '</div>'+
      '<input type="file" id="pfu-'+id+'" accept="application/pdf" style="display:none">';

    wrap.querySelector('#pdf-fsb-'+id).addEventListener('click',function(e){
      e.stopPropagation();PDFFullscreen.open(id);
    });
    wrap.querySelector('#pdf-change-'+id).addEventListener('click',function(e){
      e.stopPropagation();wrap.querySelector('#pfu-'+id).click();
    });
    wrap.querySelector('#pdf-prev-'+id).addEventListener('click',function(){
      var ww=findW(id);if(!ww)return;
      pdfNavTo(id,(ww.pdfPage||1)-1);
    });
    wrap.querySelector('#pdf-next-'+id).addEventListener('click',function(){
      var ww=findW(id);if(!ww)return;
      pdfNavTo(id,(ww.pdfPage||1)+1);
    });
  }else{
    wrap.innerHTML=
      '<div class="wh"><i class="fas fa-file-pdf" style="color:#ef4444"></i>PDF</div>'+
      '<div class="pdf-setup"><i class="fas fa-file-pdf"></i><p>Upload a PDF file</p>'+
      '<button class="pdf-upload-btn">Choose PDF</button></div>'+
      '<input type="file" id="pfu-'+id+'" accept="application/pdf" style="display:none">';
    wrap.querySelector('.pdf-upload-btn').addEventListener('click',function(){wrap.querySelector('#pfu-'+id).click();});
  }
  var fi=wrap.querySelector('#pfu-'+id);
  if(fi){
    fi.addEventListener('change',function(e){
      var f=e.target.files[0];if(!f)return;
      var r=new FileReader();
      r.onload=function(ev){updW(id,{pdfData:ev.target.result,pdfName:f.name,pdfPage:1});Render.one(id);G.save();};
      r.readAsDataURL(f);e.target.value='';
    });
  }
}

/* ── PDF FULLSCREEN ── */
var PDFFullscreen={
  curId:null,
  open:function(id){
    var w=findW(id);if(!w||!w.pdfData)return;
    this.curId=id;
    document.getElementById('pdf-fs-title').textContent=w.pdfName||'PDF';
    this._render();
    document.getElementById('pdf-fs').classList.add('on');
  },
  _render:function(){
    var w=findW(this.curId);if(!w)return;
    var page=w.pdfPage||1;
    var wrap=document.getElementById('pdf-fs-frame-wrap');
    wrap.innerHTML='';
    var nf=document.createElement('iframe');
    nf.id='pdf-fs-frame';
    nf.src=w.pdfData+'#page='+page;
    wrap.appendChild(nf);
    document.getElementById('pdf-fs-pg').textContent='Page '+page;
    document.getElementById('pdf-fs-prev').disabled=(page<=1);
  },
  nav:function(dir){
    var w=findW(this.curId);if(!w)return;
    var page=Math.max(1,(w.pdfPage||1)+dir);
    w.pdfPage=page;G.save();
    this._render();
    pdfNavTo(this.curId,page);
  },
  close:function(){
    document.getElementById('pdf-fs').classList.remove('on');
    document.getElementById('pdf-fs-frame-wrap').innerHTML='<iframe id="pdf-fs-frame" src=""></iframe>';
    this.curId=null;
  }
};
document.getElementById('pdf-fs-close').addEventListener('click',function(){PDFFullscreen.close();});
document.getElementById('pdf-fs-prev').addEventListener('click',function(){PDFFullscreen.nav(-1);});
document.getElementById('pdf-fs-next').addEventListener('click',function(){PDFFullscreen.nav(1);});

/* ── AUDIO ── */
var audioEls={};
function buildAudio(w,wrap){
  var id=w.id;
  if(w.audioData){
    wrap.innerHTML=
      '<div class="wh"><i class="fas fa-headphones" style="color:var(--orange)"></i>'+
      '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px">'+(w.audioName||'Audio')+'</span>'+
      '<button class="note-fsz" id="ach-'+id+'"><i class="fas fa-sync-alt"></i></button></div>'+
      '<div class="audio-body">'+
        '<div class="audio-player">'+
          '<div class="audio-title">'+(w.audioName||'Audio file')+'</div>'+
          '<div class="audio-controls">'+
            '<button class="aplay-btn" id="apl-'+id+'"><i class="fas fa-play" id="apli-'+id+'"></i></button>'+
            '<div class="audio-time" id="att-'+id+'">0:00</div>'+
          '</div>'+
          '<div class="audio-progress" id="apr-'+id+'"><div class="audio-prog-fill" id="apf-'+id+'" style="width:0%"></div></div>'+
        '</div>'+
      '</div>'+
      '<input type="file" id="afu-'+id+'" accept="audio/*" style="display:none">';

    var audio=audioEls[id];
    if(!audio){audio=new Audio();audioEls[id]=audio;}
    audio.src=w.audioData;
    var playing=false;
    var playBtn=wrap.querySelector('#apl-'+id);
    var icon=wrap.querySelector('#apli-'+id);
    var timeEl=wrap.querySelector('#att-'+id);
    var progBar=wrap.querySelector('#apr-'+id);
    var progFill=wrap.querySelector('#apf-'+id);
    function fmt(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');}
    playBtn.addEventListener('click',function(){
      if(playing){audio.pause();icon.className='fas fa-play';playing=false;}
      else{audio.play().catch(function(){});icon.className='fas fa-pause';playing=true;}
    });
    audio.addEventListener('timeupdate',function(){
      if(!audio.duration)return;
      progFill.style.width=((audio.currentTime/audio.duration)*100)+'%';
      timeEl.textContent=fmt(audio.currentTime)+'/'+fmt(audio.duration);
    });
    audio.addEventListener('ended',function(){icon.className='fas fa-play';playing=false;progFill.style.width='0%';audio.currentTime=0;});
    progBar.addEventListener('click',function(e){
      if(!audio.duration)return;
      var r=progBar.getBoundingClientRect();audio.currentTime=((e.clientX-r.left)/r.width)*audio.duration;
    });
    wrap.querySelector('#ach-'+id).addEventListener('click',function(e){e.stopPropagation();wrap.querySelector('#afu-'+id).click();});
    var ab=wrap.querySelector('.audio-body');
    if(ab){ab.addEventListener('touchstart',function(e){e.stopPropagation();},{passive:true});ab.addEventListener('mousedown',function(e){if(G.editMode)e.stopPropagation();});}
  }else{
    wrap.innerHTML=
      '<div class="wh"><i class="fas fa-headphones" style="color:var(--orange)"></i>Audio</div>'+
      '<div class="audio-body"><div class="audio-ph"><i class="fas fa-music"></i><p>Upload an audio file</p></div>'+
      '<button class="audio-upload-btn">Choose Audio</button></div>'+
      '<input type="file" id="afu-'+id+'" accept="audio/*" style="display:none">';
    wrap.querySelector('.audio-upload-btn').addEventListener('click',function(){wrap.querySelector('#afu-'+id).click();});
  }
  var fi=wrap.querySelector('#afu-'+id);
  if(fi){
    fi.addEventListener('change',function(e){
      var f=e.target.files[0];if(!f)return;
      var r=new FileReader();
      r.onload=function(ev){
        if(audioEls[id]){audioEls[id].pause();delete audioEls[id];}
        updW(id,{audioData:ev.target.result,audioName:f.name});Render.one(id);G.save();
      };
      r.readAsDataURL(f);e.target.value='';
    });
  }
}

/* ── CLOCK ── */
var clkTimers={},clkModalId=null;
function buildClock(w,wrap){
  if(w.clkStyle==='style-round'){buildRoundClock(w,wrap);return;}
  wrap.innerHTML=
    '<div class="wh"><i class="fas fa-clock"></i>'+(w.clkLabel||'Clock')+
    '<span class="whs"></span><button class="note-fsz" id="cfg-'+w.id+'"><i class="fas fa-cog"></i></button></div>'+
    '<div class="clock-body"><div class="clk-t" id="clk-'+w.id+'">--:--:--</div>'+
    '<div class="clk-d" id="clkd-'+w.id+'"></div>'+
    (w.clkTz&&w.clkTz!=='local'?'<div class="clk-tz">'+w.clkTz.split('/').pop().replace('_',' ')+'</div>':'')+
    '</div>';
  wrap.querySelector('#cfg-'+w.id).addEventListener('click',function(e){e.stopPropagation();openClkModal(w.id);});
  tickClock(w.id);
}
function buildRoundClock(w,wrap){
  var ticks='';
  for(var i=0;i<60;i++){
    var maj=(i%5===0);
    ticks+='<div class="round-tick'+(maj?' maj':'')+'" style="transform:rotate('+(i*6)+'deg)"></div>';
  }
  wrap.innerHTML=
    '<div class="wh"><i class="fas fa-clock"></i>'+(w.clkLabel||'Clock')+
    '<span class="whs"></span><button class="note-fsz" id="cfg-'+w.id+'"><i class="fas fa-cog"></i></button></div>'+
    '<div class="clock-body">'+
      '<div class="round-face" id="rf-'+w.id+'">'+ticks+
        '<div class="round-hand h" id="rh-h-'+w.id+'"></div>'+
        '<div class="round-hand m" id="rh-m-'+w.id+'"></div>'+
        '<div class="round-hand s" id="rh-s-'+w.id+'"></div>'+
        '<div class="round-cap"></div>'+
      '</div>'+
      '<div class="clk-d" id="clkd-'+w.id+'"></div>'+
      (w.clkTz&&w.clkTz!=='local'?'<div class="clk-tz">'+w.clkTz.split('/').pop().replace('_',' ')+'</div>':'')+
    '</div>';
  wrap.querySelector('#cfg-'+w.id).addEventListener('click',function(e){e.stopPropagation();openClkModal(w.id);});
  sizeRoundFace(w.id);
  tickClock(w.id);
}
function sizeRoundFace(id){
  var face=document.getElementById('rf-'+id);if(!face)return;
  var body=face.parentElement;
  var avail=Math.min(body.clientWidth-24,body.clientHeight-50);
  var size=Math.max(60,Math.min(avail,180));
  face.style.width=size+'px';face.style.height=size+'px';
  var hh=document.getElementById('rh-h-'+id),mh=document.getElementById('rh-m-'+id),sh=document.getElementById('rh-s-'+id);
  if(hh)hh.style.height=(size*0.27)+'px';
  if(mh)mh.style.height=(size*0.38)+'px';
  if(sh)sh.style.height=(size*0.42)+'px';
}
function openClkModal(id){
  var w=findW(id);if(!w)return;clkModalId=id;
  document.getElementById('cm-style').value=w.clkStyle||'style-minimal';
  document.getElementById('cm-tz').value=w.clkTz||'local';
  document.getElementById('cm-label').value=w.clkLabel||'';
  document.getElementById('clock-modal').classList.add('on');
  document.getElementById('modal-ov').classList.add('on');
}
document.getElementById('cm-cancel').addEventListener('click',function(){document.getElementById('clock-modal').classList.remove('on');document.getElementById('modal-ov').classList.remove('on');clkModalId=null;});
document.getElementById('modal-ov').addEventListener('click',function(){document.getElementById('clock-modal').classList.remove('on');document.getElementById('modal-ov').classList.remove('on');clkModalId=null;});
document.getElementById('cm-ok').addEventListener('click',function(){
  if(!clkModalId)return;var w=findW(clkModalId);if(!w)return;
  w.clkStyle=document.getElementById('cm-style').value;
  w.clkTz=document.getElementById('cm-tz').value;
  w.clkLabel=document.getElementById('cm-label').value;
  G.save();
  var el=document.querySelector('.widget[data-id="'+clkModalId+'"]');
  if(el){['style-minimal','style-large','style-compact','style-ampm','style-round'].forEach(function(c){el.classList.remove(c);});el.classList.add(w.clkStyle);var body=el.querySelector('.wb');body.innerHTML='';body.appendChild(buildInner(w));}
  document.getElementById('clock-modal').classList.remove('on');document.getElementById('modal-ov').classList.remove('on');clkModalId=null;
});
function tickClock(id){
  clearInterval(clkTimers[id]);
  function upd(){
    var w=findW(id);if(!w){clearInterval(clkTimers[id]);return;}
    var now=new Date();
    var tz=w.clkTz&&w.clkTz!=='local'?w.clkTz:null;
    var use12=w.clkStyle==='style-ampm';

    if(w.clkStyle==='style-round'){
      var hh=document.getElementById('rh-h-'+id),mh=document.getElementById('rh-m-'+id),sh=document.getElementById('rh-s-'+id);
      if(!hh){clearInterval(clkTimers[id]);return;}
      var h24,mins,secs;
      if(tz){
        try{
          var parts=new Intl.DateTimeFormat('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:tz}).formatToParts(now);
          var map={};parts.forEach(function(p){map[p.type]=p.value;});
          h24=parseInt(map.hour)%24;mins=parseInt(map.minute);secs=parseInt(map.second);
        }catch(e2){h24=now.getHours();mins=now.getMinutes();secs=now.getSeconds();}
      }else{h24=now.getHours();mins=now.getMinutes();secs=now.getSeconds();}
      var hDeg=((h24%12)+mins/60)*30;
      var mDeg=(mins+secs/60)*6;
      var sDeg=secs*6;
      hh.style.transform='rotate('+hDeg+'deg)';
      mh.style.transform='rotate('+mDeg+'deg)';
      sh.style.transform='rotate('+sDeg+'deg)';
      var dStrR;
      if(tz){try{dStrR=now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:tz});}catch(e3){dStrR='';}}
      else dStrR=now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
      var de=document.getElementById('clkd-'+id);if(de)de.textContent=dStrR||'';
      return;
    }

    var el=document.getElementById('clk-'+id);if(!el){clearInterval(clkTimers[id]);return;}
    var tStr,dStr;
    if(tz){try{tStr=now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:use12,timeZone:tz});dStr=now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:tz});}catch(e2){tStr='--:--';dStr='';}}
    else{if(use12){tStr=now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true});}else{tStr=[now.getHours(),now.getMinutes(),now.getSeconds()].map(function(n){return String(n).padStart(2,'0');}).join(':');}dStr=now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});}
    el.textContent=tStr;var de2=document.getElementById('clkd-'+id);if(de2)de2.textContent=dStr||'';
  }
  upd();clkTimers[id]=setInterval(upd,1000);
}

function setNoteColor(id,color){
  var w=findW(id);if(!w)return;w.color=color;
  var el=document.querySelector('.widget[data-id="'+id+'"]');
  if(el){el.dataset.color=color;el.querySelectorAll('.nc').forEach(function(d,i){d.classList.toggle('on',NCOLORS[i]===color);});}
  G.save();
}

function buildYouTube(w,wrap){
  if(w.ytEmbedUrl){
    wrap.innerHTML='<div class="yt-body"><iframe src="'+w.ytEmbedUrl+'" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture" allowfullscreen loading="lazy"></iframe></div>';
  }else{
    wrap.innerHTML='<div class="wh"><i class="fab fa-youtube" style="color:#ff0000"></i>YouTube</div><div class="yt-setup"><div style="font-size:11px;color:var(--text2)">Paste YouTube URL:</div><input class="yt-in" id="yt-'+w.id+'" placeholder="https://youtube.com/watch?v=…" inputmode="url"><button class="yt-go">Load</button></div>';
    var inp=wrap.querySelector('#yt-'+w.id);
    inp.addEventListener('touchstart',function(e){e.stopPropagation();},{passive:true});
    inp.addEventListener('mousedown',function(e){if(G.editMode)e.stopPropagation();});
    wrap.querySelector('.yt-go').addEventListener('click',function(){loadYouTube(w.id);});
    inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();loadYouTube(w.id);}});
  }
}
function loadYouTube(id){
  var inp=document.getElementById('yt-'+id);if(!inp)return;
  var url=inp.value.trim();if(!url)return toast('Paste a YouTube URL');
  var m=url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  if(!m)return toast('Could not find video ID');
  var embed='https://www.youtube.com/embed/'+m[1]+'?rel=0';
  updW(id,{ytEmbedUrl:embed});
  var ytW=findW(id);if(ytW){ytW.z=9000+(ytW.z||10);var ytEl=document.querySelector('.widget[data-id="'+id+'"]');if(ytEl)ytEl.style.zIndex=ytW.z;}
  Render.one(id);G.save();
}

/* ── POMODORO ── */
var pomoTimers={};
function buildPomo(w,wrap){
  var r=42,c=2*Math.PI*r;
  wrap.innerHTML='<div class="wh"><i class="fas fa-stopwatch"></i>Pomodoro</div><div class="pomo-body"><div class="pomo-ring"><svg width="90" height="90" viewBox="0 0 90 90"><circle class="pbg" cx="45" cy="45" r="'+r+'"/><circle class="ppr" id="pr-'+w.id+'" cx="45" cy="45" r="'+r+'" stroke-dasharray="'+c+'" stroke-dashoffset="0"/></svg><div class="ptime" id="pt-'+w.id+'">--:--</div></div><div class="plbl" id="pl-'+w.id+'">'+(w.pomSess||'work')+'</div><div class="pbtns"><button class="pbtn" id="pst-'+w.id+'"><i class="fas fa-play"></i></button><button class="pbtn" id="ppau-'+w.id+'"><i class="fas fa-pause"></i></button><button class="pbtn" id="prs-'+w.id+'"><i class="fas fa-redo"></i></button></div><div class="pcfg">Work <input type="number" min="1" max="60" value="'+(w.pomWork||25)+'"> Break <input type="number" min="1" max="30" value="'+(w.pomBreak||5)+'"></div></div>';
  var ins=wrap.querySelectorAll('.pcfg input');
  ins[0].addEventListener('change',function(){updW(w.id,{pomWork:+this.value});});
  ins[1].addEventListener('change',function(){updW(w.id,{pomBreak:+this.value});});
  wrap.querySelector('#pst-'+w.id).addEventListener('click',function(){pomoAct(w.id,'start');});
  wrap.querySelector('#ppau-'+w.id).addEventListener('click',function(){pomoAct(w.id,'pause');});
  wrap.querySelector('#prs-'+w.id).addEventListener('click',function(){pomoAct(w.id,'reset');});
  pomoUpd(w.id);
}
function pomoAct(id,act){
  var w=findW(id);if(!w)return;
  if(act==='start'){
    clearInterval(pomoTimers[id]);
    document.getElementById('pst-'+id)&&document.getElementById('pst-'+id).classList.add('on');
    pomoTimers[id]=setInterval(function(){
      w.pomLeft--;if(w.pomLeft<=0){clearInterval(pomoTimers[id]);document.getElementById('pst-'+id)&&document.getElementById('pst-'+id).classList.remove('on');w.pomSess=w.pomSess==='work'?'break':'work';w.pomLeft=(w.pomSess==='work'?w.pomWork:w.pomBreak)*60;toast('Pomodoro: '+w.pomSess+' time!');}
      pomoUpd(id);G.save();
    },1000);
  }else if(act==='pause'){clearInterval(pomoTimers[id]);document.getElementById('pst-'+id)&&document.getElementById('pst-'+id).classList.remove('on');}
  else{clearInterval(pomoTimers[id]);document.getElementById('pst-'+id)&&document.getElementById('pst-'+id).classList.remove('on');w.pomLeft=(w.pomWork||25)*60;w.pomSess='work';pomoUpd(id);G.save();}
}
function pomoUpd(id){
  var w=findW(id);if(!w)return;var te=document.getElementById('pt-'+id);if(!te)return;
  var m=Math.floor(w.pomLeft/60),s=w.pomLeft%60;te.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
  var le=document.getElementById('pl-'+id);if(le)le.textContent=w.pomSess||'work';
  var re=document.getElementById('pr-'+id);if(!re)return;
  var r=42,c=2*Math.PI*r,tot=(w.pomSess==='work'?w.pomWork:w.pomBreak)*60||1500;
  re.style.strokeDashoffset=c*(1-w.pomLeft/tot);
}

/* ── CALENDAR ── */
function buildCal(w,wrap){
  var now=new Date(),y=w.calY||now.getFullYear(),m=w.calM!=null?w.calM:now.getMonth();
  var first=new Date(y,m,1).getDay(),dim=new Date(y,m+1,0).getDate();
  var cells='';
  for(var i=0;i<first;i++)cells+='<div class="cal-day other">'+new Date(y,m,-(first-i-1)).getDate()+'</div>';
  for(var d=1;d<=dim;d++){var today=d===now.getDate()&&m===now.getMonth()&&y===now.getFullYear();cells+='<div class="cal-day'+(today?' today':'')+'">'+ d+'</div>';}
  wrap.innerHTML='<div class="wh"><i class="fas fa-calendar-alt"></i>Calendar</div><div class="cal-body"><div class="cal-hdr"><button class="cal-nav" data-d="-1"><i class="fas fa-chevron-left"></i></button><span class="cal-mo">'+MONTHS[m]+' '+y+'</span><button class="cal-nav" data-d="1"><i class="fas fa-chevron-right"></i></button></div><div class="cal-grid">'+DAYS.map(function(d){return'<div class="cal-dl">'+d+'</div>';}).join('')+cells+'</div></div>';
  wrap.querySelectorAll('.cal-nav').forEach(function(btn){
    btn.addEventListener('click',function(){var dir=parseInt(this.dataset.d),nm=(w.calM!=null?w.calM:now.getMonth())+dir,ny=w.calY||now.getFullYear();if(nm<0){nm=11;ny--;}if(nm>11){nm=0;ny++;}updW(w.id,{calM:nm,calY:ny});Render.one(w.id);});
  });
}

/* ── AMBIENT ── */
var ambA={};
function buildAmbient(w,wrap){
  var sounds=[{k:'rain',i:'fas fa-cloud-rain',l:'Rain'},{k:'cafe',i:'fas fa-coffee',l:'Café'},{k:'forest',i:'fas fa-tree',l:'Forest'},{k:'waves',i:'fas fa-water',l:'Waves'}];
  var html='<div class="wh"><i class="fas fa-cloud-rain"></i>Ambient</div><div class="amb-body"><div class="amb-grid">';
  sounds.forEach(function(s){html+='<div class="amb-item'+(w.playing===s.k?' on':'')+'" data-k="'+s.k+'"><i class="'+s.i+'"></i><span>'+s.l+'</span></div>';});
  html+='</div><div style="font-size:10px;color:var(--text3);text-align:center">Tap to toggle</div></div>';
  wrap.innerHTML=html;
  wrap.querySelectorAll('.amb-item').forEach(function(item){
    item.addEventListener('click',function(){
      var key=this.dataset.k;
      if(w.playing===key){if(ambA[key])ambA[key].pause();updW(w.id,{playing:null});wrap.querySelectorAll('.amb-item').forEach(function(a){a.classList.remove('on');});}
      else{Object.values(ambA).forEach(function(a){if(a)a.pause();});updW(w.id,{playing:key});wrap.querySelectorAll('.amb-item').forEach(function(a){a.classList.toggle('on',a.dataset.k===key);});}
    });
  });
}

/* ── DRAG ── */
function attachDrag(handle,el,w){
  handle.addEventListener('mousedown',function(e){
    if(!G.editMode||w.pinned)return;e.preventDefault();e.stopPropagation();
    G.selectW(el,w);el.classList.add('drag');
    var sx=e.clientX-w.x*VP.scale,sy=e.clientY-w.y*VP.scale;
    function mm(ev){w.x=snap(Math.max(0,(ev.clientX-sx)/VP.scale));w.y=snap(Math.max(0,(ev.clientY-sy)/VP.scale));el.style.left=w.x+'px';el.style.top=w.y+'px';Conn.render();G.resetSel();}
    function mu(){el.classList.remove('drag');document.removeEventListener('mousemove',mm);document.removeEventListener('mouseup',mu);G.save();}
    document.addEventListener('mousemove',mm);document.addEventListener('mouseup',mu);
  });
  handle.addEventListener('touchstart',function(e){
    if(!G.editMode||w.pinned)return;e.stopPropagation();
    var t=e.touches[0];G.selectW(el,w);el.classList.add('drag');
    var sx=t.clientX-w.x*VP.scale,sy=t.clientY-w.y*VP.scale;
    function mm(ev){ev.preventDefault();var t2=ev.touches[0];w.x=snap(Math.max(0,(t2.clientX-sx)/VP.scale));w.y=snap(Math.max(0,(t2.clientY-sy)/VP.scale));el.style.left=w.x+'px';el.style.top=w.y+'px';Conn.render();G.resetSel();}
    function mu(){el.classList.remove('drag');document.removeEventListener('touchmove',mm);document.removeEventListener('touchend',mu);G.save();}
    document.addEventListener('touchmove',mm,{passive:false});document.addEventListener('touchend',mu);
  },{passive:true});
}

/* ── RESIZE ── */
function attachResize(handle,el,w){
  var mins={clock:{w:160,h:100},image:{w:120,h:100},youtube:{w:240,h:150},pomodoro:{w:160,h:180},calendar:{w:200,h:200},ambient:{w:160,h:160},pdf:{w:200,h:260},audio:{w:200,h:130},note:{w:180,h:160}};
  var mn=mins[w.type]||{w:140,h:70};var mx=WMAXSIZE[w.type]||{w:9999,h:9999};
  handle.addEventListener('mousedown',function(e){
    if(!G.editMode)return;e.preventDefault();e.stopPropagation();
    var sw=w.width,sh=w.height,sx=e.clientX,sy=e.clientY;
    function mm(ev){w.width=snap(clamp(sw+(ev.clientX-sx)/VP.scale,mn.w,mx.w));w.height=snap(clamp(sh+(ev.clientY-sy)/VP.scale,mn.h,mx.h));el.style.width=w.width+'px';el.style.height=w.height+'px';G.resetSel();if(w.type==='clock'&&w.clkStyle==='style-round')sizeRoundFace(w.id);}
    function mu(){document.removeEventListener('mousemove',mm);document.removeEventListener('mouseup',mu);G.save();}
    document.addEventListener('mousemove',mm);document.addEventListener('mouseup',mu);
  });
  handle.addEventListener('touchstart',function(e){
    if(!G.editMode)return;e.preventDefault();e.stopPropagation();
    var t=e.touches[0],sw=w.width,sh=w.height,sx=t.clientX,sy=t.clientY;
    function mm(ev){ev.preventDefault();var t2=ev.touches[0];w.width=snap(clamp(sw+(t2.clientX-sx)/VP.scale,mn.w,mx.w));w.height=snap(clamp(sh+(t2.clientY-sy)/VP.scale,mn.h,mx.h));el.style.width=w.width+'px';el.style.height=w.height+'px';G.resetSel();if(w.type==='clock'&&w.clkStyle==='style-round')sizeRoundFace(w.id);}
    function mu(){document.removeEventListener('touchmove',mm);document.removeEventListener('touchend',mu);G.save();}
    document.addEventListener('touchmove',mm,{passive:false});document.addEventListener('touchend',mu);
  },{passive:false});
}

function attachLP(el,w){
  var t;
  el.addEventListener('touchstart',function(e){t=setTimeout(function(){var p=e.touches[0];G.selectW(el,w);Ctx.show(p.clientX,p.clientY,w);},550);},{passive:true});
  el.addEventListener('touchmove',function(){clearTimeout(t);},{passive:true});
  el.addEventListener('touchend',function(){clearTimeout(t);},{passive:true});
}

/* ── RENDER ── */
var Render={
  all:function(){
    var cv=document.getElementById('cv');cv.querySelectorAll('.widget').forEach(function(e){e.remove();});
    G.space.widgets.forEach(function(w){var el=buildEl(w);cv.appendChild(el);if(w.type==='clock')tickClock(w.id);if(w.type==='pomodoro')pomoUpd(w.id);});
    if(G.editMode)cv.classList.add('edit-mode');
  },
  one:function(id){
    var w=findW(id);if(!w)return;
    var old=document.querySelector('.widget[data-id="'+id+'"]');
    var el=buildEl(w);if(old)old.replaceWith(el);else document.getElementById('cv').appendChild(el);
    if(w.type==='clock')tickClock(id);
  }
};

/* ── CONNECTIONS ── */
var Conn={
  render:function(){
    var svg=document.getElementById('conn-svg');svg.innerHTML='';
    (G.space.connections||[]).forEach(function(c){
      var a=findW(c.a),b=findW(c.b);if(!a||!b)return;
      var ax=a.x+a.width/2,ay=a.y+a.height/2,bx=b.x+b.width/2,by=b.y+b.height/2,mx=(ax+bx)/2;
      var path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d','M'+ax+','+ay+' C'+mx+','+ay+' '+mx+','+by+' '+bx+','+by);
      path.setAttribute('class','cline');
      path.addEventListener('click',function(){G.space.connections=G.space.connections.filter(function(x){return!(x.a===c.a&&x.b===c.b);});Conn.render();G.save();toast('Connection removed');});
      svg.appendChild(path);
    });
  }
};

/* ── DRAW with UNDO/REDO — always above everything ── */
var Draw=(function(){
  var ctx2,drawing=false,tool='pen',col='#f1d19e',sz=3;
  var undoStack=[],redoStack=[];
  var MAX_HISTORY=30;

  function init(){ctx2=document.getElementById('draw-cv').getContext('2d');ctx2.lineCap='round';ctx2.lineJoin='round';load();}

  function load(){
    if(!ctx2)return;ctx2.clearRect(0,0,4000,4000);undoStack=[];redoStack=[];
    var d=G.space.drawData;
    if(d){var img=new Image();img.onload=function(){ctx2.drawImage(img,0,0);pushUndo();};img.src=d;}
    else pushUndo();
    updateBtns();
  }

  function save2(){G.space.drawData=document.getElementById('draw-cv').toDataURL();G.save();}

  function pushUndo(){
    undoStack.push(document.getElementById('draw-cv').toDataURL());
    if(undoStack.length>MAX_HISTORY)undoStack.shift();
    redoStack=[];updateBtns();
  }

  function undo(){
    if(undoStack.length<=1)return;
    redoStack.push(undoStack.pop());
    var prev=undoStack[undoStack.length-1];
    var img=new Image();img.onload=function(){ctx2.clearRect(0,0,4000,4000);ctx2.drawImage(img,0,0);save2();};img.src=prev;
    updateBtns();
  }

  function redo(){
    if(!redoStack.length)return;
    var next=redoStack.pop();undoStack.push(next);
    var img=new Image();img.onload=function(){ctx2.clearRect(0,0,4000,4000);ctx2.drawImage(img,0,0);save2();};img.src=next;
    updateBtns();
  }

  function updateBtns(){
    var ub=document.getElementById('dr-undo'),rb=document.getElementById('dr-redo');
    if(ub)ub.disabled=undoStack.length<=1;if(rb)rb.disabled=redoStack.length===0;
  }

  function toggle(){
    var on=!document.getElementById('draw-cv').classList.contains('on');
    document.getElementById('draw-cv').classList.toggle('on',on);
    document.getElementById('draw-btn').classList.toggle('on',on);
    document.getElementById('draw-bar').classList.toggle('on',on);
    G.drawMode=on;if(on)updateBtns();
  }

  function pos(e,touch){var t=touch?e.touches[0]:e;return{x:(t.clientX-VP.tx)/VP.scale,y:(t.clientY-VP.ty)/VP.scale};}

  var dc=document.getElementById('draw-cv');
  dc.addEventListener('mousedown',function(e){if(!G.drawMode)return;var p=pos(e);drawing=true;ctx2.beginPath();ctx2.moveTo(p.x,p.y);});
  dc.addEventListener('mousemove',function(e){
    if(!G.drawMode||!drawing)return;var p=pos(e);
    if(tool==='eraser'){ctx2.clearRect(p.x-sz*3,p.y-sz*3,sz*6,sz*6);return;}
    ctx2.strokeStyle=col;ctx2.lineWidth=sz;ctx2.lineTo(p.x,p.y);ctx2.stroke();ctx2.beginPath();ctx2.moveTo(p.x,p.y);
  });
  dc.addEventListener('mouseup',function(){if(drawing){drawing=false;pushUndo();save2();}});
  dc.addEventListener('touchstart',function(e){if(!G.drawMode)return;e.preventDefault();var p=pos(e,true);drawing=true;ctx2.beginPath();ctx2.moveTo(p.x,p.y);},{passive:false});
  dc.addEventListener('touchmove',function(e){
    if(!G.drawMode||!drawing)return;e.preventDefault();var p=pos(e,true);
    if(tool==='eraser'){ctx2.clearRect(p.x-sz*3,p.y-sz*3,sz*6,sz*6);return;}
    ctx2.strokeStyle=col;ctx2.lineWidth=sz;ctx2.lineTo(p.x,p.y);ctx2.stroke();ctx2.beginPath();ctx2.moveTo(p.x,p.y);
  },{passive:false});
  dc.addEventListener('touchend',function(){if(drawing){drawing=false;pushUndo();save2();}});

  document.getElementById('dr-pen').addEventListener('click',function(){tool='pen';this.classList.add('on');document.getElementById('dr-era').classList.remove('on');});
  document.getElementById('dr-era').addEventListener('click',function(){tool='eraser';this.classList.add('on');document.getElementById('dr-pen').classList.remove('on');});
  document.getElementById('dr-clr').addEventListener('click',function(){ctx2.clearRect(0,0,4000,4000);pushUndo();save2();});
  document.getElementById('dr-undo').addEventListener('click',function(){undo();});
  document.getElementById('dr-redo').addEventListener('click',function(){redo();});
  document.getElementById('dr-sz').addEventListener('input',function(){sz=parseInt(this.value);});
  document.querySelectorAll('.drcol').forEach(function(el){el.addEventListener('click',function(){col=this.dataset.c;document.querySelectorAll('.drcol').forEach(function(d){d.classList.remove('on');});this.classList.add('on');});});

  return{init:init,toggle:toggle,load:load,undo:undo,redo:redo};
})();

/* ── IO ── */
var IO={
  exp:function(){var blob=new Blob([JSON.stringify({spaces:G.spaces,cur:G.cur},null,2)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='myspace.json';a.click();toast('Exported!');},
  imp:function(file){var r=new FileReader();r.onload=function(ev){try{var d=JSON.parse(ev.target.result);G.spaces=d.spaces||[];G.cur=d.cur||0;Render.all();BG.apply();Conn.render();Draw.load();G.save();toast('Imported!');}catch(e){toast('Invalid file');}};r.readAsText(file);}
};

/* ── KEYBOARD ── */
document.addEventListener('keydown',function(e){
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.isContentEditable)return;
  var cmd=e.metaKey||e.ctrlKey;
  if(cmd&&e.key==='e'){e.preventDefault();G.toggleEdit();}
  if(cmd&&e.key==='d'){e.preventDefault();var s=document.querySelector('.widget.sel');if(s){var w=findW(s.dataset.id);if(w)dupWidget(w);}}
  if(e.key==='Delete'||e.key==='Backspace'){var s=document.querySelector('.widget.sel');if(s)delWidget(s.dataset.id);}
  if(e.key==='Escape'){Ctx.hide();Sheets.closeAll();PDFFullscreen.close();G.connectMode=false;document.querySelectorAll('.widget.sel').forEach(function(e){e.classList.remove('sel');});clearTimeout(G.selTimer);}
  if(cmd&&e.key==='0'){e.preventDefault();VP.reset();}
  if(G.drawMode){
    if(cmd&&!e.shiftKey&&e.key==='z'){e.preventDefault();Draw.undo();}
    if(cmd&&(e.shiftKey&&e.key==='z'||e.key==='y')){e.preventDefault();Draw.redo();}
  }
});

document.getElementById('cvp').addEventListener('mousedown',function(e){
  if(!e.target.closest('.widget')){document.querySelectorAll('.widget.sel').forEach(function(e){e.classList.remove('sel');});clearTimeout(G.selTimer);G.selId=null;}
});

/* ── INIT ── */
G.init();VP.reset();
Render.all();
Draw.init();BG.apply();Conn.render();
if('Notification' in window)Notification.requestPermission();

if(G.space.widgets.length===0){
  var VCX=2000,TOP=100;
  var n=addWidget('note');n.x=snap(VCX-260);n.y=TOP;n.width=240;n.height=220;
  n.content='Welcome to My Space 🌙\n\nPinch to zoom · drag to pan\nTap ✏️ to edit · + to add widgets';
  var cl=addWidget('clock');cl.x=snap(VCX+10);cl.y=TOP;cl.width=200;cl.height=130;cl.clkStyle='style-minimal';cl.clkTz='local';cl.clkLabel='';
  G.save();Render.all();
}
