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
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  function available(){return launched&&!appOpen&&!document.hidden&&!suspended;}
  function plan(first=false){
    clearTimeout(timer);timer=0;if(!available())return;
    const delay=first?24000+Math.random()*18000:70000+Math.random()*40000;
    nextAt=performance.now()+delay;timer=setTimeout(cross,delay);
  }
  function cross(){
    timer=0;if(!available()||animation)return;
    const choices=Object.keys(patterns).filter(name=>name!==previous);kind=choices[Math.floor(Math.random()*choices.length)];previous=kind;
    const rows=patterns[kind],w=Math.max(...rows.map(row=>row.length));
    sprite=document.createElementNS('http://www.w3.org/2000/svg','svg');sprite.classList.add('pixel-visitor');sprite.setAttribute('viewBox',`0 0 ${w} ${rows.length}`);
    rows.forEach((row,y)=>[...row].forEach((color,x)=>{if(!palette[color])return;const rect=document.createElementNS(sprite.namespaceURI,'rect');for(const [k,v]of Object.entries({x,y,width:1,height:1,fill:palette[color]}))rect.setAttribute(k,v);sprite.append(rect);}));
    const right=Math.random()>.5,y=innerHeight*(.16+Math.random()*.45),arc=kind==='comet'?-innerHeight*.16:innerHeight*.035;
    sprite.style.top=`${y}px`;layer.append(sprite);runs++;
    const start=right?-100:innerWidth+100,end=right?innerWidth+100:-100,flip=right?1:-1;
    animation=sprite.animate([
      {transform:`translate(${start}px,0) scaleX(${flip})`,opacity:0},
      {opacity:reduced.matches?.4:.75,offset:.1},
      {transform:`translate(${(start+end)/2}px,${arc}px) scaleX(${flip})`,offset:.5},
      {opacity:reduced.matches?.4:.75,offset:.9},
      {transform:`translate(${end}px,${arc*.35}px) scaleX(${flip})`,opacity:0},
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
  window.JKPixelVisitors={snapshot:()=>({active:Boolean(animation),kind,runs,maxVisitors:1,nextIn:timer?Math.max(0,nextAt-performance.now()):null,paused:animation?.playState==='paused'})};
})();
