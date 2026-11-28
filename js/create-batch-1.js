/* ══════════════════════════════════════
 EMOJI MAP & HIGHLIGHT EFFECTS  (identical to create.html)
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
{label:'Yellow',emoji:'🟡',swatch:'#e8c86a',cls:'emo-yellow'},
{label:'Red',emoji:'🔴',swatch:'#c97a5a',cls:'emo-red'},
{label:'Green',emoji:'🟢',swatch:'#7ab88a',cls:'emo-green'},
{label:'Blue',emoji:'🔵',swatch:'#8aa0c0',cls:'emo-blue'},
{label:'Purple',emoji:'🟣',swatch:'#c8a96e',cls:'emo-purple'},
{label:'Dark bg',emoji:'⚫',swatch:'#2a2518',cls:'emo-dark'},
{group:'Emphasis'},
{label:'Magnify',emoji:'🔍',swatch:'#f5f0e8',cls:'emo-magnify'},
{label:'Urgent',emoji:'❗',swatch:'#e8c86a',cls:'emo-urgent'},
{label:'Pinned',emoji:'📌',swatch:'#c8a96e',cls:'emo-pinned'},
{label:'Fire',emoji:'🔥',swatch:'#c87040',cls:'emo-fire'},
{label:'Diamond',emoji:'💎',swatch:'#8aa0c0',cls:'emo-diamond'},
{label:'Lightning',emoji:'⚡',swatch:'#e8c86a',cls:'emo-lightning'},
{label:'Crown',emoji:'👑',swatch:'#c8a96e',cls:'emo-crown'},
{label:'Sparkle',emoji:'✨',swatch:'#f0e0b0',cls:'emo-sparkle'},
{label:'Star',emoji:'🌟',swatch:'#f0e0b0',cls:'emo-star'},
{group:'Academic'},
{label:'Brain',emoji:'🧠',swatch:'#8aa0c0',cls:'emo-brain'},
{label:'Book',emoji:'📖',swatch:'#d4b88a',cls:'emo-book'},
{label:'Microscope',emoji:'🔬',swatch:'#c8a96e',cls:'emo-micro'},
{label:'Science',emoji:'🧪',swatch:'#b8a878',cls:'emo-science'},
{label:'Idea',emoji:'💡',swatch:'#e8c86a',cls:'emo-idea'},
{label:'Target',emoji:'🎯',swatch:'#c97a5a',cls:'emo-target'},
{label:'Puzzle',emoji:'🧩',swatch:'#c8a96e',cls:'emo-puzzle'},
{label:'Tag',emoji:'🏷️',swatch:'#c8a96e',cls:'emo-tag'},
{group:'Status'},
{label:'Check',emoji:'✅',swatch:'#7ab88a',cls:'emo-check'},
{label:'Cross',emoji:'❌',swatch:'#c97a5a',cls:'emo-cross'},
{label:'Warning',emoji:'⚠️',swatch:'#e8c86a',cls:'emo-warning'},
{label:'Hourglass',emoji:'⏳',swatch:'#c8a96e',cls:'emo-hourglass'},
{label:'Lock',emoji:'🔒',swatch:'#8a8070',cls:'emo-lock'},
{label:'Unlock',emoji:'🔓',swatch:'#c8a96e',cls:'emo-unlock'},
{group:'Animated'},
{label:'Rainbow',emoji:'🌈',swatch:'#c8a96e',cls:'emo-rainbow'},
{label:'Magic',emoji:'🪄',swatch:'#f0d8a0',cls:'emo-magic'},
{label:'Rocket',emoji:'🚀',swatch:'#e8d8a0',cls:'emo-rocket'},
{label:'Wave',emoji:'🌊',swatch:'#8aa0c0',cls:'emo-wave'},
{label:'Float',emoji:'💫',swatch:'#c8a96e',cls:'emo-float'},
{label:'Heart',emoji:'❤️',swatch:'#c87a6a',cls:'emo-heart'},
];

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
    let _touchStartY=0,_touchMoved=false;
    btn.addEventListener('touchstart',e=>{_touchStartY=e.touches[0].clientY;_touchMoved=false;},{passive:true});
    btn.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientY-_touchStartY)>6)_touchMoved=true;},{passive:true});
    btn.addEventListener('touchend',e=>{if(_touchMoved)return;e.preventDefault();applyHighlight(ef.emoji);},{passive:false});
    btn.addEventListener('click',()=>applyHighlight(ef.emoji));
    list.appendChild(btn);
  }
});
})();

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
 CARD STATE
 Each card: {id, type:'article'|'mcq',
   // article:
   title, blocks:[{id,type:'text'|'image'|'audio'|'youtube', ...}],
   // mcq:
   question, options:[{label,correct}]
 }
══════════════════════════════════════ */
let cards=[];
let activeIdx=0;
const letters=['A','B','C','D','E','F'];

function genId(prefix){return prefix+'_'+Date.now()+'_'+Math.random().toString(36).slice(2);}

function newArticleCard(){
  return{id:genId('card'),type:'article',title:'',blocks:[{id:genId('blk'),type:'text',text:''}]};
}
function newMcqCard(){
  return{id:genId('card'),type:'mcq',question:'',options:[
    {label:'',correct:true},{label:'',correct:false},{label:'',correct:false},{label:'',correct:false}
  ]};
}

function activeCard(){return cards[activeIdx];}

/* ══════════════════════════════════════
 INIT
══════════════════════════════════════ */
function initCards(){
  cards=[newArticleCard()];
  activeIdx=0;
  renderAll();
}

/* ══════════════════════════════════════
 NAV
══════════════════════════════════════ */
function goPrev(){if(activeIdx>0){commitActiveTextBlocks();activeIdx--;renderAll();}}
function goNext(){if(activeIdx<cards.length-1){commitActiveTextBlocks();activeIdx++;renderAll();}}
function jumpTo(i){if(i===activeIdx)return;commitActiveTextBlocks();activeIdx=i;renderAll();}

function addCard(type){
  commitActiveTextBlocks();
  cards.push(type==='mcq'?newMcqCard():newArticleCard());
  activeIdx=cards.length-1;
  renderAll();
}

function deleteCard(idx){
  if(cards.length<=1){showToast('Keep at least one card','warning');return;}
  cards.splice(idx,1);
  if(activeIdx>=cards.length)activeIdx=cards.length-1;
  else if(idx<activeIdx)activeIdx--;
  renderAll();
}

function commitActiveTextBlocks(){
  document.querySelectorAll('.text-block-textarea').forEach(ta=>{
    const row=ta.closest('[data-blk]');if(!row)return;
    const c=activeCard();if(!c||c.type!=='article')return;
    const blk=c.blocks.find(b=>b.id===row.getAttribute('data-blk'));
    if(blk&&blk.type==='text')blk.text=ta.value;
  });
  const c=activeCard();
  if(c&&c.type==='article'){
    const ti=document.getElementById('titleInput_'+c.id);
    if(ti)c.title=ti.value;
  }
  if(c&&c.type==='mcq'){
    const qi=document.getElementById('mcqQuestion_'+c.id);
    if(qi)c.question=qi.value;
    document.querySelectorAll(`[data-mcq-card="${c.id}"] .mcq-opt-input`).forEach((inp,i)=>{
      if(c.options[i])c.options[i].label=inp.value;
    });
  }
}

/* ══════════════════════════════════════
 VALIDATION
══════════════════════════════════════ */
function cardIsValid(c){
  if(c.type==='article'){
    const hasTitle=!!(c.title&&c.title.trim());
    const hasContent=c.blocks.some(b=>b.type==='text'&&b.text&&b.text.trim());
    return hasTitle&&hasContent;
  } else {
    const hasQ=!!(c.question&&c.question.trim());
    const filled=c.options.filter(o=>o.label&&o.label.trim());
    const hasCorrect=c.options.some(o=>o.correct&&o.label&&o.label.trim());
    return hasQ&&filled.length>=2&&hasCorrect;
  }
}

/* ══════════════════════════════════════
 TOP-LEVEL RENDER
══════════════════════════════════════ */
function renderAll(){
  renderNav();
  renderCardViewport();
  syncToolbarVisibility();
  syncGlobalButtons();
}

function renderNav(){
  document.getElementById('navCount').innerHTML=`<b>${activeIdx+1}</b>/${cards.length}`;
  document.getElementById('hdrSub').textContent=`${cards.length} card${cards.length!==1?'s':''}`;
  document.getElementById('navPrev').disabled=activeIdx===0;
  document.getElementById('navNext').disabled=activeIdx===cards.length-1;

  const strip=document.getElementById('thumbStrip');
  strip.innerHTML='';
  cards.forEach((c,i)=>{
    const t=document.createElement('div');
    t.className='thumb'+(i===activeIdx?' active':'')+(!cardIsValid(c)?' invalid':'');
    t.innerHTML=`<i class="fas fa-${c.type==='mcq'?'question-circle':'file-alt'}"></i><span class="thumb-label">${i+1}</span>`;
    t.onclick=()=>jumpTo(i);
    strip.appendChild(t);
  });
  requestAnimationFrame(()=>{
    const activeEl=strip.children[activeIdx];
    if(activeEl)activeEl.scrollIntoView({behavior:'smooth',inline:'nearest',block:'nearest'});
  });
}

function syncToolbarVisibility(){
  const c=activeCard();
  document.getElementById('bottomToolbar').style.display=(c&&c.type==='article')?'flex':'none';
}

function syncGlobalButtons(){
  const hasAny=cards.length>0;
  document.getElementById('libraryBtn').disabled=!hasAny;
  document.getElementById('publishBtn').disabled=!hasAny;
}

/* ══════════════════════════════════════
 CARD VIEWPORT RENDER (mounts only the active card)
══════════════════════════════════════ */
function renderCardViewport(){
  const vp=document.getElementById('cardViewport');
  vp.innerHTML='';
  const c=activeCard();
  if(!c)return;

  const wrap=document.createElement('div');
  wrap.id='cardRoot_'+c.id;

  /* toolbar row: type toggle + delete */
  const toolRow=document.createElement('div');
  toolRow.className='card-toolbar-row';
  toolRow.innerHTML=`
    <div class="mode-toggle">
      <button class="mode-toggle-btn ${c.type==='article'?'active':''}" onclick="switchCardType('${c.id}','article')">
        <i class="fas fa-file-alt"></i> Art
      </button>
      <button class="mode-toggle-btn ${c.type==='mcq'?'active':''}" onclick="switchCardType('${c.id}','mcq')">
        <i class="fas fa-question-circle"></i> MCQ
      </button>
    </div>
    <button class="card-del-btn" onclick="deleteCard(${activeIdx})" title="Delete this card"><i class="fas fa-trash"></i></button>
  `;
  wrap.appendChild(toolRow);

  let mount;
  if(c.type==='article'){
    const built=renderArticleCardBody(c);
    wrap.appendChild(built.frag);
    mount=built.mount;
  } else {
    const built=renderMcqCardBody(c);
    wrap.appendChild(built.frag);
    mount=built.mount;
  }

  vp.appendChild(wrap);
  if(mount)mount();
}

function switchCardType(cardId,type){
  const c=cards.find(x=>x.id===cardId);
  if(!c||c.type===type)return;
  const idx=cards.findIndex(x=>x.id===cardId);
  cards[idx]=type==='mcq'?newMcqCard():newArticleCard();
  cards[idx].id=cardId;
  renderAll();
}

/* ── Article card body ── */
/* ── Article card body ── */
function renderArticleCardBody(c){
  const frag=document.createElement('div');

  const authorBar=document.createElement('div');
  authorBar.className='preview-author-bar';
  authorBar.innerHTML=`
    <div class="preview-avatar" id="cardAvatar_${c.id}">?</div>
    <div>
      <div class="preview-author-name" id="cardAuthorName_${c.id}">@username</div>
      <div class="preview-author-date">Just now</div>
    </div>`;
  frag.appendChild(authorBar);

  const titleArea=document.createElement('div');
  titleArea.className='title-area';
  const titleTa=document.createElement('textarea');
  titleTa.className='title-input';
  titleTa.id='titleInput_'+c.id;
  titleTa.placeholder='Article Title';
  titleTa.rows=1;
  titleTa.value=c.title||'';
  titleTa.addEventListener('input',function(){
    c.title=this.value;autoResize(this);
    refreshThumbValidity();
  });
  titleArea.appendChild(titleTa);
  frag.appendChild(titleArea);

  const blocksWrap=document.createElement('div');
  blocksWrap.className='blocks-wrap';
  blocksWrap.id='blocksWrap_'+c.id;
  frag.appendChild(blocksWrap);

  const ytBar=document.createElement('div');
  ytBar.className='yt-input-bar';
  ytBar.id='ytInputBar';
  ytBar.innerHTML=`
    <input class="yt-url-in" id="ytUrlInput" placeholder="Paste YouTube URL…">
    <button class="yt-add-btn" onclick="addYouTubeBlock()">Add</button>
    <button class="yt-cancel-btn" onclick="hideYtBar()"><i class="fas fa-times"></i></button>`;
  frag.appendChild(ytBar);

  const spacer=document.createElement('div');spacer.style.height='10px';
  frag.appendChild(spacer);

  return {
    frag,
    mount:()=>{
      autoResize(titleTa);
      populateUser(c.id,'article');
      renderBlocks(c);
    }
  };
}

/* ── MCQ card body ── */
function renderMcqCardBody(c){
  const frag=document.createElement('div');

  const authorBar=document.createElement('div');
  authorBar.className='preview-author-bar';
  authorBar.innerHTML=`
    <div class="preview-avatar" id="cardAvatar_${c.id}">?</div>
    <div>
      <div class="preview-author-name" id="cardAuthorName_${c.id}">@username</div>
      <div class="preview-author-date">Just now</div>
    </div>`;
  frag.appendChild(authorBar);

  const mcqWrap=document.createElement('div');
  mcqWrap.className='mcq-wrap';
  mcqWrap.setAttribute('data-mcq-card',c.id);
  mcqWrap.innerHTML=`
    <div class="mcq-badge-edit"><i class="fas fa-question-circle"></i> Quick Question</div>
    <textarea class="mcq-question-input" id="mcqQuestion_${c.id}" placeholder="Type your question here…" rows="2"></textarea>
    <div class="mcq-options-wrap" id="mcqOptionsWrap_${c.id}"></div>
    <button class="mcq-add-opt" onclick="addMCQOption('${c.id}')"><i class="fas fa-plus"></i> Add Option</button>
  `;
  frag.appendChild(mcqWrap);

  const spacer=document.createElement('div');spacer.style.height='16px';
  frag.appendChild(spacer);

  return {
    frag,
    mount:()=>{
      populateUser(c.id,'mcq');
      const qEl=document.getElementById('mcqQuestion_'+c.id);
      if(qEl){
        qEl.value=c.question||'';
        autoResize(qEl);
        qEl.addEventListener('input',function(){c.question=this.value;autoResize(this);refreshThumbValidity();});
      }
      const optsWrap=document.getElementById('mcqOptionsWrap_'+c.id);
      if(optsWrap){
        optsWrap.innerHTML='';
        c.options.forEach((opt,i)=>renderMcqOptionRow(c,i));
      }
    }
  };
}

function renderMcqOptionRow(c,i){
  const wrap=document.getElementById('mcqOptionsWrap_'+c.id);
  if(!wrap)return;
  const opt=c.options[i];
  const row=document.createElement('div');
  row.className='mcq-opt-row'+(opt.correct?' correct-opt':'');
  row.innerHTML=`<div class="mcq-opt-letter">${letters[i]||i+1}</div><input class="mcq-opt-input" placeholder="Option ${letters[i]||i+1}…" value="${escHtml(opt.label||'')}"><button class="mcq-mark-correct" onclick="markMcqCorrect('${c.id}',${i})"><i class="fas fa-check"></i></button><button class="mcq-opt-del" onclick="removeMcqOption('${c.id}',${i})"><i class="fas fa-times"></i></button>`;
  const inp=row.querySelector('.mcq-opt-input');
  inp.addEventListener('input',function(){opt.label=this.value;refreshThumbValidity();});
  wrap.appendChild(row);
}

function addMCQOption(cardId){
  const c=cards.find(x=>x.id===cardId);if(!c)return;
  if(c.options.length>=6)return;
  c.options.push({label:'',correct:false});
  const wrap=document.getElementById('mcqOptionsWrap_'+cardId);
  wrap.innerHTML='';
  c.options.forEach((_,i)=>renderMcqOptionRow(c,i));
}
function markMcqCorrect(cardId,i){
  const c=cards.find(x=>x.id===cardId);if(!c)return;
  c.options.forEach((o,idx)=>o.correct=(idx===i));
  const wrap=document.getElementById('mcqOptionsWrap_'+cardId);
  wrap.innerHTML='';
  c.options.forEach((_,idx)=>renderMcqOptionRow(c,idx));
}
function removeMcqOption(cardId,i){
  const c=cards.find(x=>x.id===cardId);if(!c)return;
  if(c.options.length<=2)return;
  const wasCorrect=c.options[i].correct;
  c.options.splice(i,1);
  if(wasCorrect&&c.options.length)c.options[0].correct=true;
  const wrap=document.getElementById('mcqOptionsWrap_'+cardId);
  wrap.innerHTML='';
  c.options.forEach((_,idx)=>renderMcqOptionRow(c,idx));
  refreshThumbValidity();
}

function refreshThumbValidity(){
  const strip=document.getElementById('thumbStrip');
  [...strip.children].forEach((t,i)=>{
    t.classList.toggle('invalid',!cardIsValid(cards[i]));
  });
}

/* ══════════════════════════════════════
 HELPERS
══════════════════════════════════════ */
function goBack(){if(document.referrer&&document.referrer.includes(location.host))history.back();else location.href='index.html';}
function autoResize(el){el.style.height='auto';el.style.height=el.scrollHeight+'px';}
function showToast(msg,type='success'){
  const t=document.getElementById('toast');
  const icon=document.getElementById('toastIcon');
  document.getElementById('toastText').textContent=msg;
  t.className='toast '+type+' show';
  icon.className=type==='success'?'fas fa-check-circle':type==='warning'?'fas fa-exclamation-triangle':'fas fa-exclamation-circle';
  clearTimeout(t._t);
  t._t=setTimeout(()=>t.classList.remove('show'),4000);
}
function setProgress(label,sub,pct){
  document.getElementById('progressLabel').textContent=label;
  document.getElementById('progressSub').textContent=sub;
  document.getElementById('progressBar').style.width=pct+'%';
}
function showYtBar(){const bar=document.getElementById('ytInputBar');if(bar){bar.classList.add('show');setTimeout(()=>document.getElementById('ytUrlInput')?.focus(),100);}}
function hideYtBar(){const bar=document.getElementById('ytInputBar');if(bar){bar.classList.remove('show');const i=document.getElementById('ytUrlInput');if(i)i.value='';}}
function extractYtId(url){const m=url.match(/(?:youtu\.be\/|v=|\/v\/|embed\/|shorts\/)([A-Za-z0-9_\-]{11})/);return m?m[1]:null;}

/* ══════════════════════════════════════
 BLOCK ENGINE (operates on the active card's .blocks array)
══════════════════════════════════════ */
function addTextBlock(text=''){
  const c=activeCard();if(!c||c.type!=='article')return;
  const id=genId('blk');
  c.blocks.push({id,type:'text',text});
  renderBlocks(c);
  requestAnimationFrame(()=>{
    const el=document.querySelector(`[data-blk="${id}"] .text-block-textarea`);
    if(el)activateTextEdit(id,el);
  });
}
function addImageBlock(dataUrl,name){const c=activeCard();if(!c)return;c.blocks.push({id:genId('blk'),type:'image',dataUrl,name,caption:''});renderBlocks(c);}
function addAudioBlock(dataUrl,name){const c=activeCard();if(!c)return;c.blocks.push({id:genId('blk'),type:'audio',dataUrl,name,caption:''});renderBlocks(c);}
function addYouTubeBlockData(ytId){const c=activeCard();if(!c)return;c.blocks.push({id:genId('blk'),type:'youtube',ytId,url:`https://www.youtube.com/embed/${ytId}`,caption:''});renderBlocks(c);}
function removeBlock(id){const c=activeCard();if(!c)return;c.blocks=c.blocks.filter(b=>b.id!==id);renderBlocks(c);refreshThumbValidity();}
function moveBlockUp(id){const c=activeCard();if(!c)return;const i=c.blocks.findIndex(b=>b.id===id);if(i>0){[c.blocks[i-1],c.blocks[i]]=[c.blocks[i],c.blocks[i-1]];renderBlocks(c);}}
function moveBlockDown(id){const c=activeCard();if(!c)return;const i=c.blocks.findIndex(b=>b.id===id);if(i<c.blocks.length-1){[c.blocks[i],c.blocks[i+1]]=[c.blocks[i+1],c.blocks[i]];renderBlocks(c);}}

function renderBlocks(c){
  const wrap=document.getElementById('blocksWrap_'+c.id);
  if(!wrap)return;
  document.querySelectorAll('.text-block-textarea').forEach(ta=>{
    const row=ta.closest('[data-blk]');if(!row)return;
    const blk=c.blocks.find(b=>b.id===row.getAttribute('data-blk'));
    if(blk&&blk.type==='text')blk.text=ta.value;
  });
  wrap.innerHTML='';
  if(c.blocks.length===0){c.blocks.push({id:genId('blk'),type:'text',text:''});}
  c.blocks.forEach((blk,idx)=>{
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
    if(idx<c.blocks.length-1){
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
      display.addEventListener('touchend',()=>{if(!window._hlPending)activateTextEdit(blk.id,ta);});

      const ta=document.createElement('textarea');
      ta.className='text-block-textarea';
      ta.placeholder='Write here…';
      ta.value=blk.text||'';
      ta.rows=1;
      ta.setAttribute('data-blk-ta',blk.id);

      ta.addEventListener('input',function(){
        blk.text=this.value;
        this.style.height='auto';
        this.style.height=this.scrollHeight+'px';
        const disp=document.querySelector(`[data-blk-display="${blk.id}"]`);
        if(disp)disp.innerHTML=blk.text?renderEmojiPreview(blk.text):'';
        refreshThumbValidity();
      });

      ta.addEventListener('blur',()=>{
        blk.text=ta.value;
        ta.classList.remove('editing');
        display.classList.remove('hidden');
        display.innerHTML=blk.text?renderEmojiPreview(blk.text):'';
      });

      let hlPressTimer;
      display.addEventListener('touchstart',()=>{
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
  ta.style.height='auto';
  ta.style.height=ta.scrollHeight+'px';
  ta.focus();
  ta.setSelectionRange(ta.value.length,ta.value.length);
}
function checkTaSelection(blkId,ta){
  const s=ta.selectionStart,e=ta.selectionEnd;
  if(s!==e){_hlTargetBlkId=blkId;_hlSavedSel={start:s,end:e};}
}
function updateBlkCaption(id,val){const c=activeCard();if(!c)return;const b=c.blocks.find(x=>x.id===id);if(b)b.caption=val;}

/* ══════════════════════════════════════
 HIGHLIGHT SHEET
══════════════════════════════════════ */
window._hlPending=false;
let _hlTargetBlkId=null,_hlSavedSel=null;
function openHlSheet(){document.getElementById('hlSheetOverlay').classList.add('show');}
function closeHlSheet(){document.getElementById('hlSheetOverlay').classList.remove('show');}
(function(){
  const overlay=document.getElementById('hlSheetOverlay');
  const sheet=document.getElementById('hlSheet');
  let _ots=0,_otm=false;
  overlay.addEventListener('touchstart',e=>{_ots=e.touches[0].clientY;_otm=false;},{passive:true});
  overlay.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientY-_ots)>6)_otm=true;},{passive:true});
  overlay.addEventListener('touchend',e=>{if(_otm)return;if(!sheet.contains(e.target))closeHlSheet();});
  overlay.addEventListener('click',e=>{if(!sheet.contains(e.target))closeHlSheet();});
})();
function applyHighlight(emoji){
  closeHlSheet();
  if(!_hlTargetBlkId||!_hlSavedSel)return;
  const c=activeCard();if(!c)return;
  const blk=c.blocks.find(b=>b.id===_hlTargetBlkId);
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
  if(audio.paused){
    audio.play();icon.className='fas fa-pause';
    audio.ontimeupdate=function(){
      const p=(audio.currentTime/audio.duration)*100;
      const pr=player.querySelector('.waveform-progress');if(pr)pr.style.width=p+'%';
      const ct=player.querySelector('.current-time');
      if(ct){const m=Math.floor(audio.currentTime/60),s=Math.floor(audio.currentTime%60);ct.textContent=`${m}:${s.toString().padStart(2,'0')}`;}
    };
    audio.onended=function(){
      icon.className='fas fa-play';
      const pr=player.querySelector('.waveform-progress');if(pr)pr.style.width='0%';
      const ct=player.querySelector('.current-time');if(ct)ct.textContent='0:00';
    };
  } else {
    audio.pause();icon.className='fas fa-play';
  }
};
window.seekAudio=function(event,container,audioId){
  const audio=document.getElementById(audioId);if(!audio||!audio.duration)return;
  const rect=container.getBoundingClientRect();
  audio.currentTime=((event.clientX-rect.left)/rect.width)*audio.duration;
};

/* ══════════════════════════════════════
 LIBRARY SHEET (simple name/desc — same target flow as batch.html)
══════════════════════════════════════ */
function openLibSheet(){document.getElementById('libSheetOverlay').classList.add('show');}
function closeLibSheet(){document.getElementById('libSheetOverlay').classList.remove('show');}
document.getElementById('libSheetOverlay').addEventListener('click',e=>{if(e.target===e.currentTarget)closeLibSheet();});

/* ══════════════════════════════════════
 SUPABASE / FIREBASE (same pattern as batch.html)
══════════════════════════════════════ */

/* Safe no-op until the module script below defines the real one after auth loads */
function populateUser(){ if(window._paintUserOnMountedCards) window._paintUserOnMountedCards(); }
