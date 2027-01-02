// The index and the rotating prints share the same order and the same links.
const projects=[
  {
    id:'haul-us-home',name:'Haul Us Home',kind:'GameLab',status:'Coming soon',
    line:'One little ship. One hell of a haul.',
    url:'gamelab/haul-us-home/'
  },
  {
    id:'copper-after-rain',name:'Copper After Rain',kind:'GameLab',status:'Playable prototype',
    line:'Bring the last tram home, one rooftop at a time.',
    paragraphs:[
      'The last tram is stranded. Trace a path across the rooftops and lay a copper wire. Send a spark back to the first roof and watch the windows light up behind you.',
      'Across six districts, every repair leaves a sign of life. A bakery fires up its ovens. A bell rings across the harbour. The next step is more playtesting and a new look for the city.'
    ],
    slides:[['tram','The last tram, waiting in the rain'],['street','Bakers’ Row'],['harbour','Both Quays'],['roofs','The Greenhouse']],
    action:'Inside GameLab',link:'gamelab/'
  },
  {
    id:'sci-fi-rts',name:'DK2-like Sci-Fi RTS',kind:'GameLab',status:'Early prototype',
    line:'Keep a small human settlement alive below ground.',
    paragraphs:[
      'Somewhere below the surface, five people share a handful of tools and a settlement that needs water, air and another pair of hands.',
      'This underground strategy game takes a cue from the dungeon management games I grew up with. You plan the tunnels and set priorities. The people down there decide how to get the work done.',
      'The title is still open. These are scenes from the working simulation.'
    ],
    slides:[['miners','A small crew, far underground'],['mine','The settlement from above'],['dig','Opening a passage']],
    action:'Inside GameLab',link:'gamelab/'
  },
  {
    id:'kael-percev',name:'Kael Percev',kind:'Music',status:'Recordings',
    line:'Songs, character studies and a soundtrack for a little yellow tug.',
    paragraphs:[
      'Kael Percev is the name on my records. Sometimes I start with a character and write a song. Sometimes I build a whole game and find a record in it.'
    ],
    square:true,
    slides:[['echoes','Echoes of Another Century'],['beautiful','Beautiful Game'],['horizon','Haul Us Home · Original Game Soundtrack']],
    tracks:[['echoes','Daisy’s Still Light','Echoes of Another Century','0:30'],['beautiful','Beautiful Game','Beautiful Game','0:30'],['rust','Rust Pays the Bills','Haul Us Home · OST','0:40']],
    action:'Listen to Kael Percev',link:'https://linktr.ee/kaelpercev'
  },
  {
    id:'extraneum',name:'Extraneum',kind:'Design',status:'Apparel',
    line:'A collection of small jokes you can wear.',
    paragraphs:[
      'Some ideas fit on the front of a T-shirt. Others need a manifesto. Both ended up in Extraneum, my collection of graphic tees.',
      'The first designs grew out of the peculiar language we use with machines. “Cogito Ergo Prompt” still makes me smile.'
    ],
    // Scale and offsets are relative to each uncropped original photo.
    prints:[{scale:2.22,x:-1,y:-4.4},{scale:2.26,x:5.8,y:-27.3},{scale:2.85,x:1,y:-9.2}],
    slides:[
      ['extraneum-vibe','One Does Not Simply Vibe Code to Production!','A man on the phone wearing the One Does Not Simply Vibe Code to Production! T-shirt'],
      ['extraneum-laws','The Laws of Vibe Coding','A man in front of bookshelves wearing The Laws of Vibe Coding T-shirt'],
      ['extraneum-prompt','Prompt Dependent Life Form','A woman in a sunlit tunnel wearing the Prompt Dependent Life Form T-shirt']
    ],
    action:'Visit the shop',link:'https://www.etsy.com/shop/Extraneum'
  },
  {
    id:'motoskan',name:'MotoSkan',kind:'Web app',status:'In Polish',
    line:'A used-car inspection checklist that fits in your pocket.',
    paragraphs:[
      'It’s easy to miss a detail when you’re standing next to a car you really want. MotoSkan keeps a list of things to check, from paperwork and bodywork to the test drive.',
      'Use it on your phone, jot down what you find and save the result as a PDF. The checklist is free and available in Polish.'
    ],
    slides:[['@motor','MotoSkan · Vehicle inspection']],
    action:'Open MotoSkan',link:'https://motoskan.pl/'
  }
];
function artwork(p,base=''){
  const img=(name,attr='')=>'<img alt="" draggable="false" decoding="async" '+attr+' src="'+base+'assets/media/'+name+'.webp">';
  let art='';
  switch(p.id){
    case 'haul-us-home':
      art=img('hu-logo');
      break;
    case 'copper-after-rain':
      art=img('tram')+'<span class="copper-title">Copper<br><i>After Rain</i></span><i class="copper-drop"></i>';
      break;
    case 'sci-fi-rts':
      art=img('miners')+'<span class="depth-scale"></span><span class="mine-title"><small>DK2-like</small>Sci-Fi RTS</span>';
      break;
    case 'kael-percev':
      art='<span class="disc"><i></i></span>'+img('echoes','class="sleeve"');
      break;
    case 'extraneum':
      art='<span class="desk">'+img('extraneum-desk')+img('extraneum-tee','class="tee"')+'</span>'+img('extraneum-signature','class="signature"');
      break;
    case 'motoskan':
      art=img('motoskan','class="ms-brand"')+'<img alt="" draggable="false" class="car" src="'+base+'assets/media/inspection.svg"><span class="motor-title">Moto<span>Skan</span></span><i class="scan"></i>';
      break;
  }
  return '<span class="poster '+p.id+'" aria-hidden="true">'+art+'</span>';
}

const experiments=[
  {name:'Futura Vaga',copy:'Short documentaries tracing real uses of AI and what can go wrong.'},
  {name:'Aether Ambience',copy:'Quiet soundscapes and looping films made to fill a room for hours.'},
  {name:'Alignment Initiative',copy:'A manifesto on AI alignment and a small collection of shirts bearing its emblem.'},
  {name:'Phone Assistant',copy:'A voice assistant that answered phone calls, built with ElevenLabs, Telnyx and Telegram.'}
];
function engraving(i){
  // Four miniature line drawings for the cabinet. No outbound navigation.
  const series=(n,draw)=>Array.from({length:n},(_,k)=>draw(k)).join('');
  const drawings=[
    '<g transform="rotate(-12 90 60)"><rect x="17" y="23" width="146" height="77" rx="3"/><g class="pale"><path d="M17 37h146M17 86h146M49 37v49M131 37v49"/>'+
      series(12,k=>'<rect x="'+(22+12*k)+'" y="28" width="5.8" height="4"/><rect x="'+(22+12*k)+'" y="91" width="5.8" height="4"/>')+'</g><path d="m82 49 21 12-21 12Z"/><circle cx="90" cy="61" r="20" stroke-dasharray="1 3"/></g>',
    '<circle cx="90" cy="60" r="45" stroke-dasharray="1 3"/>'+series(9,k=>'<path opacity="'+(.6+k*.04)+'" '+(k===4?'':'class="pale"')+' d="M8 '+(52+k*2)+'C45 '+(113-k*11)+' 49 '+(8+k*7)+' 86 55S136 '+(98-k*10)+' 172 '+(50+k*3)+'"/>')+'<circle cx="142" cy="28" r="2" fill="currentColor"/>',
    '<g transform="rotate(10 86 60)"><path class="pale" d="M46 23h72v88H46Z M84 45h-7v30h7m14 0h7V45h-7"/><path fill="var(--paper)" d="M58 10h73v88H58z"/><path d="M85 35H76v37h9m19 0h9V35h-9M83 64l9-21 8 21m-13-7h10m8-6v13m0-21v2"/><path class="pale" d="M70 86h48M70 23h19" stroke-dasharray="2 3"/></g>',
    '<g class="pale"><circle cx="90" cy="60" r="45" stroke-dasharray="1 3"/><ellipse cx="90" cy="60" rx="34" ry="48" transform="rotate(30 90 60)"/><ellipse cx="90" cy="60" rx="34" ry="48" transform="rotate(-30 90 60)"/></g>'+series(33,k=>{
      const v=1+Math.exp(-((k-16)*(k-16))/80)*(11+19*Math.sin(k*1.72)**2);
      return '<path d="M'+(10+k*5)+' '+(60-v)+'v'+(2*v)+'"/>';
    })
  ];
  return '<svg class="study-object" viewBox="0 0 180 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">'+drawings[i]+'</svg>';
}
