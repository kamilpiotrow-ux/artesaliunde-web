(function(){
  'use strict';
  const root=document.documentElement;
  const $=(selector,where=document)=>where.querySelector(selector);
  const all=(selector,where=document)=>Array.from(where.querySelectorAll(selector));
  const icon=id=>'<svg aria-hidden="true" class="icon"><use href="#'+id+'"/></svg>';
  const idOf=i=>String(i+1).padStart(2,'0');
  const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
  const mix=(a,b,s)=>a+(b-a)*s;
  const count=projects.length;
  const cycle=k=>((k%count)+count)%count;
  const href=p=>p.url||'#'+p.id;
  const audio=createSoundscape();
  const reel=$('.reel'),stage=$('.stage'),gallery=$('.gallery'),panel=$('#panel');
  const caption=$('.project-controls'),focusLink=$('.focus-link');
  const sub=$('.name-sub'),invitation=$('.scroll-invite'),motto=$('.motto'),hud=$('.foot-hud');
  const actions=$('.orbit-readout');
  const menu=$('.major'),preferences=window.matchMedia('(prefers-reduced-motion: reduce)');
  $('[data-cabinet]').innerHTML=experiments.map((item,i)=>'<article class="study-item">'+engraving(i)+'<h3>'+item.name+'</h3><p>'+item.copy+'</p></article>').join('');
  $('.prints').innerHTML=projects.map((p,i)=>
    '<a class="print" draggable="false" href="'+href(p)+'" data-print="'+i+'" aria-label="'+p.name+'">'+
    '<span class="print-face">'+artwork(p)+'<span aria-hidden="true" class="print-name">'+p.name+'</span></span></a>').join('');
  const prints=all('.print');
  function getTop(el){
    const y=el.getBoundingClientRect().top+window.scrollY;
    // A sticky sheet is visible before the reel ends. Jump to its normal flow position.
    const sheet=el.closest('.paper');
    if(sheet && getComputedStyle(sheet).position==='sticky'){
      return y+reel.getBoundingClientRect().bottom-sheet.getBoundingClientRect().top;
    }
    return y;
  }
  let active=-1,phase=0,spin=0,bob=0,lastScroll=0,first=true;
  let metrics=null,section='',lockedSlot=null;
  let restSpin=null;
  // Only the project carousel settles to a full print. All the intermediate
  // positions of the monogram, name and expanding orbit remain available.
  function fromRest(value,seat,reach){
    if(!seat)return value;
    const distance=value-seat.input;
    const corrected=value+(seat.output-seat.input)*(1-smooth(0,reach,Math.abs(distance)));
    return distance<0?Math.min(seat.output,corrected):Math.max(seat.output,corrected);
  }
  function describe(index){
    if(active===index)return;
    const project=projects[index];active=index;
    $('.focus-label').textContent=project.kind;
    $('.focus-status').textContent=project.status;
    $('.focus-line').textContent=project.line;
    $('span',focusLink).textContent=project.name;
    focusLink.setAttribute('href',href(project));
    $('.count.current').textContent=idOf(index);
    $('.count-index').style.setProperty('--progress',((index+1)*100/count)+'%');
    prints.forEach((card,i)=>{
      card.classList.toggle('current',i===active);
      card.setAttribute('aria-label',(i===active?'Open ':'Bring forward ')+projects[i].name);
      card.tabIndex=i===active?0:-1;
    });
  }
  describe(0);
  function markNav(){
    if(!metrics)return;
    const y=window.scrollY;
    // The pinned scene starts at the top and leaves with the reel's bottom.
    // Its position is known even under a modal or between resize events.
    const inView=y<metrics.end+metrics.h;
    if(inView&&!timeline.inView)first=true;
    timeline.inView=inView;
    stage.classList.toggle('at-origin',y<metrics.unit*.075);
    root.toggleAttribute('data-page',y>metrics.end+5);
    const anchor=(y+window.innerHeight>=document.documentElement.scrollHeight-4 ||
      $('#contact').getBoundingClientRect().top<Math.min(metrics.h,window.innerHeight)*.44)?'#contact':
      y>metrics.end+metrics.h*.56?'#about':y>metrics.unit*2.08?'#projects':'';
    if(anchor!==section){
      section=anchor;
      for(const a of all('a',menu)){
        if(a.hash===section)a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      }
    }
  }
  function chapter(scene){
    if(root.dataset.scene===scene)return;
    root.dataset.scene=scene;
    const open=scene==='orbit';
    if(open)timeline.resetFocus?.();
    gallery.inert=!open;
    hud.inert=open;
    const label=scene==='name'?'Explore projects':'Scroll to unfold';
    $('span',invitation).textContent=label;
    invitation.href=scene==='name'?'#projects':'#name';
  }
  // The actual scroll position remains the source of truth. No wheel events
  // are swallowed. The camera and the six prints share one damped timeline.
  const timeline={
    position:0,onOrbit:false,inMotion:false,inView:true,
    layout(w,h,scale){
      const phone=w<700,flat=w>h&&h<=550;
      const narrow=w/h<1.028;
      const unit=fieldJourney.distance(w,h);
      const stride=clamp(.689*h,306,875);
      const start=fieldJourney.orbit*unit;
      const end=Math.round(start+(count-1)*stride+.42*clamp(.79*h,335,1160));
      const ry=h*(flat?.196:narrow?.215:.219);
      const cy=h*(flat?.438:narrow?.401:.414);
      const rx=Math.min(w*(phone&&narrow?.35:.374),h*.807);
      const bendY=narrow?ry*.321:0;
      const skew=Math.min(.073,ry*.16/rx);
      const card=Math.min(w*(phone&&narrow?.557:narrow?.429:.295),h*(flat?.351:narrow?.292:.443),640);
      const centerHeight=Math.min(h*(flat?.195:.24),w*.281,2*ry-card/1.745-12);
      const small=clamp(centerHeight/(805*scale),.165,.59);
      const nameUnit=Math.min(w*(phone?.895:w<1000?.827:.74)/2820,h*.54/1150);
      const ratio=nameUnit/scale;
      const prev=metrics,previousY=window.scrollY;
      metrics={w,h,unit,stride,start,end,rx,ry,cy,skew,bendY,card,flat,narrow,small,ratio};
      reel.style.height=(end+h)+'px';
      stage.style.setProperty('--card-w',card+'px');
      stage.style.setProperty('--caption-y',(flat?86.4:narrow?80.6:h<651?87:86)+'%');
      sub.style.top=Math.min(h*(flat?.757:phone?.706:.795),h*.475+555*nameUnit+clamp(.053*h,20,61))+'px';
      // Hold the same exhibit while rotating a phone or resizing a desktop.
      if(prev && (stride!==prev.stride||unit!==prev.unit||prev.h!==h)){
        const y=previousY;
        let to;
        if(y>prev.end)to=y+(end+h-prev.end-prev.h);
        else if(y>=prev.start)to=start+(lockedSlot??((y-prev.start)/prev.stride))*stride;
        else to=y*unit/prev.unit;
        if(Math.abs(to-window.scrollY)>.5)window.scrollTo({top:to,behavior:'instant'});
      }
      markNav();
    },
    step(direction){
      if(panel.open)return;
      const from=lockedSlot??active;
      const next=cycle(from+direction);
      if(next-from!==direction)spin+=next-from-direction;
      choose(next);
    },
    update(dt,stamp,paused){
      const {h,unit,start,end,stride,rx,ry,cy,skew,bendY,small,ratio,narrow,flat}=metrics;
      const y=Math.max(0,window.scrollY);
      const jump=first||paused;
      first=false;
      const targetPhase=fieldJourney.position(y,unit,paused&&preferences.matches);
      const raw=clamp((y-start)/stride,0,count-1);
      const still=stamp-lastScroll>235||paused;
      if(still&&restSpin?.input!==raw)restSpin={input:raw,output:Math.round(raw)};
      const targetSpin=lockedSlot??fromRest(raw,restSpin,.64);
      phase=mix(phase,targetPhase,jump?1:1-Math.exp(-9*dt));
      spin=mix(spin,targetSpin,jump?1:1-Math.exp(-10*dt));
      if(Math.abs(targetSpin-spin)<.0008)spin=targetSpin;
      if(Math.abs(targetPhase-phase)<.0008)phase=targetPhase;
      timeline.position=phase;
      timeline.inMotion=!jump&&(phase!==targetPhase||targetSpin!==spin);
      const {arrive,leave,letters,push,tag,retreat,ring,enter}=fieldJourney.pose(phase);
      const zoom=mix(1+push,small,retreat);
      const coreShift=mix(-h*.025*letters,cy-h*.5,retreat);
      const raise=h*ring*(narrow?.015:flat?.015:.026);
      const turn=-spin*tau/count+.38*(1-enter);
      const onOrbit=enter>.58;
      timeline.onOrbit=onOrbit&&y<=end+.22*h;
      chapter(onOrbit?'orbit':phase>.88?'name':'field');
      const opacity=(el,value)=>{
        const alpha=String(Math.round(value*1000)/1000);
        if(el.style.opacity!==alpha)el.style.opacity=alpha;
      };
      opacity(sub,tag);opacity(motto,1-smooth(.25,.68,phase));
      opacity(hud,1-smooth(.1,.58,enter));
      opacity(gallery,enter);
      if(gallery.classList.contains('ready')!==(enter>0))gallery.classList.toggle('ready',enter>0);
      if(enter>0){
        const focus=cycle(Math.round(spin));
        describe(focus);
        const info=smooth(.44,.95,enter);
        opacity(caption,info);opacity(actions,info);
        if(!paused)bob+=dt;
        for(let i=0;i<count;i++){
          const theta=i*tau/count+turn;
          const sn=Math.sin(theta),z=Math.cos(theta),depth=(z+1)/2;
          const flight=.93+.07*enter;
          const lift=Math.sin(i*1.618+bob*.841)*(1.12-.85*depth)*Math.min(7,h*.0082);
          const x=rx*sn*flight;
          const offset=ry*z*flight-skew*x-bendY*sn*sn+lift;
          const y=cy-h/2+offset;
          const size=(narrow?.365+.635*depth**2.5:.427+.573*depth**1.52)*(.19+.81*enter);
          const tilt=sn*(narrow?-43:-33);
          const angle=-(2.87+2.3*(1-depth))*sn+(1-enter)*10*sn;
          const style=prints[i].style;
          style.transform='translate3d(calc(-50% + '+x.toFixed(2)+'px),calc(-50% + '+y.toFixed(2)+'px),0) perspective(1150px) rotateZ('+angle.toFixed(2)+'deg) rotateY('+tilt.toFixed(2)+'deg) scale('+size.toFixed(4)+')';
          style.setProperty('--z',String(1+Math.round(depth*7)));
          style.setProperty('--op',String((.58+.42*depth).toFixed(3)));
        }
      }
      return {letters,arrive,leave,zoom,ratio,ring,turn,rx,ry,skew,bendY,raise,coreShift};
    }
  };
  const field=mountField(root,timeline);

  function choose(index){
    const y=metrics.start+metrics.stride*index;
    lockedSlot=index;restSpin=null;
    window.scrollTo({top:y,behavior:'instant'});
    field.redraw();
  }
  window.addEventListener('scroll',()=>{
    lastScroll=performance.now();
    if(lockedSlot!==null&&Math.abs(window.scrollY-(metrics.start+metrics.stride*lockedSlot))>1.5)lockedSlot=null;
    markNav();field.redraw();
  },{passive:true});
  $('.orbit-arrow.prev').addEventListener('click',()=>timeline.step(-1));
  $('.orbit-arrow.next').addEventListener('click',()=>timeline.step(1));
  let drag=null,suppress=0;
  stage.addEventListener('pointerdown',event=>{
    if(!timeline.onOrbit||!event.isPrimary||event.button!==0||event.target.closest('button,.project-controls,.orbit-readout'))return;
    drag={x:event.clientX,y:event.clientY,id:event.pointerId};
  });
  stage.addEventListener('dragstart',e=>e.preventDefault());
  window.addEventListener('pointerup',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    drag=null;
    if(Math.abs(dx)>Math.max(46,Math.abs(dy)*1.3)&&timeline.onOrbit){
      suppress=performance.now()+240;timeline.step(dx>0?-1:1);
    }
  });
  window.addEventListener('pointercancel',()=>{drag=null;});
  stage.addEventListener('click',event=>{
    if(performance.now()<suppress){event.stopPropagation();event.preventDefault();return;}
    const card=event.target.closest('[data-print]');
    if(!card||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const index=Number(card.dataset.print);
    if(index===active)return;
    event.preventDefault();event.stopPropagation();
    if(index-active>count/2)spin+=count;
    if(index-active<-count/2)spin-=count;
    choose(index);
  },true);

  const dialogContent=$('.panel-content');
  const dialogTitle=$('.panel-heading');
  const closeButton=$('.close',panel);
  const music=$('.music-controls'),homeForMusic=music.parentElement;
  let moveSlide=null,sheetID=null,caller=null;
  function showPanel(label,html,id){
    if(!panel.open){
      caller=document.activeElement;
      field.block(true);
      closeButton.before(music);
    }
    else if(sheetID!==id){audio.stopPreview();}
    sheetID=id;
    dialogTitle.textContent=label;
    dialogContent.innerHTML=html;
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;closeButton.focus({preventScroll:true});
  }
  function hidePanel(){
    if(!panel.open)return;
    panel.close();
    homeForMusic.prepend(music);
    audio.stopPreview();
    moveSlide=null;sheetID=null;
    dialogContent.replaceChildren();
    field.block(false);
    if(caller?.isConnected)caller.focus({preventScroll:true});
    caller=null;
  }
  function openIndex(){
    moveSlide=null;
    const items=projects.map((p,i)=>'<a class="index-item" href="'+href(p)+'"><span class="ii-key">'+idOf(i)+'</span>'+artwork(p)+
      '<span class="ii-title">'+p.name+'</span><span class="ii-kind">'+p.kind+'</span>'+icon('out')+'</a>').join('');
    showPanel('Artes Aliunde',
      '<div class="index-bar"><h2 id="panel-title">Projects</h2><a href="gamelab/">Inside GameLab '+icon('out')+'</a></div>'+
      '<nav aria-label="All projects">'+items+'</nav>'+
      '<nav class="index-links" aria-label="Page links"><a href="#origin">The Field</a><a href="#projects">Project orbit</a><a href="#about">About</a><a href="#experiments">Cabinet of Experiments</a><a href="#contact">Contact</a></nav>',
      'index');
  }
  for(const b of all('[data-index]'))b.addEventListener('click',openIndex);
  closeButton.addEventListener('click',hidePanel);
  panel.addEventListener('cancel',e=>{
    e.preventDefault();
    const zoomed=$('.print-detail[aria-pressed="true"]',panel);
    if(zoomed)zoomed.click();else hidePanel();
  });
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return;
    const b=panel.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)hidePanel();
  });
  panel.addEventListener('keydown',e=>{
    if(!moveSlide||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,textarea,select'))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();moveSlide(e.key==='ArrowRight'?1:-1);
    }
  });
  function details(project){
    if(project.url){window.location.assign(project.url);return;}
    const n=project.slides.length;
    const tracks=project.tracks?'<ol class="tunes">'+project.tracks.map(([key,title,album,time],i)=>{
      const label='Play · '+time;
      return '<li><button type="button" class="tune" aria-pressed="false" data-track="'+key+'" data-label="'+label+'" data-slide="'+i+'"><span><strong>'+title+
      '</strong><small>'+album+'</small></span><span class="play">'+label+'</span></button></li>';
    }).join('')+'</ol>':'';
    const art='<figure class="sheet-media"'+(project.square?' data-square':project.prints?' data-apparel':'')+'><div class="slide-frame"></div>'+
      (n>1?'<figcaption class="slide-arrows"><button type="button" aria-label="Previous image">'+icon('arrow')+'</button><span class="slide-caption" aria-live="polite"></span><button type="button" aria-label="Next image">'+icon('arrow')+'</button></figcaption>':'')+'</figure>';
    const external=project.link.startsWith('https://')?' target="_blank" rel="noopener noreferrer"':'';
    showPanel(project.kind,'<div class="project-sheet">'+art+'<div class="sheet-info"><div class="meta">'+project.status+
      '</div><h2 id="panel-title">'+project.name+'</h2>'+project.paragraphs.map(p=>'<p>'+p+'</p>').join('')+tracks+
      '<a class="line-link" href="'+project.link+'"'+external+'>'+project.action+' '+icon('out')+'</a></div></div>',project.id);
    let at=0;
    const frame=$('.slide-frame',panel);
    moveSlide=change=>{
      at=(at+change+n)%n;
      const [asset,label,alt=label]=project.slides[at];
      const picture=asset==='@motor'?artwork(project):'<img src="assets/media/'+asset+'.webp" alt="'+alt+'">';
      if(project.prints){
        const {scale,x,y}=project.prints[at];
        const restoreFocus=frame.contains(document.activeElement);
        frame.innerHTML='<button type="button" class="print-detail" aria-pressed="false" aria-label="Print detail · '+label+'" title="Enlarge the print">'+picture+
          '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6"/><path class="plus" d="M10 7v6"/></svg></button>';
        const zoom=$('.print-detail',frame);
        zoom.style.setProperty('--detail','scale('+scale+') translate('+x+'%, '+y+'%)');
        zoom.addEventListener('click',()=>{
          const wasZoomed=zoom.getAttribute('aria-pressed')==='true';
          zoom.setAttribute('aria-pressed',String(!wasZoomed));
          zoom.title=wasZoomed?'Enlarge the print':'Show the full photo';
        });
        if(restoreFocus)zoom.focus({preventScroll:true});
      }else frame.innerHTML=picture;
      if(n>1)$('.slide-caption',panel).textContent=(at+1)+' / '+n+'   '+label;
    };
    all('.slide-arrows button',panel).forEach((el,i)=>el.addEventListener('click',()=>moveSlide(i===0?-1:1)));
    all('.tune',panel).forEach(el=>el.addEventListener('click',()=>moveSlide(+el.dataset.slide-at)));
    moveSlide(0);audio.show();
  }

  function go(hash,instant=false,focus=false){
    const key=hash.slice(1);
    const i=projects.findIndex(p=>p.id===key);
    if(i>=0){
      if(instant)choose(i);
      details(projects[i]);return;
    }
    const link=document.getElementById(key);
    if(!link&&key!=='name')return;
    hidePanel();
    let top=0;
    if(key==='name')top=metrics.unit;
    else if(key==='projects')top=metrics.start;
    else if(key!=='origin')top=getTop(link)-Math.min($('#mast').offsetHeight*.53,54);
    const leaving=window.scrollY>metrics.end;
    const far=Math.abs(top-window.scrollY)>Math.max(metrics.h*2.99,metrics.start+1);
    const direct=instant||preferences.matches||root.dataset.paused==='true'||far;
    if(instant||far||leaving&&key==='projects')first=true;
    lockedSlot=null;
    window.scrollTo({top,behavior:direct?'instant':'smooth'});
    field.redraw();
    if(focus){
      const target=key==='projects'?focusLink:key==='name'?invitation:link;
      if(target){
        if(!target.matches('a,button'))target.tabIndex=-1;
        if(key==='projects'){
          const focusProject=()=>{if(!gallery.inert)focusLink.focus({preventScroll:true});};
          if(!gallery.inert)focusProject();
          else setTimeout(focusProject,direct?80:900);
        }else target.focus({preventScroll:true});
      }
    }
  }
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
    const a=event.target.closest('a[href^="#"]');
    if(!a)return;
    event.preventDefault();go(a.hash,false,event.detail===0);
  });
  window.addEventListener('hashchange',()=>go(location.hash||'#origin',true));
  if(location.hash)requestAnimationFrame(()=>{
    go(location.hash,true);
    // Opening a game from GameLab is a one-off deep link. Closing its sheet
    // should not leave a hash that reopens the dialog on the next visit.
    try{history.replaceState(null,'',location.pathname+location.search);}catch(_){}
  });
  let messageTimer=0;
  $('.copy').addEventListener('click',async()=>{
    const email=$('.contact-primary a').href.slice(7);
    let copied=false;
    try{await navigator.clipboard.writeText(email);copied=true;}catch(_){
      const selection=window.getSelection();
      const range=document.createRange();range.selectNodeContents($('.contact-primary a').firstChild);
      selection.removeAllRanges();selection.addRange(range);
      try{copied=document.execCommand('copy');}catch(_){}
      if(copied)selection.removeAllRanges();
    }
    $('.copy-status').textContent=copied?'Address copied.':'Address selected. Use your device’s Copy command.';
    clearTimeout(messageTimer);
    messageTimer=setTimeout(()=>{$('.copy-status').textContent='';},2900);
  });
})();
