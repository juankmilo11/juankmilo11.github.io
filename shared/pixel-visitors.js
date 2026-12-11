/* Tiny handmade sprites, one occasional compositor-only crossing at a time. */
(() => {
  'use strict';
  const patterns={
    ufo:['......2222......','....22333322....','...2333333332...','.11111111111111.','1114411441144111','..111111111111..','.....5....5.....','....5......5....'],
    alien:['..2........2..','...2......2...','..2222222222..','.222332233222.','22223322332222','22222222222222','2.2222222222.2','2.2........2.2','...22....22...'],
    cruiser:['.............22...','..2........22322..','...22222222233322.','222333333333334442','...22222222233322.','..2........22322..','.............22...'],
    comet:['1.................','..1..2............','.1..222...2.......','..2222222332......','....222233333.....','..222223333333....','....222233333.....','..1...222333......','....1...22........'],
  };
  const palette={1:'#f3f6ff',2:'#9aa7ff',3:'#86efd5',4:'#ff87bf',5:'#c7f9ff'};
  const layer=document.createElement('div');layer.className='pixel-visitors';layer.setAttribute('aria-hidden','true');document.body.append(layer);
  let timer=0,animation=null,sprite=null,appOpen=false,suspended=false,launched=false,runs=0,kind=null,nextAt=0,previous=null;
  let route=null,lastDirection=null,directionStreak=0,lastHeight=null;
  const history=[],FIRST_INTERVAL=[20000,34000],BETWEEN_INTERVAL=[55000,90000];
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  function available(){return launched&&!appOpen&&!document.hidden&&!suspended;}
  function plan(first=false){
    clearTimeout(timer);timer=0;if(!available())return;
    const interval=first?FIRST_INTERVAL:BETWEEN_INTERVAL;
    const delay=interval[0]+Math.random()*(interval[1]-interval[0]);
    nextAt=performance.now()+delay;timer=setTimeout(cross,delay);
  }
  function cross(){
    timer=0;if(!available()||animation)return;
    const choices=Object.keys(patterns).filter(name=>name!==previous);kind=choices[Math.floor(Math.random()*choices.length)];previous=kind;
    const rows=patterns[kind],w=Math.max(...rows.map(row=>row.length));
    sprite=document.createElementNS('http://www.w3.org/2000/svg','svg');sprite.classList.add('pixel-visitor');sprite.setAttribute('viewBox',`0 0 ${w} ${rows.length}`);
    rows.forEach((row,y)=>[...row].forEach((color,x)=>{if(!palette[color])return;const rect=document.createElementNS(sprite.namespaceURI,'rect');for(const [k,v]of Object.entries({x,y,width:1,height:1,fill:palette[color]}))rect.setAttribute(k,v);sprite.append(rect);}));
    let right=Math.random()>.5;
    // Remain random, but avoid a long run of identical crossings on sparse visits.
    if(right===lastDirection&&directionStreak>=3)right=!right;
    directionStreak=right===lastDirection?directionStreak+1:1;lastDirection=right;
    let entry=.12+Math.random()*.70;
    if(lastHeight!==null&&Math.abs(entry-lastHeight)<.12)entry=.12+(entry-.12+.35)%.70;
    lastHeight=entry;
    const startY=innerHeight*entry,endY=innerHeight*Math.max(.1,Math.min(.88,entry+(Math.random()-.5)*.5));
    const middleY=(startY+endY)/2+(Math.random()-.5)*innerHeight*.12;
    route={direction:right?'left-to-right':'right-to-left',startY,endY,middleY};
    sprite.dataset.direction=route.direction;sprite.style.top='0';layer.append(sprite);runs++;
    history.push({kind,...route});if(history.length>8)history.shift();
    const start=right?-100:innerWidth+100,end=right?innerWidth+100:-100,flip=right?1:-1;
    animation=sprite.animate([
      {transform:`translate(${start}px,${startY}px) scaleX(${flip})`,opacity:0},
      {opacity:reduced.matches?.4:.75,offset:.1},
      {transform:`translate(${(start+end)/2}px,${middleY}px) scaleX(${flip})`,offset:.5},
      {opacity:reduced.matches?.4:.75,offset:.9},
      {transform:`translate(${end}px,${endY}px) scaleX(${flip})`,opacity:0},
    ],{duration:kind==='comet'?8000:15000,easing:'linear',fill:'none'});
    const own=animation;
    own.finished.then(()=>{if(animation!==own)return;sprite.remove();sprite=null;animation=null;kind=null;plan();},()=>{});
  }
  function pause(){clearTimeout(timer);timer=0;animation?.pause();}
  function resume(){if(!available())return;if(animation)animation.play();else plan();}
  window.addEventListener('jk:launch',()=>{launched=true;plan(true);});
  window.addEventListener('jk:app-focus',e=>{appOpen=Boolean(e.detail.open);if(appOpen)pause();else resume();});
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  window.addEventListener('pagehide',()=>{suspended=true;pause();});
  window.addEventListener('pageshow',e=>{suspended=false;if(e.persisted)resume();});
  window.JKPixelVisitors={snapshot:()=>({active:Boolean(animation),kind,runs,maxVisitors:1,nextIn:timer?Math.max(0,nextAt-performance.now()):null,paused:animation?.playState==='paused',route:route?{...route}:null,history:history.map(item=>({...item})),intervals:{first:[...FIRST_INTERVAL],between:[...BETWEEN_INTERVAL]}})};
})();

/* Occasional original NES-style road traffic; one vertical SVG sprite at a time. */
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const colors=['#f34b36','#ffdc42','#4c9bff','#e9f2fb'];
  const FIRST=[14000,24000],BETWEEN=[35000,65000];
  let launched=false,appOpen=false,suspended=false,timer=0,animation=null,car=null,runs=0,nextAt=0,direction=null;
  function available(){return launched&&!appOpen&&!suspended&&!document.hidden&&!reduced.matches;}
  function plan(first=false){
    clearTimeout(timer);timer=0;if(!available())return;
    const range=first?FIRST:BETWEEN,delay=range[0]+Math.random()*(range[1]-range[0]);
    nextAt=performance.now()+delay;timer=setTimeout(cross,delay);
  }
  function cross(){
    timer=0;if(!available()||animation)return;
    const downward=Math.random()>.5,paint=colors[Math.floor(Math.random()*colors.length)];
    direction=downward?'down':'up';
    car=document.createElement('div');car.className='pixel-road-car';car.setAttribute('aria-hidden','true');car.dataset.direction=direction;
    car.innerHTML=`<svg viewBox="0 0 16 28" shape-rendering="crispEdges"><g transform="${downward?'translate(16 28) rotate(180)':''}"><path fill="#07121f" d="M5 0h6v2h2v3h3v7h-3v5h3v7h-3v2h-2v2H5v-2H3v-2H0v-7h3v-5H0V5h3V2h2Z"/><path fill="${paint}" d="M5 1h6v2h2v22h-2v2H5v-2H3V3h2Z"/><path fill="#18364c" d="M4 8h8v5H4zm1 11h6v4H5Z"/><path fill="#83d5e8" d="M5 9h6v2H5zm1 11h4v1H6Z"/><path fill="#eaf9ff" d="M4 4h2v2H4zm6 0h2v2h-2ZM4 14h1v4H4zm7 0h1v4h-1Z"/><path fill="#b8c8d4" d="M6 1h4v1H6zm-1 25h6v1H5Z"/><path fill="#b41d35" d="M4 24h2v1H4zm6 0h2v1h-2Z"/></g></svg>`;
    const x=20+Math.random()*Math.max(1,innerWidth-62),start=downward?-65:innerHeight+65,end=downward?innerHeight+65:-65;
    car.style.left=`${x}px`;document.body.append(car);runs++;
    animation=car.animate([{transform:`translate3d(0,${start}px,0)`},{transform:`translate3d(0,${end}px,0)`}],{duration:(innerHeight+130)/(125+Math.random()*35)*1000,easing:'linear',fill:'both'});
    const own=animation;own.finished.then(()=>{if(animation!==own)return;car.remove();car=null;animation=null;plan();},()=>{});
  }
  function pause(){clearTimeout(timer);timer=0;animation?.pause();}
  function resume(){if(!available())return;if(animation)animation.play();else plan();}
  window.addEventListener('jk:launch',()=>{launched=true;plan(true);});
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail?.open);if(appOpen)pause();else resume();});
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  reduced.addEventListener('change',()=>{if(reduced.matches){pause();if(car)car.hidden=true;}else{if(car)car.hidden=false;resume();}});
  window.addEventListener('pagehide',()=>{suspended=true;pause();});
  window.addEventListener('pageshow',event=>{suspended=false;if(event.persisted)resume();});
  window.JKRoadTraffic=Object.freeze({snapshot:()=>({active:Boolean(animation),runs,maxCars:1,direction,paused:animation?.playState==='paused',nextIn:timer?Math.max(0,nextAt-performance.now()):null})});
})();
