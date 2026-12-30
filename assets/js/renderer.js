// The projected grains and the two renderers use exactly the same geometry.
// x, y (centred CSS pixels), diameter, light, tint, opacity, sprite type, radiance.
function createRenderer(canvas) {
  const options = {alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'low-power'};
  let gl;
  try { gl=canvas.getContext('webgl',options); } catch (_) {}
  if (!gl) return canvasRenderer(canvas);
  let rebuild=true, lost=false, back, dots, vbo, quad, allocated=0;
  const colorMix = [
    'uniform float uNight;',
    'float nightAt(vec2 xy){',
    '  float edge = 0.63*(1.0-xy.x) + 0.37*(1.0-xy.y);',
    '  return smoothstep(-0.104,0.104,uNight*1.24-0.12-edge);',
    '}'
  ].join('\n');
  const paint = [
    'precision highp float;',
    'attribute vec2 aCorner; varying vec2 uv;',
    'void main(){ uv=0.5+0.5*aCorner; gl_Position=vec4(aCorner,0.0,1.0); }'
  ].join('\n');
  const paper = [
    'precision mediump float;',colorMix,
    'varying vec2 uv; uniform vec2 uCentre; uniform vec2 uRatio;',
    'void main(){',
    ' vec2 st=(uv-uCentre)*uRatio;',
    ' float edge2=dot(uv-0.5,uv-0.5);',
    ' float aura=1.0/(1.0+15.0*dot(st,st));',
    ' vec3 day=vec3(0.994,0.982,0.962)-vec3(0.013,0.018,0.022)*edge2;',
    ' vec3 night=vec3(0.009,0.024,0.033)+vec3(0.018,0.025,0.027)*aura;',
    ' night-=vec3(0.012,0.027,0.027)*edge2;',
    ' gl_FragColor=vec4(mix(day,night,nightAt(uv)),1.0); }'
  ].join('\n');
  const vertex = [
    'precision highp float;',colorMix,
    'attribute vec4 aPoint; attribute vec4 aPaint; uniform vec2 uScale; uniform float uDpr;',
    'varying highp vec4 vColor; varying highp vec3 vParams;',
    'void main(){',
    ' vec2 pos=aPoint.xy*uScale;',
    ' gl_Position=vec4(pos,0.0,1.0);',
    ' float sky=nightAt(pos*0.5+0.5);',
    ' float strength=aPoint.w; float tint=aPaint.x;',
    ' float gold=max(0.0,tint); float teal=max(0.0,-tint);',
    ' vec3 day=mix(vec3(0.045,0.077,0.083), vec3(0.70,0.408,0.067),gold);',
    ' day=mix(day,vec3(0.014,0.455,0.317),teal);',
    ' vec3 night=mix(vec3(1.0,0.972,0.913), vec3(1.0,0.802,0.419),gold);',
    ' night=mix(night,vec3(0.211,0.953,0.741),teal);',
    ' float glint=aPaint.w;',
    ' float kind=aPaint.z;',
    ' vec3 ink=mix(day,night,sky);',
    ' float size=aPoint.z*uDpr; float alpha=aPaint.y;',
    ' if(kind<0.5){',
    '   size*=1.08-0.10*sky;',
    '   ink=mix(ink,vec3(1.,.945,.764),min(1.0,glint*.76));',
    '   alpha*=strength*(1.0-0.065*sky);',
    '   alpha*=min(1.0,size*1.18);',
    '   size+=1.35;',
    ' } else {',
    '   ink=mix(ink,vec3(1.,.922,.671),glint*.66);',
    '   alpha*=kind>1.5 ? (0.72+0.28*sky) : (0.28+0.72*sky);',
    ' }',
    ' gl_PointSize=max(1.0,size);',
    ' vColor=vec4(ink,clamp(alpha,0.0,1.0)); vParams=vec3(size,kind,sky);',
    '}'
  ].join('\n');
  const fragment = [
    'precision highp float;',
    'varying highp vec4 vColor; varying highp vec3 vParams;',
    'void main(){',
    ' vec2 q=abs(2.0*gl_PointCoord-1.0);',
    ' float d=length(q); float a;',
    ' if(vParams.y<0.5){',
    '   a=smoothstep(-0.74,0.74, (1.0-d)*vParams.x*.5-.675);',
    ' }else if(vParams.y<1.5){',
    '   a=exp(-d*d*5.8)*(1.-smoothstep(.72,1.0,d));',
    ' }else{',
    '   float axis=min(q.x,q.y); float ray=max(q.x,q.y);',
    '   float beam=exp(-axis*(21.+41.*ray))*pow(max(1.-ray,0.),1.8);',
    '   a=clamp(beam*1.4+exp(-d*d*27.)*.76,0.,1.);',
    ' }',
    ' gl_FragColor=vec4(vColor.rgb,a*vColor.a);',
    '}'
  ].join('\n');
  function shader(type, source) {
    const s=gl.createShader(type);
    gl.shaderSource(s,source); gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs,fs,attrs,unifs) {
    const p=gl.createProgram(), a=shader(gl.VERTEX_SHADER,vs), b=shader(gl.FRAGMENT_SHADER,fs);
    gl.attachShader(p,a); gl.attachShader(p,b);
    attrs.forEach((s,i)=>gl.bindAttribLocation(p,i,s)); gl.linkProgram(p);
    gl.deleteShader(a); gl.deleteShader(b);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u={p}; for(const name of unifs) u[name]=gl.getUniformLocation(p,'u'+name);
    return u;
  }
  function setup() {
    back=program(paint,paper,['aCorner'],['Night','Centre','Ratio']);
    dots=program(vertex,fragment,['aPoint','aPaint'],['Night','Scale','Dpr']);
    quad=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    vbo=gl.createBuffer(); allocated=0;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.enableVertexAttribArray(0); rebuild=false;
  }
  setup();
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;});
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;rebuild=true;canvas.dispatchEvent(new Event('field-restored'));
  });
  return { isGL:true,
    draw(buffer,count,state) {
      if(lost||gl.isContextLost())return;
      if(rebuild)setup();
      const {width:w,height:h,dpr,night}=state;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.useProgram(back.p);
      gl.disable(gl.BLEND);gl.disableVertexAttribArray(1);
      gl.bindBuffer(gl.ARRAY_BUFFER,quad); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.uniform1f(back.Night,night); gl.uniform2f(back.Centre,.52,.52);
      gl.uniform2f(back.Ratio,w/Math.min(w,h),h/Math.min(w,h));
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.BLEND); gl.useProgram(dots.p);
      gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      if(allocated!==buffer.byteLength) {
        allocated=buffer.byteLength;
        gl.bufferData(gl.ARRAY_BUFFER,allocated,gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER,0,buffer.subarray(0,count*8));
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);
      gl.uniform2f(dots.Scale,2/w,-2/h);gl.uniform1f(dots.Night,night);gl.uniform1f(dots.Dpr,dpr);
      gl.drawArrays(gl.POINTS,0,count);
    }
  };
}

// A smaller population follows the identical 3D simulation without a GPU.
function canvasRenderer(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const dark=['#42e4bf','#7de4cd','#b2e8de','#d6f1e9','#f4f3ea','#f6e5c1','#ffdb94','#fac05f','#febc4a'];
  const light=['#007855','#066a52','#205549','#1e3733','#101a1b','#392c19','#70491d','#9f661b','#bb710e'];
  return { isGL:false, draw(buffer,count,state) {
    const {width:w,height:h,dpr,night}=state;
    ctx.setTransform(dpr,0,0,dpr,w*dpr*.5,h*dpr*.5);
    ctx.globalAlpha=1;
    ctx.fillStyle=night>=.5?'#04090c':'#fdfaf5';ctx.fillRect(-w,-h,2*w,2*h);
    const colors=night>=.5?dark:light;
    let last=-1;
    for(let i=0;i<count*8;i+=8) {
      const x=buffer[i], y=buffer[i+1], size=buffer[i+2]*(night>=.5?1.04:1.07);
      const index=Math.max(0,Math.min(8,Math.round(4+buffer[i+4]*4)));
      if(buffer[i+6]>.5){
        const g=ctx.createRadialGradient(x,y,0,x,y,size/2);
        g.addColorStop(0,night>=.5?colors[index]:'#ffca67');g.addColorStop(1,'transparent');
        ctx.fillStyle=g;ctx.globalAlpha=Math.min(1,buffer[i+5]*(night>.5?1:.4));
        ctx.fillRect(x-size*.5,y-size*.5,size,size);last=-1;
      } else {
        if(last!==index) {ctx.fillStyle=colors[index];last=index;}
        ctx.globalAlpha=Math.min(1,buffer[i+5]*buffer[i+3]*.95);
        if(size<2.1)ctx.fillRect(x-size*.46,y-size*.46,size*.92,size*.92);
        else {ctx.beginPath();ctx.arc(x,y,size*.49,0,6.284);ctx.fill();}
      }
    }
    ctx.globalAlpha=1;
  }};
}
