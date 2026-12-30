// Relative rotations only. No compass heading, location or stored readings.
function createFieldTilt(root) {
  const button=root.querySelector('.aa-tilt');
  const status=root.querySelector('.tilt-status');
  const mobile=navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Tablet|Windows Phone/i.test(navigator.userAgent)
    || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
    || (matchMedia('(pointer:coarse) and (hover:none)').matches && !/Windows NT|CrOS|X11/.test(navigator.userAgent));
  const motion=window.DeviceMotionEvent;
  if(!button || !mobile || !(navigator.maxTouchPoints>0 || 'ontouchstart' in window) || !window.isSecureContext || !motion)return null;

  const canAsk=typeof motion.requestPermission==='function';
  const label=button.querySelector('span');
  const pose={pitch:0,yaw:0,roll:0};
  let active=false, listening=false, mode='probe', samples=0;
  let probeTimer,noticeTimer;
  let x=0,y=0,z=0,w=1,last=0,moved=0,screenAngle;
  const angle=()=>screen.orientation?.angle ?? window.orientation ?? 0;
  function reset(){
    x=y=z=last=moved=0;w=1;screenAngle=angle();
  }
  function show(){
    button.hidden=!active || mode==='probe' || mode==='unavailable';
    button.disabled=mode==='asking' || mode==='starting';
    button.dataset.tilt=mode;
    button.setAttribute('aria-pressed',String(mode==='on'));
    label.textContent=mode==='on'?'Tilt on':mode==='off'?'Tilt off':'Tilt';
    button.title=mode==='on'?'Turn off tilt':mode==='off'?'Turn on tilt':'Allow motion to move The Field';
  }
  function notice(text){
    clearTimeout(noticeTimer);
    status.textContent=text;
    noticeTimer=setTimeout(()=>{status.textContent='';},4200);
  }
  function stop(){
    clearTimeout(probeTimer);
    if(listening)window.removeEventListener('devicemotion',read);
    listening=false;reset();
  }
  function listen(){
    if(!active || listening || mode==='off' || mode==='unavailable' || mode==='ask' || mode==='asking')return;
    reset();samples=0;listening=true;
    window.addEventListener('devicemotion',read,{passive:true});
    // Browsers can already deliver samples even when requestPermission exists.
    // Probe silently first. Only the Tilt button may open a permission sheet.
    probeTimer=setTimeout(()=>{
      if(mode==='probe' && canAsk && samples===0)mode='ask';
      else {
        if(mode==='starting')notice('No gyroscope signal. You can still drag the initials.');
        mode='unavailable';
      }
      stop();show();
    },mode==='probe' && canAsk ? 850 : 3000);
  }
  function read(e){
    const r=e.rotationRate;
    if(mode==='probe')samples++;
    // Accelerometer-only devices can deliver a rotationRate with null fields.
    if(!r || !Number.isFinite(r.alpha) || !Number.isFinite(r.beta) || !Number.isFinite(r.gamma))return;
    if(last===0){
      clearTimeout(probeTimer);
      if(mode!=='on'){mode='on';show();}
    }
    const now=performance.now();
    if(screenAngle!==angle() || now-last>250)reset();
    const dt=Math.min(.066, (last ? now-last : e.interval || 16.67)*.001);
    last=now;
    // Unlike deviceorientation, rotationRate reports X, Y, Z in that order.
    const speed=Math.hypot(r.alpha,r.beta,r.gamma);
    if(speed<.75 || speed>1440 || !(dt>0))return;
    moved=now;
    const a=screenAngle*Math.PI/180, c=Math.cos(a),s=Math.sin(a);
    const half=speed*dt*Math.PI/360, scale=Math.sin(half)/speed;
    const dx=(c*r.alpha-s*r.beta)*scale,dy=(s*r.alpha+c*r.beta)*scale;
    const dz=r.gamma*scale,dw=Math.cos(half);
    // Compose short rotations in the device frame. A full turn crosses
    // neither an Euler angle discontinuity nor a pole in portrait mode.
    const X=w*dx+x*dw+y*dz-z*dy, Y=w*dy+y*dw+z*dx-x*dz;
    const Z=w*dz+z*dw+x*dy-y*dx, W=w*dw-x*dx-y*dy-z*dz;
    const n=1/Math.hypot(X,Y,Z,W);
    x=X*n;y=Y*n;z=Z*n;w=W*n;
  }
  button.addEventListener('click',async()=>{
    if(!active || button.disabled)return;
    if(mode==='on'){
      mode='off';stop();show();return;
    }
    if(mode==='ask'){
      mode='asking';show();
      try{
        if(await motion.requestPermission()!=='granted')throw new Error('Motion unavailable');
      }catch{
        mode='unavailable';show();
        notice('Motion access is off. You can still drag the initials.');
        return;
      }
    }
    mode='starting';show();listen();
  });
  return {
    pose,
    setActive(value){
      if(value===active)return;
      active=value;
      if(active)listen();
      else {
        stop();
        pose.pitch=pose.yaw=pose.roll=0;
        status.textContent='';
      }
      show();
    },
    step(dt,held){
      // Settle back to the original composition at rest. The finger takes
      // priority during a drag, so a moving hand never fights the gesture.
      if(moved && (held || performance.now()-moved>1100))reset();
      const f=1-Math.exp(-(moved?14:held?8:3.1)*dt);
      // The skew part of a rotation stays continuous through 360 degrees.
      // Bound the response to keep both A's legible even on a fast turn.
      pose.pitch+=(-.45*Math.tanh(3.9*w*x)-pose.pitch)*f;
      pose.yaw+=(.57*Math.tanh(4.1*w*y)-pose.yaw)*f;
      pose.roll+=(.25*Math.tanh(4.2*w*z)-pose.roll)*f;
    }
  };
}
