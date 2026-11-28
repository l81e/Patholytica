/* ══════════════════════════════════════
 EMOJI MAP & HIGHLIGHT EFFECTS
══════════════════════════════════════ */
const EMOJI_MAP={
'🔍':'emo-magnify','❗':'emo-urgent','📌':'emo-pinned','🔥':'emo-fire','💎':'emo-diamond',
'🟡':'emo-yellow','🔵':'emo-blue','🟢':'emo-green','🟣':'emo-purple','🔴':'emo-red',
'⚫':'emo-dark','🧠':'emo-brain','📖':'emo-book','💡':'emo-idea','🎯':'emo-target',
'🧩':'emo-puzzle','🏷️':'emo-tag','🔬':'emo-micro','⚠️':'emo-warning','✅':'emo-check',
'❌':'emo-cross','⏳':'emo-hourglass','🔒':'emo-lock','🔓':'emo-unlock','⚡':'emo-lightning',
'🌊':'emo-wave','💫':'emo-float','🚀':'emo-rocket','🌟':'emo-star','✨':'emo-sparkle',
'🌈':'emo-rainbow','👑':'emo-crown','🪄':'emo-magic','❤️':'emo-heart','🧪':'emo-science',
};

const HIGHLIGHT_EFFECTS=[
{group:'Color'},
{label:'Yellow',emoji:'🟡',swatch:'#c7c7c7',cls:'emo-yellow'},
{label:'Red',emoji:'🔴',swatch:'#8e8e8e',cls:'emo-red'},
{label:'Green',emoji:'🟢',swatch:'#a0a0a0',cls:'emo-green'},
{label:'Blue',emoji:'🔵',swatch:'#9d9d9d',cls:'emo-blue'},
{label:'Purple',emoji:'🟣',swatch:'#acacac',cls:'emo-purple'},
{label:'Dark bg',emoji:'⚫',swatch:'#252525',cls:'emo-dark'},
{group:'Emphasis'},
{label:'Magnify',emoji:'🔍',swatch:'#f1f1f1',cls:'emo-magnify'},
{label:'Urgent',emoji:'❗',swatch:'#c7c7c7',cls:'emo-urgent'},
{label:'Pinned',emoji:'📌',swatch:'#acacac',cls:'emo-pinned'},
{label:'Fire',emoji:'🔥',swatch:'#858585',cls:'emo-fire'},
{label:'Diamond',emoji:'💎',swatch:'#9d9d9d',cls:'emo-diamond'},
{label:'Lightning',emoji:'⚡',swatch:'#c7c7c7',cls:'emo-lightning'},
{label:'Crown',emoji:'👑',swatch:'#acacac',cls:'emo-crown'},
{label:'Sparkle',emoji:'✨',swatch:'#dfdfdf',cls:'emo-sparkle'},
{label:'Star',emoji:'🌟',swatch:'#dfdfdf',cls:'emo-star'},
{group:'Academic'},
{label:'Brain',emoji:'🧠',swatch:'#9d9d9d',cls:'emo-brain'},
{label:'Book',emoji:'📖',swatch:'#bbbbbb',cls:'emo-book'},
{label:'Microscope',emoji:'🔬',swatch:'#acacac',cls:'emo-micro'},
{label:'Science',emoji:'🧪',swatch:'#a7a7a7',cls:'emo-science'},
{label:'Idea',emoji:'💡',swatch:'#c7c7c7',cls:'emo-idea'},
{label:'Target',emoji:'🎯',swatch:'#8e8e8e',cls:'emo-target'},
{label:'Puzzle',emoji:'🧩',swatch:'#acacac',cls:'emo-puzzle'},
{label:'Tag',emoji:'🏷️',swatch:'#acacac',cls:'emo-tag'},
{group:'Status'},
{label:'Check',emoji:'✅',swatch:'#a0a0a0',cls:'emo-check'},
{label:'Cross',emoji:'❌',swatch:'#8e8e8e',cls:'emo-cross'},
{label:'Warning',emoji:'⚠️',swatch:'#c7c7c7',cls:'emo-warning'},
{label:'Hourglass',emoji:'⏳',swatch:'#acacac',cls:'emo-hourglass'},
{label:'Lock',emoji:'🔒',swatch:'#818181',cls:'emo-lock'},
{label:'Unlock',emoji:'🔓',swatch:'#acacac',cls:'emo-unlock'},
{group:'Animated'},
{label:'Rainbow',emoji:'🌈',swatch:'#acacac',cls:'emo-rainbow'},
{label:'Magic',emoji:'🪄',swatch:'#d9d9d9',cls:'emo-magic'},
{label:'Rocket',emoji:'🚀',swatch:'#d6d6d6',cls:'emo-rocket'},
{label:'Wave',emoji:'🌊',swatch:'#9d9d9d',cls:'emo-wave'},
{label:'Float',emoji:'💫',swatch:'#acacac',cls:'emo-float'},
{label:'Heart',emoji:'❤️',swatch:'#8f8f8f',cls:'emo-heart'},
];

/* Build hl list — use touchend with scroll-detection to prevent accidental picks */
(function(){
const list=document.getElementById('hlList');
HIGHLIGHT_EFFECTS.forEach(ef=>{
  if(ef.group){
    const lbl=document.createElement('div');
    lbl.className='hl-group-label';lbl.textContent=ef.group;
    list.appendChild(lbl);
  } else {
    const btn=document.createElement('button');
    btn.className='hl-btn';
    btn.dataset.emoji=ef.emoji;
    btn.innerHTML=`<div class="hl-swatch" style="background:${ef.swatch};"></div>${ef.label}<span class="hl-preview ${ef.cls}">Sample text</span>`;

    // Track touch start position to distinguish tap from scroll
    let _touchStartY=0;
    let _touchMoved=false;

    btn.addEventListener('touchstart',e=>{
      _touchStartY=e.touches[0].clientY;
      _touchMoved=false;
    },{passive:true});

    btn.addEventListener('touchmove',e=>{
      if(Math.abs(e.touches[0].clientY-_touchStartY)>6){
        _touchMoved=true;
      }
    },{passive:true});

    btn.addEventListener('touchend',e=>{
      if(_touchMoved)return; // was scrolling, ignore
      e.preventDefault();
      applyHighlight(ef.emoji);
    },{passive:false});

    // Mouse fallback
    btn.addEventListener('click',()=>applyHighlight(ef.emoji));

    list.appendChild(btn);
  }
});
})();

/* ══════════════════════════════════════
 EMOJI RENDERING FOR DISPLAY
══════════════════════════════════════ */
function escHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

function buildEmojiPattern(){
const keys=Object.keys(EMOJI_MAP).sort((a,b)=>b.length-a.length);
const escaped=keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
return new RegExp(`(${escaped})([\\s\\S]*?)\\1`,'gu');
}

function renderEmojiPreview(text){
const re=buildEmojiPattern();
let result='',lastIndex=0,match;
while((match=re.exec(text))!==null){
  result+=escHtml(text.slice(lastIndex,match.index));
  const cls=EMOJI_MAP[match[1]];
  result+=`<span class="${cls}">${renderEmojiPreview(match[2])}</span>`;
  lastIndex=re.lastIndex;
}
result+=escHtml(text.slice(lastIndex));
return result;
}

/* ══════════════════════════════════════
 BLOCK STATE
══════════════════════════════════════ */
let mode='article';
let blocks=[];
let selectedLibraryId=null;
let _hlTargetBlkId=null;
let _hlSavedSel=null;

/* ══════════════════════════════════════
 HELPERS
══════════════════════════════════════ */
function goBack(){if(document.referrer&&document.referrer.includes(location.host))history.back();else location.href='index.html';}
function autoResize(el){el.style.height='auto';el.style.height=el.scrollHeight+'px';}
function showToast(msg,type='success'){const t=document.getElementById('toast');t.textContent=msg;t.className='toast '+type+' show';clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),3000);}
function showYtBar(){document.getElementById('ytInputBar').classList.add('show');setTimeout(()=>document.getElementById('ytUrlInput').focus(),100);}
function hideYtBar(){document.getElementById('ytInputBar').classList.remove('show');document.getElementById('ytUrlInput').value='';}
function extractYtId(url){const m=url.match(/(?:youtu\.be\/|v=|\/v\/|embed\/|shorts\/)([A-Za-z0-9_\-]{11})/);return m?m[1]:null;}
const letters=['A','B','C','D','E','F'];

/* ══════════════════════════════════════
 MODE
══════════════════════════════════════ */
function switchMode(m){
mode=m;
document.getElementById('articleMode').style.display=m==='article'?'block':'none';
document.getElementById('mcqMode').style.display=m==='mcq'?'block':'none';
document.getElementById('btnModeArticle').classList.toggle('active',m==='article');
document.getElementById('btnModeMCQ').classList.toggle('active',m==='mcq');
document.getElementById('hdrTitle').textContent=m==='article'?'New Article':'New MCQ';
document.getElementById('bottomToolbar').style.display=m==='article'?'flex':'none';
if(m==='mcq'&&document.querySelectorAll('.mcq-opt-row').length===0){
  addMCQOption();addMCQOption();addMCQOption();addMCQOption();
  document.querySelectorAll('.mcq-opt-row')[0]?.classList.add('correct-opt');
}
syncLibLabel();
}

/* ══════════════════════════════════════
 BLOCK RENDERING
══════════════════════════════════════ */
function genId(){return'blk_'+Date.now()+'_'+Math.random().toString(36).slice(2);}

function addTextBlock(text=''){
const id=genId();
blocks.push({id,type:'text',text});
renderBlocks();
requestAnimationFrame(()=>{
  const el=document.querySelector(`[data-blk="${id}"] .text-block-textarea`);
  if(el){activateTextEdit(id,el);}
});
}

function addImageBlock(dataUrl,name){blocks.push({id:genId(),type:'image',dataUrl,name,caption:''});renderBlocks();}
function addAudioBlock(dataUrl,name){blocks.push({id:genId(),type:'audio',dataUrl,name,caption:''});renderBlocks();}
function addYouTubeBlockData(ytId){blocks.push({id:genId(),type:'youtube',ytId,url:`https://www.youtube.com/embed/${ytId}`,caption:''});renderBlocks();}
function removeBlock(id){blocks=blocks.filter(b=>b.id!==id);renderBlocks();}
function moveBlockUp(id){const i=blocks.findIndex(b=>b.id===id);if(i>0){[blocks[i-1],blocks[i]]=[blocks[i],blocks[i-1]];renderBlocks();}}
function moveBlockDown(id){const i=blocks.findIndex(b=>b.id===id);if(i<blocks.length-1){[blocks[i],blocks[i+1]]=[blocks[i+1],blocks[i]];renderBlocks();}}

function renderBlocks(){
const wrap=document.getElementById('blocksWrap');
document.querySelectorAll('.text-block-textarea').forEach(ta=>{
  const row=ta.closest('[data-blk]');if(!row)return;
  const blk=blocks.find(b=>b.id===row.getAttribute('data-blk'));
  if(blk&&blk.type==='text')blk.text=ta.value;
});
wrap.innerHTML='';
if(blocks.length===0){addTextBlock('');return;}
blocks.forEach((blk,idx)=>{
  const row=document.createElement('div');
  row.className='block-row';
  row.dataset.blkrow=blk.id;

  const handleCol=document.createElement('div');
  handleCol.className='block-handle-col';
  if(idx>0){
    const upBtn=document.createElement('button');
    upBtn.className='move-btn';upBtn.title='Move up';
    upBtn.innerHTML='<i class="fas fa-chevron-up"></i>';
    upBtn.onclick=()=>moveBlockUp(blk.id);
    handleCol.appendChild(upBtn);
  }
  if(idx<blocks.length-1){
    const dnBtn=document.createElement('button');
    dnBtn.className='move-btn';dnBtn.title='Move down';
    dnBtn.innerHTML='<i class="fas fa-chevron-down"></i>';
    dnBtn.onclick=()=>moveBlockDown(blk.id);
    handleCol.appendChild(dnBtn);
  }

  const content=document.createElement('div');
  content.className='block-content';
  content.setAttribute('data-blk',blk.id);

  if(blk.type==='text'){
    const container=document.createElement('div');
    container.className='text-block-container';

    const display=document.createElement('div');
    display.className='text-block-display';
    display.setAttribute('data-placeholder','Write here…');
    display.setAttribute('data-blk-display',blk.id);
    if(blk.text){display.innerHTML=renderEmojiPreview(blk.text);}
    display.addEventListener('click',()=>activateTextEdit(blk.id,ta));
    display.addEventListener('touchend',e=>{if(!window._hlPending)activateTextEdit(blk.id,ta);});

    const ta=document.createElement('textarea');
    ta.className='text-block-textarea';
    ta.placeholder='Write here…';
    ta.value=blk.text||'';
    ta.rows=1;
    ta.setAttribute('data-blk-ta',blk.id);

    ta.addEventListener('input',function(){
      blk.text=this.value;
      // Re-measure height properly
      this.style.height='auto';
      this.style.height=this.scrollHeight+'px';
      const disp=document.querySelector(`[data-blk-display="${blk.id}"]`);
      if(disp)disp.innerHTML=blk.text?renderEmojiPreview(blk.text):'';
    });

    ta.addEventListener('blur',()=>{
      blk.text=ta.value;
      ta.classList.remove('editing');
      display.classList.remove('hidden');
      display.innerHTML=blk.text?renderEmojiPreview(blk.text):'';
    });

    let hlPressTimer;
    display.addEventListener('touchstart',e=>{
      hlPressTimer=setTimeout(()=>{
        window._hlPending=true;
        activateTextEdit(blk.id,ta);
        setTimeout(()=>{
          ta.focus();ta.select();
          _hlTargetBlkId=blk.id;
          _hlSavedSel={start:0,end:ta.value.length};
          openHlSheet();
          setTimeout(()=>{window._hlPending=false;},300);
        },200);
      },600);
    },{passive:true});
    display.addEventListener('touchend',()=>clearTimeout(hlPressTimer));
    display.addEventListener('touchmove',()=>clearTimeout(hlPressTimer));

    ta.addEventListener('mouseup',()=>checkTaSelection(blk.id,ta));
    ta.addEventListener('keyup',()=>checkTaSelection(blk.id,ta));
    ta.addEventListener('touchend',()=>{setTimeout(()=>checkTaSelection(blk.id,ta),200);});

    container.appendChild(display);
    container.appendChild(ta);
    content.appendChild(container);

    // Initial height after append
    requestAnimationFrame(()=>{
      ta.style.height='auto';
      ta.style.height=ta.scrollHeight+'px';
    });

  } else if(blk.type==='image'){
    const wrap2=document.createElement('div');wrap2.className='image-block-wrap';
    const img=document.createElement('img');img.src=blk.dataUrl||blk.url||'';img.alt=blk.name||'';img.crossOrigin='anonymous';
    wrap2.appendChild(img);
    const cap=document.createElement('input');cap.className='image-caption-input';cap.placeholder='Add a caption…';cap.value=blk.caption||'';cap.oninput=function(){blk.caption=this.value;};
    wrap2.appendChild(cap);
    content.appendChild(wrap2);
  } else if(blk.type==='youtube'){
    const ytWrap=document.createElement('div');ytWrap.className='yt-block-wrap';
    const ytId=blk.ytId;
    const lbl=document.createElement('div');lbl.className='yt-block-label';
    lbl.innerHTML=`<i class="fab fa-youtube"></i><span>youtube.com/watch?v=${ytId}</span>${ytId?`<a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener">Watch</a>`:''}`;
    ytWrap.appendChild(lbl);
    const iframe=document.createElement('iframe');iframe.src=blk.url;iframe.title='YouTube';iframe.allow='accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture';iframe.allowFullscreen=true;
    ytWrap.appendChild(iframe);
    const cap=document.createElement('input');cap.className='yt-caption-input';cap.placeholder='Add a caption…';cap.value=blk.caption||'';cap.oninput=function(){blk.caption=this.value;};
    ytWrap.appendChild(cap);
    content.appendChild(ytWrap);
  } else if(blk.type==='audio'){
    const audioWrap=document.createElement('div');audioWrap.className='audio-block-wrap';
    const audioId='aud_'+blk.id.replace(/[^a-z0-9]/gi,'');
    const bars=Array(15).fill(0).map(()=>`<div class="waveform-bar" style="height:${Math.random()*60+20}%"></div>`).join('');
    audioWrap.innerHTML=`
      <div class="custom-audio-player">
        <button class="play-btn" onclick="toggleAudio(this,'${audioId}')"><i class="fas fa-play"></i></button>
        <div class="audio-info">
          <div class="audio-title-txt">${escHtml(blk.name||'Audio')}</div>
          <div class="waveform-container" onclick="seekAudio(event,this,'${audioId}')">
            <div class="waveform-progress"></div>
            <div class="waveform-bars">${bars}</div>
          </div>
          <div class="audio-time"><span class="current-time">0:00</span><span class="duration">0:00</span></div>
        </div>
        <audio id="${audioId}" src="${blk.dataUrl||blk.url||''}" style="display:none;"></audio>
      </div>
      <input class="audio-caption-input" placeholder="Add a caption…" value="${escHtml(blk.caption||'')}" oninput="updateBlkCaption('${blk.id}',this.value)">`;
    setTimeout(()=>{const audio=document.getElementById(audioId);if(audio){audio.addEventListener('loadedmetadata',()=>{const dur=Math.floor(audio.duration);const d=audio.closest('.custom-audio-player')?.querySelector('.duration');if(d)d.textContent=`${Math.floor(dur/60)}:${(dur%60).toString().padStart(2,'0')}`;});}},100);
    content.appendChild(audioWrap);
  }

  const actCol=document.createElement('div');actCol.className='block-actions-col';
  const delBtn=document.createElement('button');delBtn.className='blk-act del';delBtn.title='Delete';delBtn.innerHTML='<i class="fas fa-trash"></i>';delBtn.onclick=()=>removeBlock(blk.id);
  actCol.appendChild(delBtn);
  if(blk.type==='text'){
    const hlBtn=document.createElement('button');hlBtn.className='blk-act';hlBtn.title='Highlight selected text';hlBtn.innerHTML='<i class="fas fa-highlighter"></i>';
    hlBtn.addEventListener('click',()=>{
      const ta=document.querySelector(`[data-blk-ta="${blk.id}"]`);
      if(!ta){showToast('Tap text first','error');return;}
      const s=ta.selectionStart,e=ta.selectionEnd;
      if(s===e){showToast('Select text first','error');return;}
      _hlTargetBlkId=blk.id;_hlSavedSel={start:s,end:e};
      openHlSheet();
    });
    hlBtn.addEventListener('touchend',e2=>{
      e2.preventDefault();
      const ta=document.querySelector(`[data-blk-ta="${blk.id}"]`);
      if(!ta){showToast('Tap text to edit first','error');return;}
      const s=ta.selectionStart,en=ta.selectionEnd;
      if(s===en){showToast('Select text first','error');return;}
      _hlTargetBlkId=blk.id;_hlSavedSel={start:s,end:en};
      openHlSheet();
    },{passive:false});
    actCol.appendChild(hlBtn);
  }

  row.appendChild(handleCol);
  row.appendChild(content);
  row.appendChild(actCol);
  wrap.appendChild(row);
});
}

function activateTextEdit(blkId,ta){
const disp=document.querySelector(`[data-blk-display="${blkId}"]`);
if(!disp)return;
disp.classList.add('hidden');
ta.classList.add('editing');
// Ensure height is correct before focusing
ta.style.height='auto';
ta.style.height=ta.scrollHeight+'px';
ta.focus();
ta.setSelectionRange(ta.value.length,ta.value.length);
}

function checkTaSelection(blkId,ta){
const s=ta.selectionStart,e=ta.selectionEnd;
if(s!==e){_hlTargetBlkId=blkId;_hlSavedSel={start:s,end:e};}
}

function updateBlkCaption(id,val){const b=blocks.find(x=>x.id===id);if(b)b.caption=val;}

/* ══════════════════════════════════════
 HIGHLIGHT SHEET
 Overlay tap-to-close only fires if touch didn't scroll
══════════════════════════════════════ */
window._hlPending=false;

function openHlSheet(){
document.getElementById('hlSheetOverlay').classList.add('show');
}
function closeHlSheet(){
document.getElementById('hlSheetOverlay').classList.remove('show');
}

// Tap overlay (outside sheet) to close — with scroll guard
(function(){
const overlay=document.getElementById('hlSheetOverlay');
const sheet=document.getElementById('hlSheet');
let _ots=0,_otm=false;
overlay.addEventListener('touchstart',e=>{_ots=e.touches[0].clientY;_otm=false;},{passive:true});
overlay.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientY-_ots)>6)_otm=true;},{passive:true});
overlay.addEventListener('touchend',e=>{
  if(_otm)return;
  if(!sheet.contains(e.target))closeHlSheet();
});
overlay.addEventListener('click',e=>{if(!sheet.contains(e.target))closeHlSheet();});
})();

function applyHighlight(emoji){
closeHlSheet();
if(!_hlTargetBlkId||!_hlSavedSel)return;
const blk=blocks.find(b=>b.id===_hlTargetBlkId);
const ta=document.querySelector(`[data-blk-ta="${_hlTargetBlkId}"]`);
if(!blk||!ta)return;
const {start,end}=_hlSavedSel;
const val=ta.value;
const selected=val.slice(start,end);
const wrapped=`${emoji}${selected}${emoji}`;
const newVal=val.slice(0,start)+wrapped+val.slice(end);
ta.value=newVal;blk.text=newVal;
ta.style.height='auto';ta.style.height=ta.scrollHeight+'px';
const disp=document.querySelector(`[data-blk-display="${_hlTargetBlkId}"]`);
if(disp)disp.innerHTML=renderEmojiPreview(newVal);
_hlSavedSel=null;_hlTargetBlkId=null;
}

/* ══════════════════════════════════════
 MEDIA HANDLERS
══════════════════════════════════════ */
function handleImage(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=ev=>addImageBlock(ev.target.result,f.name);r.readAsDataURL(f);e.target.value='';}
function handleAudio(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=ev=>addAudioBlock(ev.target.result,f.name);r.readAsDataURL(f);e.target.value='';}
function addYouTubeBlock(){const url=document.getElementById('ytUrlInput').value.trim();if(!url)return;const id=extractYtId(url);if(!id){showToast('Invalid YouTube URL','error');return;}addYouTubeBlockData(id);hideYtBar();}

/* ══════════════════════════════════════
 AUDIO PLAYER
══════════════════════════════════════ */
window.toggleAudio=function(btn,audioId){
const player=btn.closest('.custom-audio-player'),audio=document.getElementById(audioId),icon=btn.querySelector('i');
if(!audio)return;
if(audio.paused){audio.play();icon.className='fas fa-pause';audio.ontimeupdate=function(){const p=(audio.currentTime/audio.duration)*100;const pr=player.querySelector('.waveform-progress');if(pr)pr.style.width=p+'%';const ct=player.querySelector('.current-time');if(ct){const m=Math.floor(audio.currentTime/60),s=Math.floor(audio.currentTime%60);ct.textContent=`${m}:${s.toString().padStart(2,'0')}`;}};audio.onended=function(){icon.className='fas fa-play';const pr=player.querySelector('.waveform-progress');if(pr)pr.style.width='0%';const ct=player.querySelector('.current-time');if(ct)ct.textContent='0:00';};}else{audio.pause();icon.className='fas fa-play';}
};
window.seekAudio=function(event,container,audioId){const audio=document.getElementById(audioId);if(!audio||!audio.duration)return;const rect=container.getBoundingClientRect();audio.currentTime=((event.clientX-rect.left)/rect.width)*audio.duration;};

/* ══════════════════════════════════════
 MCQ
══════════════════════════════════════ */
function addMCQOption(label='',correct=false){
const wrap=document.getElementById('mcqOptionsWrap');
const i=wrap.children.length;if(i>=6)return;
const row=document.createElement('div');row.className='mcq-opt-row'+(correct?' correct-opt':'');
row.innerHTML=`<div class="mcq-opt-letter">${letters[i]||i+1}</div><input class="mcq-opt-input" placeholder="Option ${letters[i]||i+1}…" value="${escHtml(label)}"><button class="mcq-mark-correct" onclick="markCorrect(this)"><i class="fas fa-check"></i></button><button class="mcq-opt-del" onclick="removeMCQOpt(this)"><i class="fas fa-times"></i></button>`;
wrap.appendChild(row);
}
function markCorrect(btn){document.querySelectorAll('.mcq-opt-row').forEach(r=>r.classList.remove('correct-opt'));btn.closest('.mcq-opt-row').classList.add('correct-opt');}
function removeMCQOpt(btn){const wrap=document.getElementById('mcqOptionsWrap');if(wrap.children.length<=2)return;btn.closest('.mcq-opt-row').remove();[...wrap.children].forEach((r,i)=>{r.querySelector('.mcq-opt-letter').textContent=letters[i]||i+1;r.querySelector('.mcq-opt-input').placeholder=`Option ${letters[i]||i+1}…`;});}

/* ══════════════════════════════════════
 LIBRARY
══════════════════════════════════════ */
function openLibSheet(){document.getElementById('libSheet').classList.add('show');}
function closeLibSheet(){document.getElementById('libSheet').classList.remove('show');}
document.getElementById('libSheet').addEventListener('click',e=>{if(e.target===e.currentTarget)closeLibSheet();});

function selectLibrary(id,name){
selectedLibraryId=id;syncLibLabel();
document.querySelectorAll('#libSheetBody .lib-opt').forEach(o=>o.classList.remove('selected'));
if(id===null)document.querySelector('#libSheetBody .lib-opt')?.classList.add('selected');
else document.querySelector(`#libSheetBody .lib-opt[data-lib-id="${id}"]`)?.classList.add('selected');
closeLibSheet();
}
function syncLibLabel(){
const name=selectedLibraryId?
  (document.querySelector(`#libSheetBody .lib-opt[data-lib-id="${selectedLibraryId}"] .lib-opt-name`)?.textContent||'Library')
  :'None';
document.getElementById('libRowVal').textContent=name;
document.getElementById('libRowValMCQ').textContent=name;
}

/* ══════════════════════════════════════
 EDIT EXISTING
══════════════════════════════════════ */
window._editingArticleId=null;
function openEditSheet(){document.getElementById('editSheet').classList.add('show');loadUserArticlesForEdit();}
function closeEditSheet(){document.getElementById('editSheet').classList.remove('show');}
document.getElementById('editSheet').addEventListener('click',e=>{if(e.target===e.currentTarget)closeEditSheet();});

async function loadUserArticlesForEdit(){
if(!window._supabase||!window._currentUser)return;
const body=document.getElementById('editSheetBody');
body.innerHTML=`<div style="display:flex;align-items:center;gap:10px;padding:20px;color:var(--sub);font-size:12px;"><div class="spinner"></div> Loading…</div>`;
const{data,error}=await window._supabase.from('articles').select('*').eq('firebase_user_id',window._currentUser.uid).order('created_at',{ascending:false});
if(error||!data||!data.length){body.innerHTML=`<div style="text-align:center;padding:30px;color:var(--sub);font-size:12px;">No articles found</div>`;return;}
body.innerHTML='';
data.forEach(a=>{
  const isMcq=a.content&&a.content.trimStart().startsWith('❔');
  const item=document.createElement('div');item.className='edit-art-item';
  item.innerHTML=`${isMcq?'<span class="edit-art-mcq">MCQ</span>':''}<div style="flex:1;min-width:0;"><div class="edit-art-title">${escHtml(a.title||'Untitled')}</div><div class="edit-art-meta">${new Date(a.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</div></div><i class="fas fa-chevron-right" style="color:var(--sub);font-size:11px;flex-shrink:0;"></i>`;
  item.onclick=()=>loadForEdit(a);
  body.appendChild(item);
});
}

async function loadForEdit(a){
closeEditSheet();
window._editingArticleId=a.id;
document.getElementById('hdrTitle').textContent='Edit';
document.getElementById('publishBtn').textContent='Save';
const isMcq=a.content&&a.content.trimStart().startsWith('❔');
if(isMcq){
  switchMode('mcq');
  const lines=a.content.trim().split('\n').map(l=>l.trim()).filter(Boolean);
  document.getElementById('mcqQuestion').value=lines[0].replace(/^❔/,'').trim();
  autoResize(document.getElementById('mcqQuestion'));
  document.getElementById('mcqOptionsWrap').innerHTML='';
  lines.slice(1).forEach(line=>{
    const correct=line.startsWith('✅');
    addMCQOption(line.replace(/^✅/,'').trim(),correct);
  });
} else {
  switchMode('article');
  document.getElementById('titleInput').value=a.title||'';
  autoResize(document.getElementById('titleInput'));
  blocks=[];
  if(a.content){
    const paragraphs=a.content.split('\n\n').filter(p=>p.trim());
    let mediaRows=[];
    if(window._supabase){
      const{data:med}=await window._supabase.from('media').select('*').eq('article_id',a.id).order('display_order',{ascending:true});
      mediaRows=med||[];
    }
    paragraphs.forEach((p,i)=>{
      blocks.push({id:genId(),type:'text',text:p.trim()});
      mediaRows.filter(m=>m.display_order===i).forEach(m=>{
        const bid=genId();
        if(m.type==='image')blocks.push({id:bid,type:'image',dataUrl:m.url,url:m.url,name:m.caption||'Image',caption:m.caption||''});
        else if(m.type==='youtube'){const ytId=m.url.match(/embed\/([A-Za-z0-9_\-]{11})/)?.[1]||'';blocks.push({id:bid,type:'youtube',ytId,url:m.url,caption:m.caption||''});}
        else if(m.type==='audio')blocks.push({id:bid,type:'audio',dataUrl:m.url,url:m.url,name:m.caption||'Audio',caption:m.caption||''});
      });
    });
    mediaRows.filter(m=>m.display_order>=paragraphs.length).forEach(m=>{
      const bid=genId();
      if(m.type==='image')blocks.push({id:bid,type:'image',dataUrl:m.url,url:m.url,name:m.caption||'Image',caption:m.caption||''});
      else if(m.type==='youtube'){const ytId=m.url.match(/embed\/([A-Za-z0-9_\-]{11})/)?.[1]||'';blocks.push({id:bid,type:'youtube',ytId,url:m.url,caption:m.caption||''});}
      else if(m.type==='audio')blocks.push({id:bid,type:'audio',dataUrl:m.url,url:m.url,name:m.caption||'Audio',caption:m.caption||''});
    });
  }
  renderBlocks();
}
}

/* ══════════════════════════════════════
 PUBLISH
══════════════════════════════════════ */
window.publishContent=async function(){
if(!window._currentUser){showToast('Not logged in','error');return;}
const btn=document.getElementById('publishBtn');
const isEditing=!!window._editingArticleId;
document.querySelectorAll('.text-block-textarea').forEach(ta=>{
  const blk=blocks.find(b=>b.id===ta.getAttribute('data-blk-ta'));
  if(blk)blk.text=ta.value;
});
if(mode==='article'){
  const title=document.getElementById('titleInput').value.trim();
  if(!title){showToast('Title required','error');return;}
  const textBlocks=blocks.filter(b=>b.type==='text');
  const content=textBlocks.map(b=>(b.text||'').trim()).filter(Boolean).join('\n\n');
  if(!content){showToast('Add some content','error');return;}
    btn.disabled=true;btn.innerHTML='<div class="spinner"></div>';
  try{
    await window._ensureSupabaseAuth();
    let artId;
    if(isEditing){
      const{error}=await window._supabase.rpc('update_article_owned',{p_article_id:window._editingArticleId,p_firebase_uid:window._currentUser.uid,p_title:title,p_content:content});
      if(error)throw error;
      artId=window._editingArticleId;
      await window._supabase.rpc('delete_media_owned',{p_article_id:artId,p_firebase_uid:window._currentUser.uid});
    } else {
      const{data:art,error}=await window._supabase.rpc('insert_article',{p_firebase_uid:window._currentUser.uid,p_title:title,p_content:content});
      if(error)throw error;artId=art.id;
    }
    const mediaBlocks=blocks.filter(b=>b.type!=='text');
if(mediaBlocks.length>0){
  let lastTextIdx=0;const textIdxMap={};let tc=0;
  blocks.forEach(b=>{if(b.type==='text'){textIdxMap[b.id]=tc++;}});
  const inserts=[];
  for(const b of blocks){
    if(b.type==='text'){lastTextIdx=textIdxMap[b.id]??lastTextIdx;continue;}
    let mediaUrl=b.url||'';
    if(b.dataUrl&&b.dataUrl.startsWith('data:')){
      try{
        const res=await fetch(b.dataUrl);
        const blob=await res.blob();
        const ext=b.type==='audio'?'mp3':b.type==='image'?'jpg':'bin';
        const path=`${artId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
        const{error:upErr}=await window._supabase.storage.from('article-media').upload(path,blob,{contentType:blob.type,upsert:true});
        if(upErr)throw upErr;
        const{data:{publicUrl}}=window._supabase.storage.from('article-media').getPublicUrl(path);
        mediaUrl=publicUrl;
      }catch(upEx){console.error('[media upload]',upEx);mediaUrl='';}
    }
    if(mediaUrl)inserts.push({article_id:artId,type:b.type,url:mediaUrl,caption:b.caption||null,display_order:lastTextIdx});
  }
  if(inserts.length){
    for(const ins of inserts){
      await window._supabase.rpc('insert_media_owned',{p_article_id:ins.article_id,p_firebase_uid:window._currentUser.uid,p_type:ins.type,p_url:ins.url,p_caption:ins.caption,p_display_order:ins.display_order});
    }
  }
}
    if(!isEditing&&selectedLibraryId){await window._supabase.rpc('insert_playlist_item_owned',{p_playlist_id:selectedLibraryId,p_firebase_uid:window._currentUser.uid,p_article_id:artId});}
    showToast(isEditing?'Saved!':'Published!','success');
    setTimeout(()=>location.href=`https://patholytica.com/dailyfeed.html?article=${artId}`,1000);
  }catch(e){showToast('Error: '+e.message,'error');btn.disabled=false;btn.innerHTML=isEditing?'Save':'Publish';}
} else {
  const question=document.getElementById('mcqQuestion').value.trim();
  if(!question){showToast('Question required','error');return;}
  const rows=[...document.querySelectorAll('.mcq-opt-row')];
  if(rows.length<2){showToast('Need at least 2 options','error');return;}
  if(!rows.some(r=>r.classList.contains('correct-opt'))){showToast('Mark one correct answer','error');return;}
  const content=['❔'+question,...rows.map(r=>{const inp=r.querySelector('.mcq-opt-input').value.trim();return r.classList.contains('correct-opt')?'✅'+inp:inp;})].join('\n');
  btn.disabled=true;btn.innerHTML='<div class="spinner"></div>';
  try{
    await window._ensureSupabaseAuth();
    let artId;
    if(isEditing){const{error}=await window._supabase.rpc('update_article_owned',{p_article_id:window._editingArticleId,p_firebase_uid:window._currentUser.uid,p_title:question,p_content:content});if(error)throw error;artId=window._editingArticleId;}
    else{const{data:art,error}=await window._supabase.rpc('insert_article',{p_firebase_uid:window._currentUser.uid,p_title:question,p_content:content});if(error)throw error;artId=art?.id??art;if(selectedLibraryId)await window._supabase.rpc('insert_playlist_item_owned',{p_playlist_id:selectedLibraryId,p_firebase_uid:window._currentUser.uid,p_article_id:artId});}
    console.log('[publish] artId:',artId);
    showToast(isEditing?'Saved!':'Published!','success');
    setTimeout(()=>location.href=`https://patholytica.com/dailyfeed.html?article=${artId}`,1000);
  }catch(e){showToast('Error: '+e.message,'error');btn.disabled=false;btn.innerHTML=isEditing?'Save':'Publish';}
}
};

/* init */
renderBlocks();
