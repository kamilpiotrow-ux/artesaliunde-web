// A single prerendered reel. Load it only when requested, even from file://.
// The guard audio on each side protects the loop from MP3 priming and padding.
function createReel(url) {
  let context, track, node, fader;
  let volume=.2, offset=0, since=0, ticket=0, requested=false;
  function read(){
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=url;
      script.onload=()=>{
        script.remove();
        if(script.reel)resolve(script.reel);
        else reject(Error('Missing soundtrack'));
      };
      script.onerror=()=>{script.remove();reject(Error('Soundtrack unavailable'));};
      document.head.appendChild(script);
    });
  }
  async function decode(){
    const {start,duration,mp3}=await read();
    const bytes=Uint8Array.fromBase64
      ? Uint8Array.fromBase64(mp3) : Uint8Array.from(atob(mp3),c=>c.charCodeAt(0));
    const buffer=await context.decodeAudioData(bytes.buffer);
    if(!(start>=0&&duration>0&&start+duration<=buffer.duration))throw Error('Incomplete soundtrack');
    return {start,duration,buffer};
  }
  async function unlock(){
    if(context.state==='running')return;
    // A transfer from another page can be denied until the first tap here.
    // In that case resume() may stay pending instead of rejecting.
    let timeout;
    try{
      await Promise.race([context.resume(),new Promise((resolve,reject)=>{
        timeout=setTimeout(()=>context.state==='running'?resolve():
          reject(new DOMException('Waiting for interaction','NotAllowedError')),700);
      })]);
    }finally{clearTimeout(timeout);}
  }
  function position(){
    return node?(offset+context.currentTime-since)%node.duration:offset;
  }
  function pause(){
    ++ticket;requested=false;
    if(!node)return;
    offset=position();
    const t=context.currentTime;
    const {source,gain}=node;
    node=null;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0,t,.002);
    source.stop(t+.012);
  }
  async function play(){
    if(requested)return;
    requested=true;
    const id=++ticket;
    try{
      if(!context){
        context=new AudioContext();
        fader=context.createGain();
        fader.gain.value=volume;
        fader.connect(context.destination);
      }
      await unlock();
      if(id!==ticket)return;
      if(!track)track=decode().catch(error=>{track=null;throw error;});
      const {start,duration,buffer}=await track;
      if(id!==ticket)return;
      const source=context.createBufferSource(), gain=context.createGain();
      source.buffer=buffer;
      source.loop=true;
      source.loopStart=start;
      source.loopEnd=start+duration;
      source.connect(gain).connect(fader);
      source.onended=()=>{source.disconnect();gain.disconnect();};
      since=context.currentTime;
      gain.gain.setValueAtTime(0,since);
      gain.gain.linearRampToValueAtTime(1,since+.065);
      offset%=duration;
      source.start(since,start+offset);
      node={source,gain,duration};
    }catch(error){
      if(id!==ticket)return;
      requested=false;
      throw error;
    }
  }
  return {
    play,pause,
    get paused(){return !requested;},
    get currentTime(){return position();},
    set currentTime(t){if(!requested)offset=t;},
    get volume(){return volume;},
    set volume(v){
      volume=v;
      if(fader)fader.gain.setTargetAtTime(v,context.currentTime,.009);
    }
  };
}
