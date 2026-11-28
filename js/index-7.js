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
