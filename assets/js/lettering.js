// The ribbon is sorted by strand and position so the grains can follow
// short paths into the contours and return to their exact original seats.
let glyphSamples;
function sampleOutlines(){
  if(glyphSamples)return glyphSamples;
  const canvas=document.createElement('canvas');
  canvas.width=392;canvas.height=580;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  const shapes={};
  for(const [ch,[advance,d]] of Object.entries(aliundeLetters)){
    c.resetTransform();c.clearRect(0,0,392,580);
    c.setTransform(.69,0,0,-.69,9,524);
    c.fill(new Path2D(d));
    const pixels=c.getImageData(0,0,392,580).data;
    const pos=[];
    for(let x=0;x<392;x++)for(let y=0;y<580;y++){
      if(pixels[(y*392+x)*4+3]>100)pos.push(x*580+y);
    }
    shapes[ch]={advance,positions:new Int32Array(pos)};
  }
  canvas.width=canvas.height=1;
  return glyphSamples=shapes;
}

function prepareLetters(cloud,quality,rand){
  const glyphs=sampleOutlines();
  const r=cloud.rest, upper=[],lower=[],serif=[];
  const baseCount=cloud.n;
  for(let i=0,k=0;i<baseCount;i++,k+=13){
    const g=r[k+8], v=r[k+9];
    // At rest the first A dissolves into the second. Complete its right
    // foot as the two move apart, using the other A's actual serif.
    if(g===1&&r[k]>159&&r[k+1]>207)serif.push(i);
    if(g<2||g===5||r[k+11]<.13||(g===4&&v===0))continue;
    if(g===2 && v<.23 || g===4 && r[k]<60)upper.push(i);
    else lower.push(i);
  }
  // Daughter grains follow the same thread at rest. They separate only
  // when the thread opens. At either end of the journey they cost no draw.
  const need1=Math.max(upper.length,Math.floor(15300*quality));
  const need2=Math.max(lower.length,Math.floor(28100*quality));
  const count=baseCount+need1+need2-upper.length-lower.length+serif.length;
  const extended=new Float32Array(count*13), goals=new Float32Array(count*4);
  extended.set(r);
  let next=baseCount;
  function split(seeds,target){
    const available=seeds.length;
    for(let i=0;i<target-available;i++){
      const k=seeds[Math.floor(available*rand())]*13;
      extended.set(r.subarray(k,k+13),next*13);
      extended[next*13+10]=rand()*tau;
      extended[next*13+11]=rand();
      seeds.push(next++);
    }
    seeds.sort((a,b)=>extended[a*13]-extended[b*13]);
  }
  split(upper,need1);split(lower,need2);
  function compose(ids,word,start,baseline,em,top){
    let x=start;
    const parts=[];
    for(const ch of word){
      const shape=glyphs[ch];
      parts.push({x,shape});
      x+=shape.advance*em+13;
    }
    const ink=parts.reduce((sum,p)=>sum+p.shape.positions.length,0);
    const total=ids.length;
    const gauss=()=>rand()+rand()+rand()+rand()-2;
    let used=0,cumu=0;
    for(const part of parts){
      const array=part.shape.positions;
      cumu+=array.length;
      const limit=Math.round(cumu*total/ink);
      const n=limit-used;
      for(let j=0;j<n;j++){
        const id=ids[used++],slot=id*4;
        const spread=rand()**5;
        const at=clamp(Math.floor((j+rand())/n*array.length+gauss()*array.length*.05),0,array.length-1);
        const point=array[at];
        const localX=(Math.floor(point/580)-9+rand())/.69;
        const localY=(524-(point%580)-rand())/.69;
        const drift=1.6+spread*31;
        goals[slot]=part.x+em*localX+gauss()*drift;
        goals[slot+1]=baseline-em*localY+gauss()*drift;
        goals[slot+2]=(top?-6:6)+gauss()*(17+spread*64);
        // The leading strokes land first. The remaining grains stay woven
        // into the ribbon until the wave reaches their part of the word.
        goals[slot+3]=(top?1:2)+.015+rand()*.075+.495*(used/total);
      }
    }
  }
  compose(upper,'rtes',-824,-96,.782,true);
  compose(lower,'liunde',-499,544,.75,false);
  for(const id of serif){
    const k=next++*13;
    extended.set(r.subarray(id*13,id*13+13),k);
    extended[k]-=260;
    const aboveBase=(extended[k+1]-382)*505/487;
    extended[k+1]=84+aboveBase;
    extended[k+2]-=29;
    extended[k+8]=0;
    extended[k+4]*=clamp(1.15+aboveBase/147,0,1);
  }
  cloud.goals=goals;cloud.n=count;cloud.baseCount=baseCount;
  cloud.rest=extended;
  cloud.drift=new Float32Array(count*4);
  cloud.points=new Float32Array((count+1800)*8);
  return cloud;
}
