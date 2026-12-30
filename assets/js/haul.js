(function(){
  'use strict';
  const $=selector=>document.querySelector(selector);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const films=all('.rush video');
  // Static hosting sends these short videos as full files. Turn a requested
  // clip into a seekable media source, keeping both original formats as fallback.
  function enableClipSeeking(film){
    const sources=all('#'+film.id+' source[src]');
    const preferred=sources.find(item=>film.canPlayType(item.type));
    if(!preferred||location.protocol==='file:'||!window.fetch||!URL.createObjectURL)return;
    let pending,queued=false;
    async function prepare(play){
      if(queued||!film.paused||film.readyState||film.hasAttribute('src'))return;
      if(!pending)pending=fetch(preferred.src).then(r=>r.ok?r.blob():null).catch(()=>null);
      // A button may start playback before the clip has loaded. Keep play()
      // in that gesture and add the sources when ready, even if fetch failed.
      if(play){
        queued=true;
        sources.forEach(source=>source.remove());
        film.load();
      }
      const blob=await pending;
      if(!play&&(queued||!blob||!film.paused||film.readyState))return;
      queued=true;
      if(blob?.size){
        const local=preferred.cloneNode(false);
        local.src=URL.createObjectURL(blob);
        film.prepend(local);
      }
      if(play)film.append(...sources);
      else film.load();
    }
    // Warm up the visible player for clicks on the browser's own controls.
    if('IntersectionObserver' in window&&!navigator.connection?.saveData){
      const observer=new IntersectionObserver(entries=>{
        if(entries.some(item=>item.isIntersecting)){
          observer.disconnect();
          prepare(false);
        }
      });
      observer.observe(film);
    }
    return ()=>prepare(true);
  }
  const prepareClip=films.map(enableClipSeeking);
  const reel=createReel('../../assets/sound/haul-reel.js');
  createSoundscape('../../',films,reel);
  const yard=$('.shipyard'),toggle=$('.signal span');
  yard.addEventListener('click',()=>{
    const active=yard.getAttribute('aria-pressed')!=='true';
    yard.setAttribute('aria-pressed',String(active));
    const text=active?'Release the scrap':'Test the magnet';
    toggle.textContent=text;yard.title=text;
  });
  const canvas=$('#stars');
  const ctx=canvas.getContext('2d');
  // A fixed star map. Repaint on resize only. No particle loop behind the film.
  function sky(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const ratio=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    let seed=21727;
    const random=()=>{seed=(seed*48271)%2147483647;return seed/2147483647;};
    for(let i=0;i<Math.floor(width*height/956);i++){
      const x=random()*width,y=random()*height;
      const size=random()**5;
      const alpha=.17+random()*.72;
      ctx.fillStyle=random()>.58?'#91ceff':'#fff5cd';
      ctx.globalAlpha=alpha;
      if(size>.98){
        ctx.fillRect(x-2.8,y-.38,5.6,.76);ctx.fillRect(x-.38,y-2.8,.76,5.6);
      }
      ctx.beginPath();ctx.arc(x,y,.4+.82*size,0,Math.PI*2);ctx.fill();
    }
  }
  if(ctx){sky();window.addEventListener('resize',sky,{passive:true});}
  const picks=all('.film-pick');
  const status=$('.clip-status');
  let selected=0;
  function watch(n,focus=false){
    const video=films[n];
    selected=n;
    status.textContent='';
    films.forEach((film,i)=>{
      if(i!==n)film.pause();
      film.hidden=i!==n;
      document.getElementById(film.getAttribute('aria-describedby')).hidden=i!==n;
      picks[i].setAttribute('aria-pressed',String(i===n));
    });
    if(focus)video.focus({preventScroll:true});
    prepareClip[n]?.();
    if(video.ended)video.currentTime=0;
    video.play().catch(err=>{
      if(selected===n&&err.name!=='AbortError')status.textContent='Use the play button on the video to start the clip.';
    });
  }
  picks.forEach((button,n)=>button.addEventListener('click',()=>{
    if(n===selected&&!films[n].paused)films[n].pause();
    else watch(n);
  }));
  films.forEach((film,n)=>{
    const reflect=()=>{
      const active=!film.paused&&!film.ended;
      if(active)status.textContent='';
      picks[n].classList.toggle('is-playing',active);
      picks[n].setAttribute('aria-label',(active?'Pause ':'Play ')+picks[n].dataset.name);
    };
    for(const name of ['play','pause','ended'])film.addEventListener(name,reflect);
    film.addEventListener('error',()=>{
      if(selected===n)status.textContent='This video could not be loaded.';
    });
  });
  $('.watch').addEventListener('click',event=>{
    event.preventDefault();
    const player=$('.rush');
    const available=window.innerHeight-$('.h-mast').offsetHeight;
    const target=player.offsetHeight>available?films[selected]:player;
    target.scrollIntoView({block:'center'});
    watch(selected,true);
  });
  const thumbs=all('.thumbs button');
  const dialog=$('dialog');
  let at=0;
  function show(n){
    at=(n+thumbs.length)%thumbs.length;
    const item=thumbs[at];
    const current=item.querySelector('img');
    const label=item.dataset.caption;
    const image=$('.zoom img');
    image.src=current.src;image.alt=current.alt;
    if(dialog.open){
      $('.enlarged').src=current.src;
      $('.enlarged').alt=current.alt;
    }
    for(const caption of all('.frame-name'))caption.textContent=label;
    $('.frame-number').textContent=String(at+1).padStart(2,'0')+' / '+String(thumbs.length).padStart(2,'0');
    thumbs.forEach((thumb,i)=>thumb.setAttribute('aria-pressed',String(i===at)));
  }
  thumbs.forEach((thumb,i)=>thumb.addEventListener('click',()=>show(i)));
  for(const arrow of all('.reverse'))arrow.addEventListener('click',()=>show(at-1));
  for(const arrow of all('.forward'))arrow.addEventListener('click',()=>show(at+1));
  $('.zoom').addEventListener('click',()=>{dialog.showModal();show(at);});
  $('.close-shot').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  document.addEventListener('keydown',e=>{
    if(!dialog.open&&!e.target.closest('.frames')||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();show(at+(e.key==='ArrowRight'?1:-1));
    }
  });
})();
