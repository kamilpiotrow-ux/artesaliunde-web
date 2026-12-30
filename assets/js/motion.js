function mountField(root,timeline) {
  function pick(q){return root.querySelector(q);}
  let canvas=pick('.aa-dust'),renderer;
  try {renderer=createRenderer(canvas);}
  catch(err) {
    const fallback=canvas.cloneNode(false); canvas.replaceWith(fallback);canvas=fallback;
    renderer=canvasRenderer(canvas);
  }
  const sky=pick('.aa-sky'), motion=pick('.aa-motion'), fullscreen=pick('.aa-full');
  const tilt=typeof createFieldTilt==='function'?createFieldTilt(root):null;
  const labels=[...root.querySelectorAll('[data-ink]')];
  const themeColor=document.querySelector('meta[name=theme-color]');
  let edges=[],gallery=false,nativeActive=false,blocked=false;
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  let night=root.dataset.sky==='night', paused=media.matches;
  let visible=true, frame=0, lastTime=0, cloud=null, lastWidth=0, lastHeight=0, forceDraw=true;
  const b={x:-4000,y:-4000,vx:0,vy:0,radius:118,power:0,spin:0};
  const state={time:1.04, width:1, height:1, dpr:1, night:night?1:0, yaw:0,pitch:0,
    panX:0,panY:0,lean:tilt?.pose,amplitude:1,wind:0,waves:[],quality:1,scale:1,brush:b};
  const pointer={x:0,y:0,aimX:0,aimY:0,inside:false,drag:null,pressedX:0,pressedY:0,dyaw:0,dpitch:0,travel:0,stamp:-1,alive:0};
  let yaw=0,pitch=0,sy=0,sp=0,ey=0,ep=0,panX=0,panY=0;
  let target=night?1:0,skyFrom=target,flip=0,flipping=false;
  const ease=(v)=>v*v*(3-2*v);
  const approach=(from,to,rate,dt)=>from+(to-from)*(1-Math.exp(-rate*dt));
  const rect=()=>canvas.getBoundingClientRect();
  const clock=()=>performance.now()/1000;
  const request=()=>{ if(!frame && visible && !document.hidden && !blocked)frame=requestAnimationFrame(draw); };
  function redraw(){
    if(!visible&&timeline.inView)lastTime=0;
    visible=timeline.inView;
    if(!visible || paused)tilt?.setActive(false);
    forceDraw=true;request();
  }
  function skyLabels(){
    sky.setAttribute('aria-pressed',String(night));root.dataset.sky=night?'night':'day';
    document.documentElement.style.colorScheme=night?'dark':'light';
    if(themeColor)themeColor.setAttribute('content',night?'#04090c':'#fdfaf5');
  }
  // Match each caption to the passing front of light in the background shader.
  function shadeLabels(){
    for(let i=0;i<labels.length;i++){
      const shade=state.night>edges[i]?'night':'day';
      if(flipping){
        if(labels[i].dataset.shade!==shade)labels[i].dataset.shade=shade;
      }else delete labels[i].dataset.shade;
    }
  }
  function motionLabels(){
    root.dataset.paused=String(paused);
    motion.setAttribute('title',paused?'Resume motion (P)':'Pause motion (P)');
    motion.setAttribute('aria-label',paused?'Resume motion':'Pause motion');
    motion.querySelector('span').textContent=paused?'Play':'Pause';
  }
  function setSky(to,animate=true){
    if(night===to && !flipping){skyLabels();return;}
    night=to;target=night?1:0;skyFrom=state.night;flip=0;
    flipping=animate&&visible&&!paused&&!media.matches&&renderer.isGL;
    if(!flipping)state.night=target;
    skyLabels();shadeLabels();
    redraw();
  }
  function setPaused(to){
    paused=to;
    motionLabels();
    if(paused){
      resetPointer();b.power=0;
      if(flipping){flipping=false;state.night=target;shadeLabels();}
    }
    lastTime=0; redraw();
  }
  function screenSize(){
    const box=rect(), w=Math.max(1,Math.round(box.width)), h=Math.max(1,Math.round(box.height));
    const pixels=w*h;
    const dpr=Math.max(.6, Math.min(renderer.isGL?2.45:1.55,
      Math.max(renderer.isGL?1.32:1,window.devicePixelRatio||1), Math.sqrt((renderer.isGL?5800000:2200000)/pixels)));
    if(w===lastWidth&&h===lastHeight&&Math.abs(state.dpr-dpr)<.001)return;
    lastWidth=w; lastHeight=h;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    state.width=w;state.height=h;state.dpr=dpr;
    state.quiet=[];
    edges=labels.map(el=>{
      const rect=el.getBoundingClientRect();
      const x=(rect.left+rect.width/2-box.left)/w,y=(rect.top+rect.height/2-box.top)/h;
      if(rect.width)state.quiet.push({x:(x-.5)*w,y:(y-.5)*h,
        rx:1/(rect.width*.66+19),ry:1/(rect.height*.5+22)});
      return (.63*(1-x)+.37*y+.12)/1.24;
    });
    const clear=h<480?62:Math.min(126,h*.142);
    state.scale=Math.max(.045,Math.min((h-clear)/899,w/(w<600?1045:1230)));
    const halfWidth=w*.5/state.scale;
    const density=renderer.isGL?clamp(.15+.84*(state.scale**.92),.30,1):clamp(.24+.20*state.scale,.24,.46);
    const quality=Math.round(density*12)/12;
    const span=Math.min(2080,Math.ceil(halfWidth/240)*240);
    if(!cloud||quality!==state.quality||span!==cloud.span) {
      cloud=buildCloud(quality,span);cloud.span=span;state.quality=quality;state.wind=0;
    }
    timeline.layout(w,h,state.scale);redraw();
  }
  function flipTick(dt){
    if(!flipping)return;
    flip=Math.min(1,flip+dt*1.25);
    state.night=skyFrom+(target-skyFrom)*ease(flip);
    if(flip===1)flipping=false;
    shadeLabels();
  }
  function step(dt){
    if(!dt)return;
    state.time+=dt;
    const t=state.time;
    const held=pointer.drag!==null;
    if(tilt){
      tilt.setActive(timeline.position<.574);
      tilt.step(dt,held);
    }
    const hover=pointer.inside && pointer.alive>0;
    pointer.alive=Math.max(0,pointer.alive-dt);
    const strength=held?1.65:hover?.47+.54*Math.min(1,pointer.alive*2):0;
    b.power=approach(b.power,strength,strength>b.power?15:4.7,dt);
    b.radius=(held?162:136)*Math.max(1,Math.min(1.34,.55/state.scale));
    b.x=approach(b.x,pointer.x,40,dt);
    b.y=approach(b.y,pointer.y,40,dt);
    b.vx*=Math.exp(-dt*12);b.vy*=Math.exp(-dt*12);
    b.spin=approach(b.spin,.37*Math.sin(.82*t)+.41,4,dt);
    if(b.power>.002)state.wind=2.25;
    else if(state.wind>0){ state.wind=Math.max(0,state.wind-dt);if(!state.wind)cloud.drift.fill(0); }
    while(state.waves.length && t-state.waves[0].time>2.42)state.waves.shift();
    const tx=held?pointer.dyaw:pointer.inside?pointer.aimX*.087:0;
    const ty=held?pointer.dpitch:pointer.inside?-pointer.aimY*.070:0;
    const acc=held?123:20,drag=held?18.9:6.3;
    sy+=dt*(acc*(tx-yaw)-drag*sy);
    sp+=dt*(acc*(ty-pitch)-drag*sp);
    yaw=clamp(yaw+dt*sy,-1.47,1.47);
    pitch=clamp(pitch+dt*sp,-.92,.92);
    panX=approach(panX,held?pointer.dyaw*28:tx*37,held?11:4,dt);
    panY=approach(panY,held?-pointer.dpitch*23:-ty*39,held?11:4,dt);
    const roll=1-.65*state.scene.ring-.23*state.scene.letters;
    state.yaw=(yaw+.027*Math.sin(t*.38)+.009*Math.cos(.26*t))*roll;
    state.pitch=(pitch+.021*Math.sin(t*.41+.14))*roll;
    state.panX=panX+2.35*Math.sin(.34*t);
    state.panY=panY+6.6*Math.sin(.62*t-.48);
  }
  function draw(stamp) {
    frame=0;
    if(!visible||document.hidden||blocked||!root.isConnected)return;
    const elapsed=lastTime?Math.max(0,(stamp-lastTime)*.001):1/60;
    if(!forceDraw && elapsed<(renderer.isGL?.0093:.025)) {request();return;}
    lastTime=stamp;
    const dt=Math.min(.05,elapsed);
    state.scene=timeline.update(dt,stamp,paused);
    flipTick(dt);step(paused?0:dt);
    if(cloud){
      const count=projectCloud(cloud,state,paused?0:dt);
      renderer.draw(cloud.points,count,state);
    }
    forceDraw=false;
    if(!paused||flipping||timeline.inMotion)request();
  }
  function locate(event) {
    const box=rect(), x=event.clientX-box.left, y=event.clientY-box.top;
    pointer.aimX=x/box.width*2-1; pointer.aimY=y/box.height*2-1;
    const mx=(x-box.width*.5)/state.scale,my=(y-box.height*.5)/state.scale;
    const now=clock(),dt=now-pointer.stamp;
    if(pointer.inside&&dt>0&&dt<.20) {
      b.vx=clamp(b.vx*.48+.52*(mx-pointer.x)/Math.max(.006,dt),-1100,1100);
      b.vy=clamp(b.vy*.48+.52*(my-pointer.y)/Math.max(.006,dt),-1100,1100);
    }else if(!pointer.inside||dt>.35){
      b.x=mx;b.y=my;b.vx=b.vy=0;
    }
    pointer.x=mx;pointer.y=my;pointer.stamp=now;pointer.inside=true;pointer.alive=1.1;
    if(pointer.drag!==null){
      const dx=mx-pointer.pressedX,dy=my-pointer.pressedY;
      pointer.travel=Math.max(pointer.travel,Math.hypot(dx,dy)*state.scale);
      pointer.dyaw=1.39*Math.tanh((ey+dx*.00335)/1.39);
      pointer.dpitch=.86*Math.tanh((ep-dy*.00272)/.86);
      if(pointer.travel>9)root.setAttribute('data-explored','');
    }
  }
  function pushWave(x=0,y=0,power=1){
    if(paused)return;
    state.waves.push({x,y,time:state.time,power});
    if(state.waves.length>3)state.waves.shift();
    redraw();
  }
  canvas.addEventListener('pointerdown',event=>{
    if(paused||pointer.drag!==null||!event.isPrimary||event.button!==0)return;
    locate(event);pointer.pressedX=pointer.x;pointer.pressedY=pointer.y;
    ey=yaw;ep=pitch;pointer.dyaw=yaw;pointer.dpitch=pitch;pointer.travel=0;pointer.drag=event.pointerId;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(!event.isPrimary || paused || (pointer.drag!==null&&pointer.drag!==event.pointerId))return;
    locate(event);
  });
  function release(event){
    if(event.pointerId!==pointer.drag)return;
    const tap=event.type==='pointerup' && pointer.travel<7;
    pointer.drag=null;
    if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    if(tap)pushWave(pointer.x,pointer.y);
    else if(event.type==='pointerup') {
      sy+=clamp(b.vx*.00064,-.84,.84); sp-=clamp(b.vy*.00044,-.45,.45);
      pointer.alive=.28;
    }
    if(event.pointerType!=='mouse'||Math.abs(pointer.aimX)>1||Math.abs(pointer.aimY)>1)pointer.inside=false;
  }
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('pointerleave',()=>{if(pointer.drag===null){pointer.inside=false;pointer.alive=0;}});
  function resetPointer(){pointer.drag=null;pointer.alive=0;pointer.inside=false;}
  window.addEventListener('blur',resetPointer);
  function switchSky(){setSky(!night);}
  function toggleMotion(){setPaused(!paused);}
  function presentation(on){
    gallery=on;state.gallery=on;
    root.toggleAttribute('data-gallery',on);
    fullscreen.setAttribute('aria-label',on?'Exit presentation mode':'Enter presentation mode');
    redraw();
  }
  function expand(){
    if(!visible)return;
    if(gallery){
      presentation(false);
      if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
      return;
    }
    // Keep a clean view even when a host does not allow native fullscreen.
    presentation(true);
    if(document.fullscreenEnabled&&root.requestFullscreen)root.requestFullscreen().catch(()=>{});
  }
  sky.addEventListener('click',switchSky);
  motion.addEventListener('click',toggleMotion);
  fullscreen.addEventListener('click',expand);
  document.addEventListener('fullscreenchange',()=>{
    if(document.fullscreenElement===root)nativeActive=true;
    else if(nativeActive){nativeActive=false;presentation(false);}
    screenSize();
  });
  window.addEventListener('keydown',e=>{
    if(blocked||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented)return;
    const key=e.key.toLowerCase();
    if(e.target?.matches('input, textarea, select, [contenteditable=true]'))return;
    if(e.target?.closest('button,a')&&(key===' '||key==='enter'))return;
    if(key==='m'&&!e.repeat)switchSky();
    else if(key==='p'&&!e.repeat)toggleMotion();
    else if(key==='f'&&!e.repeat&&timeline.position<1.6)expand();
    else if(key==='enter'&&!e.repeat&&visible)pushWave(46,-65);
    else if((key==='arrowleft'||key==='arrowright')&&visible){
      if(timeline.onOrbit)timeline.step(key==='arrowleft'?-1:1);
      else if(!paused)sy+=key==='arrowright'?2.35:-2.35;
    }
    else if(key==='escape'&&gallery){resetPointer();expand();}
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frame);frame=0;resetPointer();tilt?.setActive(false);}
    else{lastTime=0;redraw();}
  });
  if('ResizeObserver' in window)new ResizeObserver(screenSize).observe(canvas);
  window.addEventListener('resize',screenSize);
  window.addEventListener('pagehide',()=>tilt?.setActive(false));
  window.addEventListener('pageshow',()=>{lastTime=0;screenSize();redraw();});
  canvas.addEventListener('field-restored',redraw);
  media.addEventListener?.('change',()=>setPaused(media.matches));
  timeline.redraw=redraw;
  timeline.resetFocus=()=>{if(gallery)expand();};
  skyLabels();motionLabels();screenSize();redraw();
  return {
    redraw,screenSize,pushWave,
    block(value) {
      blocked=value;resetPointer();
      if(blocked){cancelAnimationFrame(frame);frame=0;tilt?.setActive(false);}
      else {lastTime=0;redraw();}
    }
  };
}
