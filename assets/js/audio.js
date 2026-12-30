// The first intentional gesture starts the local recording. Once the listener
// has switched it off, only the music button can opt back in.
function createSoundscape(base='', films=[], reel=null) {
  const button=document.querySelector('button.sound');
  const volume=document.querySelector('.volume input');
  const readout=document.querySelector('.volume output');
  const status=document.querySelector('.sound-status');
  const score=reel||new Audio(),sample=new Audio();
  const watching=()=>films.some(film=>!film.paused&&!film.ended);
  const url=key=>base+'assets/sound/'+key;
  sample.preload='none';sample.setAttribute('playsinline','');
  if(!reel){
    score.loop=true;
    score.preload='auto';
    score.setAttribute('playsinline','');
  }
  const recording=url('aliunde-almost-still.wav');
  const title=reel?'Haul Us Home · OST Sneak Peek (3:50)':'Aliunde (Almost Still)';
  const cue=reel?'haul':'studio';
  // Each slider's HTML default belongs to its own soundtrack.
  const initial=Number(volume.defaultValue);
  const settings={};
  const storageKey='artes:music-pass';
  let mode='waiting',playing=null,level=initial,lastLevel=initial,bookmark=0;
  let generation=0,hidden=false,preparing=false;
  function show(){
    const enabled=mode==='playing'||Boolean(playing);
    button.setAttribute('aria-pressed',String(enabled));
    button.toggleAttribute('data-awaiting',mode==='waiting'&&!playing);
    button.title=playing?'Stop music':(enabled?'Pause ':'Play ')+title;
    button.querySelector('.sound-word').textContent=enabled?'Music on':'Music off';
    for(const b of document.querySelectorAll('button[data-track]')){
      const active=playing===b.dataset.track;
      b.setAttribute('aria-pressed',String(active));
      const text=b.querySelector('.play');
      if(text)text.textContent=active?'Stop':b.dataset.label;
    }
  }
  function message(value){if(status)status.textContent=value;}
  function changeLevel(value){
    level=Math.min(100,Math.max(0,Math.round(value)));
    if(level>0)lastLevel=level;
    score.volume=sample.volume=level/100;
    for(const film of films)film.volume=level/100;
    volume.value=String(level);
    volume.setAttribute('aria-valuetext',level+'%');
    readout.textContent=level+'%';
    volume.style.setProperty('--level',level+'%');
    volume.title='Music volume · '+level+'%';
  }
  function resumePosition(){
    if(reel){
      if(bookmark>0){score.currentTime=bookmark;bookmark=0;}
      return;
    }
    // A media element can forget a seek made before its metadata arrives.
    // Let the browser open the WAV first and resume as soon as it can seek.
    if(bookmark<=0||score.readyState<1||!Number.isFinite(score.duration))return;
    const position=bookmark%score.duration;
    const ranges=score.seekable;
    for(let i=0;i<ranges.length;i++){
      if(ranges.start(i)<=position&&ranges.end(i)>=position){
        score.currentTime=position;bookmark=0;return;
      }
    }
  }
  if(!reel)for(const name of ['loadedmetadata','canplay','progress','canplaythrough'])score.addEventListener(name,resumePosition);
  function loadRecording(){
    if(reel||score.src||preparing)return;
    // Local files support seeking directly. A basic development web server
    // may ignore byte ranges. Give the player a seekable Blob on that path
    // when continuing a previous page, without making a second request.
    if(bookmark>0 && (location.protocol==='http:'||location.protocol==='https:')){
      preparing=true;
      fetch(recording,{cache:'force-cache'})
        .then(response=>{if(!response.ok)throw Error('Recording unavailable');return response.blob();})
        .then(blob=>{score.src=URL.createObjectURL(blob);})
        .catch(()=>{score.src=recording;})
        .finally(()=>{preparing=false;background();});
    }else score.src=recording;
  }
  function background(){
    if(mode!=='playing'||playing||watching()||hidden||preparing)return;
    const ticket=++generation;
    resumePosition();
    const start=score.play();
    if(start)start.catch(err=>{
      if(ticket!==generation||err.name==='AbortError'||playing||watching()||hidden)return;
      mode='waiting';show();
      message(err.name==='NotAllowedError'?'Press Music to resume.':'The recording could not be opened.');
    });
  }
  function start(){
    mode='playing';show();message('Now playing '+title+'.');
    background();
  }
  function silence(){
    ++generation;mode='muted';score.pause();
    if(playing)stopPreview(false);
    show();message('Music off.');
  }
  function stopPreview(resume=true){
    if(!playing)return;
    sample.pause();playing=null;show();
    if(resume)background();
  }
  function play(key){
    if(key===playing){stopPreview();return;}
    ++generation;score.pause();sample.pause();
    for(const film of films)film.pause();
    playing=key;sample.src=url(key+'.mp3');
    if(level===0)changeLevel(lastLevel);
    show();
    const start=sample.play();
    if(start)start.catch(err=>{
      if(err.name==='AbortError'||key!==playing)return;
      stopPreview();message('The excerpt could not be played.');
    });
  }
  // Native media controls, keyboard playback and the two clip buttons all
  // share this handover. Never let a delayed pause restart audio over a film.
  for(const film of films){
    film.addEventListener('play',()=>{
      if(film.paused)return;
      ++generation;
      score.pause();
      stopPreview(false);
      for(const other of films)if(other!==film)other.pause();
    });
    const release=()=>{if(!watching()&&score.paused)background();};
    film.addEventListener('pause',release);
    film.addEventListener('ended',release);
    film.addEventListener('error',release);
  }
  button.addEventListener('click',()=>{
    if(mode==='playing'||playing)silence();
    else {
      if(!level)changeLevel(lastLevel);
      start();
    }
  });
  volume.addEventListener('input',()=>{
    changeLevel(Number(volume.value));
    if(mode==='waiting'&&level>0)start();
  });
  volume.addEventListener('click',()=>{if(mode==='waiting'&&level>0)start();});
  // Browsers grant audio playback during a real press or tap, not a hover.
  // Never rely on a timer, and leave scrolling and text selection intact.
  function firstGesture(event){
    if(mode!=='waiting'||event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey)return;
    if(typeof event.button==='number'&&event.button!==0)return;
    if(event.type==='pointerdown'&&event.pointerType!=='mouse')return;
    if(event.type==='pointerup'&&event.pointerType==='mouse')return;
    if(event.isPrimary===false)return;
    if(watching()||event.target?.closest?.('.music-controls,[data-track],audio,video,.watch,.rush,a[href="#gameplay"]'))return;
    if(event.type==='keydown'&&(event.repeat||!['Enter',' '].includes(event.key)))return;
    start();
  }
  for(const type of ['pointerdown','pointerup','click','keydown']){
    document.addEventListener(type,firstGesture,{capture:true,passive:true});
  }
  function saveTransfer(target){
    const sky=document.querySelector('.aa-sky')?document.documentElement.dataset.sky:document.documentElement.dataset.returnSky;
    // Retain two volume settings and two bookmarks. Music off is global.
    settings[cue]={level,lastLevel,position:bookmark||score.currentTime};
    const value={mode:level===0?'muted':mode,sky,settings,at:Date.now(),target};
    try{sessionStorage.setItem(storageKey,JSON.stringify(value));}catch(_){}
  }
  function restoreTransfer(back){
    try{
      const data=JSON.parse(sessionStorage.getItem(storageKey));
      sessionStorage.removeItem(storageKey);
      if(!data||Date.now()-data.at>12000)return;
      if(!back&&data.target!==location.pathname)return;
      if(!['playing','muted','waiting'].includes(data.mode))return;
      for(const key of ['studio','haul']){
        const saved=data.settings?.[key];
        if(!saved||!Number.isFinite(saved.position)||saved.position<0)continue;
        if(!Number.isInteger(saved.level)||saved.level<0||saved.level>100)continue;
        if(!Number.isInteger(saved.lastLevel)||saved.lastLevel<=0||saved.lastLevel>100)continue;
        settings[key]=saved;
      }
      mode=data.mode;
      if(!back&&(data.sky==='day'||data.sky==='night')){
        const skyButton=document.querySelector('.aa-sky');
        if(skyButton){
          document.documentElement.dataset.sky=data.sky;
          skyButton.setAttribute('aria-pressed',String(data.sky==='night'));
          document.querySelector('meta[name=theme-color]').content=data.sky==='night'?'#03080a':'#fdfaf5';
        }else document.documentElement.dataset.returnSky=data.sky;
      }
      const saved=settings[cue];
      if(saved){
        bookmark=saved.position;
        lastLevel=saved.lastLevel;
        changeLevel(saved.level);
      }
    }catch(_){}
  }
  let goingTo='';
  document.addEventListener('click',event=>{
    const b=event.target.closest('button[data-track]');
    if(b)play(b.dataset.track);
    const a=event.target.closest('a[href]');
    if(!a||event.defaultPrevented||a.target||event.metaKey||event.ctrlKey||event.shiftKey)return;
    const next=new URL(a.href,location.href);
    if(next.origin===location.origin&&next.protocol===location.protocol&&next.pathname!==location.pathname)
      goingTo=next.pathname;
  });
  sample.addEventListener('ended',()=>stopPreview());
  sample.addEventListener('error',()=>{
    if(playing){stopPreview();message('The excerpt could not be played.');}
  });
  function ready(back){
    hidden=false;goingTo='';
    restoreTransfer(back);
    loadRecording();
    resumePosition();
    changeLevel(level);
    show();background();
  }
  window.addEventListener('pagehide',()=>{
    saveTransfer(goingTo);
    hidden=true;++generation;
    for(const film of films)film.pause();
    score.pause();stopPreview(false);
  });
  window.addEventListener('pageshow',event=>{if(event.persisted)ready(true);});
  ready(performance.getEntriesByType('navigation')[0]?.type==='back_forward');
  return {stopPreview,show};
}
