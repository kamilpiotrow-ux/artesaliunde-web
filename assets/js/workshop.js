(function(){
  createSoundscape('../');
  const root=document.documentElement;
  const switcher=document.querySelector('.aa-sky');
  function toggleSky(){
    const night=root.dataset.sky!=='night';
    root.dataset.sky=night?'night':'day';
    switcher.setAttribute('aria-pressed',String(night));
    document.querySelector('meta[name=theme-color]').content=night?'#03080a':'#fdfaf5';
  }
  switcher.addEventListener('click',toggleSky);
  window.addEventListener('keydown',e=>{
    if(!e.target.matches('input')&&e.key.toLowerCase()==='m'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat)toggleSky();
  });
  const lamp=document.querySelector('.bakery');
  lamp.addEventListener('click',()=>{
    const lit=lamp.getAttribute('aria-pressed')!=='true';
    lamp.setAttribute('aria-pressed',String(lit));
    lamp.querySelector('.toggle span').textContent=lit?'Switch the lights off':'Switch the lights on';
  });
  for(const card of document.querySelectorAll('[data-game]')){
    const project=projects.find(p=>p.id===card.dataset.game);
    card.querySelector('.art').innerHTML=artwork(project,'../');
  }
})();
