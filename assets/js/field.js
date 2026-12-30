// Model space is 1536 by 1024 units at the reference view. Both letters are
// sampled as rounded volumes. No artwork or texture is used for their outlines.
const tau=Math.PI*2;
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));
// A sample every 0.011 degrees keeps subpixel precision even in the outer
// folds of the silk, without calling transcendental functions per vertex.
const angleUnit=32768/tau;
const sineTable=Float32Array.from({length:32768},(_,i)=>Math.sin(i/angleUnit));
const waveSin=x=>sineTable[(x*angleUnit)&32767];
const waveCos=x=>sineTable[(((x*angleUnit)|0)+8192)&32767];
function buildCloud(quality,span) {
  let bits=302041197;
  function rand() {
    bits^=bits<<13; bits^=bits>>>17; bits^=bits<<5;
    return (bits>>>0)/4294967296;
  }
  const gauss=()=>rand()+rand()+rand()+rand()+rand()+rand()-3;
  const seats=[];
  // Each record stores the rest position, diameter, opacity, hue, phase,
  // mobility, group, transverse parameter, secondary phase and luminosity.
  function add(x,y,z,diam,alpha,tint,free,kind,v=0,rise=0) {
    seats.push(x,y,z,diam,alpha,tint,rand()*tau,free,kind,v,rand()*tau,rand(),rise);
  }
  function letter(cx,top,h,front) {
    const wide=front?1.005:1;
    const foot=t=>Math.pow(Math.max(0,(t-.810)/.190),4.3);
    // Outer faces, fine hairline, thicks and bracketed serifs.
    const left=t=>-11-193*t-94*foot(t);
    const li=t=>11-190*t+82*foot(t);
    const right=t=>15+207*t+(front?74:4)*foot(t);
    const ri=t=>-65+198*t-(front?72:5)*foot(t);
    const count=Math.floor(15900*quality);
    for(let i=0;i<count;) {
      const px=rand()*632-316, u=rand();
      const isBase=u>.987;
      const isBar=u>.557 && u<.590;
      const baseT=isBase?1:u;
      const L=left(baseT)-(isBase?7:0),R=right(baseT)+(isBase&&front?8:0);
      if(px<L||px>R)continue;
      const innerL=li(baseT)+(isBase?6:0),innerR=ri(baseT)-(isBase&&front?8:0);
      if(px>innerL && px<innerR && !isBar)continue;
      const hair=px<=innerL;
      const bar=isBar && px>innerL && px<innerR;
      const thick=!(bar||hair);
      const dissolve=!front&&thick?clamp((u-.71)*3.45,0,1):0;
      if(thick && rand()<.28+.61*dissolve)continue;
      const x=cx+px*wide, y=top+u*h;
      const loose=rand();
      const free=(loose<.635?rand()**3*.082:rand()**1.65*1.16+.065)+dissolve*.34;
      const fuzz=(bar?1.7:hair?2.25:3.3)+free*(thick?71:bar?26:57)+Math.max(0,.1-u)*50;
      let z=(front?14:-15)+(rand()*2-1)*(bar?18:hair?22:34)+free*gauss()*80;
      z+=8*Math.sin(.014*y+front);
      const lum=rand();
      const central=Math.exp(-(x-52)*(x-52)/19600-(y+38)*(y+38)/29000);
      let tint=(rand()-.5)*.24;
      if(rand()<.09+.66*central)tint=.2+rand()*.72;
      else if(rand()<.12)tint=-.16-rand()*.55;
      const diam=(1.06+1.36*lum+.52*rand())*(1-.16*Math.min(.94,free));
      const alpha=(.64+.35*rand())*(1-.26*Math.min(1,free))*(1-.53*dissolve);
      add(x+gauss()*fuzz,y+gauss()*fuzz,z,diam,alpha,tint,free,front?1:0);
      i++;
    }
  }
  letter(-142,-421,505,false);
  letter(118,-105,487,true);
  // A cubic centreline sampled in depth. Its two offset flowing sheets
  // twist in opposite directions and narrow as they meet at the two As.
  const path=[
    [-2600, 40],[-1900, -72],[-1510, 31],[-1190, -42],[-890, 25],
    [-749, 6],[-548,-77],[-374,-18],[-175,119],[-48,67],[62,-20],
    [170,-64],[346,22],[442,57],[614,-30],[810,-84],[940,-80],
    [1280,-31],[1520,-66],[1980,64],[2600,0]
  ];
  const nightPath=path.map(pair=>pair.slice());
  [ -94,-199,-278,-339,-319,-220 ].forEach((value,i)=>nightPath[i+11][1]=value);
  function strand(x,curve=path) {
    let a=1;while(a<curve.length-3 && x>curve[a+1][0])a++;
    const p0=curve[a-1],p1=curve[a],p2=curve[a+1],p3=curve[a+2];
    let len=p2[0]-p1[0], k=(x-p1[0])/len;
    const m1=len*(p2[1]-p0[1])/(p2[0]-p0[0]), m2=len*(p3[1]-p1[1])/(p3[0]-p1[0]);
    return (1-k)*(1-k)*((1+2*k)*p1[1]+k*m1)+k*k*((3-2*k)*p2[1]+(k-1)*m2);
  }
  // Two ruled surfaces cross at the central point. Their rows stay legible
  // as the surfaces breathe. At night the right wing rises above the lower one.
  const extent=Math.max(940,Math.min(2300,span+234));
  const step=8.33/Math.sqrt(quality);
  for(let layer=0;layer<2;layer++){
    const rows=Math.max(11,Math.round((layer?21:34)*Math.sqrt(quality)));
    for(let i=-Math.ceil(extent/step);i<=Math.ceil(extent/step);i++){
      const centre=i*step+layer*step*.54;
      const tight=Math.exp(-((centre-66)**2)/18200);
      const y0=strand(centre), delta=strand(centre,nightPath)-y0;
      const under=(centre>62?-104:-21)*(1-Math.exp(-((centre-66)**2)/44000));
      for(let j=0;j<rows;j++){
        const v=2*(j+.5)/rows-1;
        const free=rand()**3;
        const x=centre+gauss()*(.34+2.4*free);
        const y=y0+gauss()*(.50+2.5*free);
        const z=layer?-90+v*60:66+v*139+12*Math.sin(centre*.0075+v*1.25);
        const mint=Math.sin(.0087*centre+2.5*v+.47+layer*2.9);
        const hue=clamp(.17+.85*mint+.70*tight,-1,1);
        const rise=layer?.23*delta+under:delta;
        const alpha=(.68+.31*rand())*(1-.14*v*v)*(layer?.96:1);
        add(x,y,z,1.10+rand()*.93,alpha,hue,free*.22,layer+2,v,rise);
      }
    }
  }
  // The gold filament and its almost imperceptible turbulent wake.
  for(let i=0;i<Math.floor(4140*quality);i++){
    const x=65+gauss()*336, k=rand();
    const y0=strand(x);
    add(x,y0+gauss()*(2.5+k**3*40),64+gauss()*23,.85+1.23*rand(),
      .39+.60*rand(),.35+.65*rand(),k*.18,4,gauss()*.33,strand(x,nightPath)-y0);
  }
  add(62,strand(62),64,1.4,1,.95,0,4,0);
  // Very sparse free grains. They lend depth without turning the field into a starfield.
  for(let i=0;i<Math.floor(1310*quality);i++) {
    const x=gauss()*391, y=gauss()*316;
    add(x,y,gauss()*225,rand()*1.52+.42,.15+.46*rand(),rand()*1.7-.85,rand()*.8+.38,5);
  }
  const rest=new Float32Array(seats), n=rest.length/13;
  return prepareLetters({rest,n,span},quality,rand);
}

// The spring state is in the projection plane. Forces are applied after
// perspective so a brush stroke always meets the grain directly below it.
function projectCloud(cloud, state, dt) {
  const {rest:r,drift,points:p,goals,baseCount}=cloud;
  const scene=state.scene;
  const {letters,arrive,leave,zoom,ratio,ring,turn,rx,ry,skew,bendY,raise}=scene;
  const n=letters>.0001?cloud.n:baseCount;
  const {time:t,scale:s,width,height,lean,brush:b,waves,quality}=state;
  // Rotate the volume before perspective and touch projection. Fade back
  // to the original camera as the particles start spelling the studio name.
  const gain=lean?(1-letters)*(1-leave):0;
  const turnX=gain?lean.pitch*gain:0,turnY=gain?lean.yaw*gain:0;
  const yaw=state.yaw+turnY,pitch=state.pitch+turnX;
  const roll=gain?lean.roll*gain:0, cr=Math.cos(roll),sr=Math.sin(roll);
  const tilt=scene.coreShift/s;
  const ellipseX=rx/s,ellipseY=ry/s;
  const strandEnd=Math.max(940,Math.min(2300,cloud.span+234));
  const strandPi=Math.PI/strandEnd;
  const pullback=clamp((1-zoom)*5,0,1);
  const feather=pullback*pullback*(3-2*pullback);
  const ringAngle=turn+state.time*.019;
  const onMobile=width<620;
  const letterDiameter=clamp(Math.pow(ratio,.76),onMobile?.39:.35,.92);
  const tinyDiameter=Math.pow(zoom,.68);
  // Follow the moving initials in model space. Passing strands can then
  // slip behind each A without dimming a finished letter or the opening.
  const coreSize=zoom*(1-letters),typeSize=ratio*letters;
  const upperX=-142*coreSize-1113*typeSize,lowerX=118*coreSize-807*typeSize;
  const upperY=-168.5*coreSize-348.5*typeSize,lowerY=138.5*coreSize+300.5*typeSize;
  const clearance=1/(348*(coreSize+typeSize));
  const {exp,sqrt,min,max}=Math;
  const sin=waveSin, cos=waveCos;
  const cy=cos(yaw), sy=sin(yaw), cp=cos(pitch), sp=sin(pitch);
  const startX=(state.panX-82*turnY)*zoom, startY=(state.panY+74*turnX)*zoom;
  const a=state.amplitude, freePhase=sin(.44*t),rise=sin(t*.72);
  const scaleFactor=clamp(Math.pow(s,.58)*Math.pow(quality,-.30),.57,1.78);
  const rad=b.radius, radius2=rad*rad;
  const inverseS=1/s, viewX=width*.51*inverseS, viewY=height*.53*inverseS;
  const active=b.power>.002, keep=Math.exp(-7.3*dt);
  const motion=dt>0&&state.wind>0;
  let ptr=0, aux=n*8;
  const pulse=waves.length>0;
  const zones=state.gallery?null:state.quiet;
  const quietY=height*.5-Math.min(134,height*.36);
  const night=state.night||0;
  const gleam=clamp((t*.088 % 1)*2.12-1.06,-1,1)*1260;
  const dayWeight=(1-night)*clamp(.05+.18*s,.1,.235);
  for(let i=0,k=0,j=0;i<n;i++,k+=13,j+=4){
    const x0=r[k],y0=r[k+1],z0=r[k+2],ph=r[k+6],f=r[k+7],g=r[k+8],v=r[k+9],q=r[k+10],rnd=r[k+11];
    let x=x0,y=y0,z=z0, shine=0, tint=r[k+5], alpha=r[k+4];
    const bead=sin(ph+t*(.56+rnd*.66));
    if(g<2 || g===5) {
      // The dense core barely breathes. The further a grain is from its
      // stroke, the larger its orbit around the local rest frame.
      const orbit=(1.12+f*(g===5?37:30))*a;
      const u=.009*x0+.0124*y0-.51*t;
      x+=orbit*bead+3.1*sin(u+g*1.3)+1.4*freePhase;
      y+=orbit*cos(q+t*(.38+.48*rnd))+3.8*sin(u*.762-.14*t+1.68);
      z+=orbit*1.54*sin(q+ph+t*.61)+6*sin(u+ph*.33);
      if(g===5) alpha*=.50+.33*bead;
      if(g===1)y+=3.1*rise;
    } else {
      const d=(x0-62)*.0076;
      const waist=1-.925/(1+d*d);
      const turn=.0066*x0-.40*t;
      const secondary=g===3;
      const plane=cos(turn*.75-.8+v*1.6);
      const lift=sin(.0080*x0-.56*t+v*1.55);
      const breadth=(g===4?19:secondary?105:x0<0?106:143)*waist*(.75+night*.25);
      const sway=sin(x0*.0053-.46*t+.65)*30 + 13*cos(x0*.013+.45*t+1.5);
      const drift1=sin(.008*x0-.32*t+v*2.7);
      const arch=sin(.00625*x0+.38*t+v*1.22);
      const cross=secondary?-1:1;
      x+=v*46*waist*arch*cross + 5.3*sin(turn*.78)+bead*(.46+f*10);
      y+=r[k+12]*night+sway*(.24+.76*waist)+v*breadth*(.69+.38*plane)
        +waist*(21*lift+v*55*drift1*cross)+(.56+f*17)*cos(q+t*.73);
      z+=v*84*sin(turn*.66+.7)+22*arch;
      if(secondary){y+=36*waist*arch; x+=waist*15*lift;}
      if(g===4){y-=waist*11*drift1; z+=12;}
      const c=(x0-62)*.003;
      shine=.51/(1+c*c*2.2);
      const spec=(x0-gleam)*.0076;
      shine+=.56/(1+spec*spec);
      tint=clamp(tint+.165*lift,-1,1);
      alpha*=.84+.16*cos(x0*.013-.51*t+v);
    }
    let breadthScale=1, scriptLight=0,ringSeat=0;
    if(g<2){
      // The exact two initials are transported, not rendered a second time.
      const localX=x+(g===0?142:-118), localY=y-(g===0?84:382);
      const destinationX=localX+(g===0?-1113:-807);
      const destinationY=localY+(g===0?-96:544);
      x=x*zoom*(1-letters)+destinationX*ratio*letters;
      y=y*zoom*(1-letters)+destinationY*ratio*letters;
      z*=zoom*(1-letters)+letters*ratio;
      breadthScale=tinyDiameter*(1-letters)+letterDiameter*letters;
      if(i>=baseCount)alpha*=letters*letters;
      else if(g===0 && localY>-134 && localX>0)alpha*=1-letters*.29;
      if(letters>0){tint*=1-letters*.34;breadthScale*=1+.105*letters;}
    }else if(g<5){
      const path=goals[j+3];
      let meet=0;
      if(letters>.0001 && path){
        const delay=path%1;
        const approach=clamp((arrive-delay)/.4,0,1);
        const release=clamp((leave-(.6-delay))/.4,0,1);
        meet=approach*approach*(3-2*approach)*(1-release*release*(3-2*release));
      }
      if(i>=baseCount && meet<.001)continue;
      if(i>=baseCount)alpha*=meet*meet;
      if(!path)alpha*=1-letters*.79;
      if(meet>0){
        const bend=4*meet*(1-meet);
        const direction=path>2?1:-1;
        const endX=goals[j]+(1.7+3.1*f)*bead+4.4*sin(.006*goals[j+1]+.58*t);
        const endY=goals[j+1]+(2.4+3.1*f)*cos(.78*t+q)+4.8*sin(.008*endX+.6*t);
        x=x*(1-meet)+endX*ratio*meet+bend*(26*bead+24*sin(.01*x0+v*4+t*.6));
        y=y*(1-meet)+endY*ratio*meet+bend*direction*(54+26*sin(q+t*.51));
        z=z*(1-meet)+goals[j+2]*ratio*meet+bend*58*cos(ph*.76+t*.46);
        tint+=(.075+.22*sin(q+t*.25)-tint)*meet+.28*bend;
        alpha+=(.75+.2*rnd-alpha)*meet;
        if(bend>0&&x<0){
          const dx=(x-(direction<0?upperX:lowerX))*clearance;
          const dy=(y-(direction<0?upperY:lowerY))*clearance;
          const near=clamp(1.34-dx*dx-dy*dy,0,1);
          alpha*=1-.84*bend*near*near*(3-2*near);
        }
        breadthScale+=meet*(max(.54,letterDiameter*1.437)-1);
        shine+=bend*.38;scriptLight=meet;
      }
      if(zoom<1&&i<baseCount){
        // Draw the two ribbons back with the initials before the free
        // grains spread out to the full circumference of the gallery.
        x*=zoom;y*=zoom;z*=zoom;
        breadthScale*=tinyDiameter;
        // The outer edges used to be beyond the viewport. Let the threads
        // taper away in the air until they meet at the back of the ring.
        if(g<4){
          const end=clamp((Math.abs(x0)/strandEnd-.62)/.36,0,1);
          const mist=end*end*(3-2*end)*feather*(rnd<.085?1:1-ring*ring);
          alpha*=1-mist;
          breadthScale*=1-mist*.24;
        }
      }
      if(ring>0 && i<baseCount){
        // Most of the two wavy sheets become a tilted ring in perspective.
        // The gold filament stays in the middle to hold the initials together.
        if(g===4||rnd<.085){
          x*=1+ring*(g===4?.09:.22)/zoom;
          z*=1+ring*(.24/zoom-1);
          breadthScale+=ring*(.64-breadthScale);alpha*=1-.39*ring;
        }else{
          const theta=x0*strandPi+ringAngle;
          const sn=sin(theta),cs=cos(theta);
          const band=(.008+.072*Math.abs(v))*sin(theta*3.0+v*3.3+t*.39);
          const loose=bead*(.012+f*.08);
          const radial=1+(g===2?1:-1)*band+loose+v*.035;
          const X1=ellipseX*sn*radial;
          const Y1=ellipseY*cs*radial-skew*ellipseX*sn-bendY/s*sn*sn+v*9*sin(theta*2-t*.5)+bead*f*35;
          const Z1=cs*95;
          x+=(X1-x)*ring;y+=(Y1-y)*ring;z+=(Z1-z)*ring;
          alpha*=1-ring*(.693+.078*(1-cs)*.5);
          {
            const catchLight=max(0,cos(theta*3-t*.21+v*.42));
            alpha+=ring*(.28*catchLight**8+.22/(1+v*v*90));
          }
          tint+=ring*(.32+.59*sin(theta*2.0)+v*.46-tint);
          ringSeat=ring;
          breadthScale+=ring*(.764-breadthScale);
        }
      }
    }else{
      alpha*=1-.38*ring;
    }
    const xx=cy*x+sy*z, zz=cy*z-sy*x;
    const yy=cp*y-sp*zz, depth=cp*zz+sp*y;
    const perspective=2370/max(800,2370-depth);
    let X=(cr*xx-sr*yy)*perspective+startX;
    let Y=(sr*xx+cr*yy)*perspective+startY+tilt-raise*(1-ringSeat)/s;
    if(Math.abs(X)>viewX+220 || Math.abs(Y)>viewY+220)continue;
    let interaction=0;
    if(motion) {
      let dx=drift[j],dy=drift[j+1],vx=drift[j+2],vy=drift[j+3];
      let ax=-43*dx,ay=-43*dy;
      if(active){
        const tx=X-b.x,ty=Y-b.y,rr=tx*tx+ty*ty;
        if(rr<radius2){
          const inv=1/sqrt(rr+83);
          const volume=1-rr/radius2, curve=volume*volume;
          const mag=(.26+.62*rnd+f*.42)*(g>=2?1.15:1)*b.power;
          const force=mag*curve;
          const swirl=sin(q+.60*t)*.56+b.spin;
          ax+=force*((tx-ty*swirl)*inv*2180+b.vx*3.65);
          ay+=force*((ty+tx*swirl)*inv*2180+b.vy*3.65);
          interaction=curve*mag;
        }
      }
      vx=(vx+ax*dt)*keep;vy=(vy+ay*dt)*keep;
      dx+=vx*dt;dy+=vy*dt;
      drift[j]=dx;drift[j+1]=dy;drift[j+2]=vx;drift[j+3]=vy;
      X+=dx;Y+=dy;
    } else if(!dt) {
      X+=drift[j]; Y+=drift[j+1];
    }
    if(pulse) {
      for(let wi=0;wi<waves.length;wi++){
        const w=waves[wi],age=t-w.time,ux=X-w.x,uy=Y-w.y;
        const distance=sqrt(ux*ux+uy*uy+40),diff=(distance-age*535)/73;
        if(diff<-3.4||diff>3.4)continue;
        const lift=exp(-diff*diff*.96)*(1-age*.38)*w.power;
        const push=(26+f*38+14*rnd)*lift*(.40+diff*1.56)/distance;
        X+=ux*push;Y+=uy*push;interaction+=lift*.9;
      }
    }
    if(X < -viewX||X>viewX||Y < -viewY||Y>viewY) continue;
    // Leave clear air behind the controls when a fold reaches a corner.
    if(zones && Math.abs(Y*s)>quietY){
      for(let zi=0;zi<zones.length;zi++){
        const zone=zones[zi];
        const u=(X*s-zone.x)*zone.rx, v=(Y*s-zone.y)*zone.ry;
        const r2=u*u+v*v;
        if(r2<1.8){
          const soft=clamp((r2-.21)/1.59,0,1);
          alpha*=.04+.96*soft*soft*(3-2*soft);
        }
      }
    }
    const silk=g>=2&&g<5;
    const size=r[k+3]*breadthScale*perspective*scaleFactor*(.92+.094*bead+.115*shine+.20*interaction)
      *(silk?1+(g===4?.015:.15)*night:1+dayWeight-.125*night);
    const pulseLight=.5+.5*sin(q*2.88+t*(.80+rnd*1.04)+.011*y0);
    const flicker=pulseLight*pulseLight;
    const wisp=.80+.17*bead+.18*flicker;
    const depthFade=clamp(.98+depth*.00075,.35,1.18);
    let power=wisp*depthFade*(.84+.27*rnd+.21*shine)*(silk?1+night*.43:1.13+night*.14);
    let flash=0;
    if(rnd>.987 || interaction>.5&&rnd>.94){
      const offset=t*(.96+q*.17)+ph+q*5.2;
      const crest=max(0,(cos(offset)-.985)*66.6667);
      flash=crest*crest;
      power+=flash*.73;
    }
    if(interaction>0){
      power+=interaction*.42;
      tint=clamp(tint+interaction*.225,-1,1);
    }
    if(silk)power+=.15*shine;
    power*=1+.09*scriptLight;
    if(ringSeat>0)flash*=1-.88*ringSeat;
    if(letters>0)flash*=1-.47*letters;
    p[ptr++]=X*s;p[ptr++]=Y*s;p[ptr++]=size;p[ptr++]=power;
    p[ptr++]=tint;p[ptr++]=alpha;p[ptr++]=0;p[ptr++]=flash;
    if(g===4 && v===0 && aux+32<=p.length){
      // These lights share the centre grain's position, including after a
      // brush stroke or a ripple. No 2D light is left behind on rotation.
      const glow=(1+.13*cos(t*1.63)+.10*sin(t*2.7)+.21*interaction)*(1-letters*.69-ring*.45);
      for(let j=0;j<4;j++){
        p[aux++]=X*s; p[aux++]=Y*s;
        p[aux++]=[198,88,25,48][j]*s*glow*perspective;
        p[aux++]=1;p[aux++]=[.88,.98,1,.4][j];
        p[aux++]=[.14,.28,.8,.86][j]*glow;
        p[aux++]=j===3?2:1;p[aux++]=j<2?0:.83;
      }
    }else if(aux+16<p.length && (flash>.02 || (g===4&&rnd>.968))){
      const star=flash>.02;
      const halo=star?flash*(.36+.36*rnd):.050+.024*bead;
      p[aux++]=X*s;p[aux++]=Y*s;p[aux++]=size*(star?10.3:12.4);p[aux++]=1;
      p[aux++]=star?tint:.7;p[aux++]=halo;p[aux++]=1;p[aux++]=star?flash:0;
      if(star && rnd>.9952){
        p[aux++]=X*s;p[aux++]=Y*s;p[aux++]=size*(5.6+6.6*flash);p[aux++]=1;
        p[aux++]=tint;p[aux++]=flash*.92;p[aux++]=2;p[aux++]=flash;
      }
    }
  }
  p.copyWithin(ptr,n*8,aux);
  return (ptr+aux-n*8)/8;
}
