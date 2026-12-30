// The reveal has a continuous, reversible timeline in native scroll space.
// Zero is the standalone Field, 1 its complete name and 2.34 the first print.
// The flat portion around 1 lets a wheel stop on the name without snapping.
const fieldJourney=(()=>{
  const orbit=2.34;
  const ramp=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a)));
  const ease=(a,b,x)=>{const u=ramp(a,b,x);return u*u*(3-2*u);};
  function distance(w,h){
    const floor=w<700||h<=550?650:940;
    return Math.round(Math.min(1350,Math.max(floor,h*1.07)));
  }
  function position(y,unit,reduced){
    const q=Math.min(orbit,Math.max(0,y/unit));
    if(reduced)return q<.48?0:q<1.73?1:orbit;
    return q;
  }
  function pose(q){
    // Leave room for the first characters before the left end of each
    // ribbon curls into place. Their grains each have a separate delay.
    const arrive=ramp(.205,.913,q);
    const leave=ramp(1.095,1.446,q);
    const letters=ease(.119,.574,q)*(1-ease(1.259,1.56,q));
    const push=.066*ease(0,.172,q)*(1-ease(.22,.62,q));
    const tag=ease(.792,.922,q)*(1-ease(1.082,1.225,q));
    // Both initials meet at full size. Pull back, open out the orbit, then
    // let the prints appear on it. Overlaps keep the camera moving.
    const retreat=ease(1.514,1.842,q);
    const ring=ease(1.749,2.067,q);
    const enter=ease(2.044,2.326,q);
    return {arrive,leave,letters,push,tag,retreat,ring,enter};
  }
  return {orbit,distance,position,pose};
})();
