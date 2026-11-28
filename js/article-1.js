        function openProfile(username) {
            if (username) {
                const cleanUsername = username.replace('@', '');
                window.location.href = `https://patholytica.com/profile.html?username=${cleanUsername}`;
            }
        }

        // ── EMOJI HIGHLIGHT SYSTEM (ported verbatim from Dailyfeed) ──
        const EMOJI_MAP={
          '🔍':'emo-magnify','❗':'emo-urgent','📌':'emo-pinned','🔥':'emo-fire','💎':'emo-diamond',
          '🟡':'emo-yellow','🔵':'emo-blue','🟢':'emo-green','🟣':'emo-purple','🔴':'emo-red',
          '⚫':'emo-dark','🧠':'emo-brain','📖':'emo-book','💡':'emo-idea','🎯':'emo-target',
          '🧩':'emo-puzzle','🏷️':'emo-tag','🔬':'emo-micro','⚠️':'emo-warning','✅':'emo-check',
          '❌':'emo-cross','⏳':'emo-hourglass','🔒':'emo-lock','🔓':'emo-unlock','⚡':'emo-lightning',
          '🌊':'emo-wave','🌀':'emo-spin','💫':'emo-float','🚀':'emo-rocket','🎬':'emo-cinematic',
          '🌟':'emo-star','✨':'emo-sparkle','🌈':'emo-rainbow','👑':'emo-crown','🪄':'emo-magic',
          '❤️':'emo-heart','😄':'emo-happy','😌':'emo-calm','😮':'emo-surprised','😎':'emo-cool',
          '🤖':'emo-robot','🧪':'emo-science','🏛️':'emo-temple','🌍':'emo-earth','💰':'emo-money',
          '⚖️':'emo-balance','📡':'emo-signal','🎵':'emo-music','🧊':'emo-ice','🔊':'emo-sound',
        };
        function buildEmojiPattern(){const keys=Object.keys(EMOJI_MAP).sort((a,b)=>b.length-a.length);const escaped=keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');return new RegExp(`(${escaped})([\\s\\S]*?)\\1`,'gu');}
        function escHtmlET(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
        function renderTerms(html){return html.replace(/([A-Za-z][A-Za-z0-9\-']{0,60}?)&lt;([^&]{1,600}?)&gt;/g,function(match,term,explanation){const safeTerm=term.trim().replace(/'/g,'&#39;');const safeExp=explanation.replace(/'/g,'&#39;');return `<span class="term-link" onclick="openTermPopup('${safeTerm}','${safeExp}',event)">${term.trim()}</span>`;});}
        function renderEmojiText(text,applyTerms=true){const re=buildEmojiPattern();let result='',lastIndex=0,match;while((match=re.exec(text))!==null){result+=escHtmlET(text.slice(lastIndex,match.index));const cls=EMOJI_MAP[match[1]];result+=`<span class="${cls}">${renderEmojiText(match[2],false)}</span>`;lastIndex=re.lastIndex;}result+=escHtmlET(text.slice(lastIndex));return applyTerms?renderTerms(result):result;}

        // ── TERM POPUP ──
        window._termPopupOutside=null;
        window.openTermPopup=function(term,explanation,event){
          const popup=document.getElementById('termPopup');
          document.getElementById('termPopupTerm').textContent=term;
          document.getElementById('termPopupBody').innerHTML=explanation;
          const PW=270,PH=150,M=8,vw=window.innerWidth,vh=window.innerHeight;
          let ax=event?event.clientX:vw/2,ay=event?event.clientY:vh/2;
          let left=ax-PW/2,top=ay+14;
          left=Math.max(M,Math.min(left,vw-PW-M));
          if(top+PH>vh-M)top=ay-PH-8;top=Math.max(M,top);
          popup.style.left=left+'px';popup.style.top=top+'px';
          popup.classList.add('active');
          if(window._termPopupOutside)document.removeEventListener('click',window._termPopupOutside);
          setTimeout(()=>{window._termPopupOutside=function(e){if(!popup.contains(e.target)&&!e.target.classList.contains('term-link'))closeTermPopup();};document.addEventListener('click',window._termPopupOutside,{once:true});},10);
        };
        window.closeTermPopup=function(){
          document.getElementById('termPopup').classList.remove('active');
          if(window._termPopupOutside){document.removeEventListener('click',window._termPopupOutside);window._termPopupOutside=null;}
        };

        // ── AUDIO (lazy-load via data-src, ported from Dailyfeed) ──
        window._loadedAudioIds=window._loadedAudioIds||new Set();
        window.loadAudioIfNeeded=function(audioId){
          if(window._loadedAudioIds.has(audioId))return;
          const audio=document.getElementById(audioId);
          if(!audio)return;
          const realSrc=audio.dataset.src;
          if(!realSrc)return;
          audio.src=realSrc;
          audio.load();
          window._loadedAudioIds.add(audioId);
          audio.addEventListener('loadedmetadata',()=>{
            const dur=Math.floor(audio.duration);
            const dEl=audio.closest('.custom-audio-player')?.querySelector('.duration');
            if(dEl)dEl.textContent=`${Math.floor(dur/60)}:${(dur%60).toString().padStart(2,'0')}`;
          });
        };
        window.toggleAudio=function(btn,audioId){
          window.loadAudioIfNeeded(audioId);
          const player=btn.closest('.custom-audio-player'),audio=document.getElementById(audioId),icon=btn.querySelector('i');
          if(audio.paused){
            audio.play();icon.className='fas fa-pause';
            audio.ontimeupdate=function(){const progress=(audio.currentTime/audio.duration)*100;const prog=player.querySelector('.waveform-progress');if(prog)prog.style.width=progress+'%';const ct=player.querySelector('.current-time');if(ct){const m=Math.floor(audio.currentTime/60),s=Math.floor(audio.currentTime%60);ct.textContent=`${m}:${s.toString().padStart(2,'0')}`;}};
            audio.onended=function(){icon.className='fas fa-play';const prog=player.querySelector('.waveform-progress');if(prog)prog.style.width='0%';const ct=player.querySelector('.current-time');if(ct)ct.textContent='0:00';};
          }else{audio.pause();icon.className='fas fa-play';}
        };
        window.seekAudio=function(event,container,audioId){const audio=document.getElementById(audioId);if(!audio||!audio.duration)return;const rect=container.getBoundingClientRect();audio.currentTime=((event.clientX-rect.left)/rect.width)*audio.duration;};

        // Kick off a lazy-load timer for any audio players once the page
        // has settled, mirroring Dailyfeed's intersection-triggered timer
        // (a single article page has no scroll-based visibility signal,
        // so this fires once after initial paint instead).
        window._articleAudioLoadTimer=null;
        function scheduleAudioLazyLoad(){
          if(window._articleAudioLoadTimer)return;
          window._articleAudioLoadTimer=setTimeout(()=>{
            document.querySelectorAll('audio[data-src]').forEach(a=>window.loadAudioIfNeeded(a.id));
          },10000);
        }

        // ── SCROLL PROGRESS ──
        // Tracks real scroll position within .app-container (the page's
        // actual scroll container, since body itself doesn't scroll here)
        // and fills the fixed bottom bar proportionally.
        function initScrollProgress(){
          const container = document.getElementById('appContainer');
          const fill = document.getElementById('scrollProgressFill');
          if (!container || !fill) return;
          function update(){
            const scrollable = container.scrollHeight - container.clientHeight;
            const pct = scrollable > 0 ? Math.min(100, Math.max(0, (container.scrollTop / scrollable) * 100)) : 0;
            fill.style.width = pct + '%';
          }
          container.addEventListener('scroll', update, { passive: true });
          window.addEventListener('resize', update);
          update();
        }

        // ── CLOSE BUTTON ──
        // No defined parent route exists in this standalone file, so this
        // falls back to browser history, and to the site root if there is
        // no history to go back to (e.g. article opened directly).
        function initCloseButton(){
          const btn = document.getElementById('heroCloseBtn');
          if (!btn) return;
          btn.addEventListener('click', () => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              window.location.href = 'https://patholytica.com/';
            }
          });
        }

        // ── SHARE TOAST ──
        let shareToastTimer = null;
        function showShareToast(message){
          const toast = document.getElementById('shareToast');
          if (!toast) return;
          toast.textContent = message;
          toast.classList.add('visible');
          if (shareToastTimer) clearTimeout(shareToastTimer);
          shareToastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
        }
    
