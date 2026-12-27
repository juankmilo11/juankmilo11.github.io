/* Original 3D park baked once; a single rare actor atlas replaces the second
   live WebGL scene and the crowded looping video. No per-frame JS background. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JKParkSchedule=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const kinds=['bicycle','family','bird','car','visitor','plane'];
 return {kinds,next(previous,random=Math.random){const choices=kinds.filter(k=>k!==previous);return{kind:choices[Math.min(choices.length-1,Math.floor(random()*choices.length))],quiet:45000+random()*45000};}};
});
if(typeof document!=='undefined')(()=>{
 'use strict';
 const base=new URL('../img/fondos/fontana/',document.currentScript.src),host=document.querySelector('.fondo-pantalla'),motion=matchMedia('(prefers-reduced-motion: reduce)');if(!host)return;
 const layer=document.createElement('div');layer.className='park-calm';layer.setAttribute('aria-hidden','true');host.prepend(layer);document.body.classList.add('depth-managed','depth-ready');
 const picture=document.createElement('picture'),source=document.createElement('source'),image=document.createElement('img');source.media='(max-aspect-ratio:9/10)';source.srcset=new URL('quiet-mobile.webp',base).href;image.alt='';image.decoding='async';picture.append(source,image);layer.append(picture);image.src=new URL('quiet-desktop.webp',base).href;
 let entered=!document.querySelector('.jk-intro'),appOpen=false,suspended=false,timer=0,active=null,remaining=26000,due=0,lastKind=null,finished=0,assetFailures=0;
 const specs={family:[160,176,28],child:[100,128,28],person:[112,176,30],dog:[192,96,30],car:[240,104,28],bicycle:[216,176,22],bird:[128,96,16],plane:[144,80,24]};
 const paused=()=>!entered||appOpen||suspended||document.hidden||motion.matches||navigator.connection?.saveData;
 function later(ms){clearTimeout(timer);remaining=ms;if(paused())return;due=performance.now()+ms;timer=setTimeout(start,ms);}
 function stop(){clearTimeout(timer);timer=0;if(due)remaining=Math.max(0,due-performance.now());due=0;active?.animations.forEach(a=>a.pause());}
 function resume(){if(paused()){stop();return;}if(active){active.animations.forEach(a=>a.play());return;}later(remaining);}
 function retire(failed=false){if(!active)return;active.animations.forEach(a=>a.cancel());active.node.remove();active.foreground?.remove();lastKind=active.kind;active=null;if(failed)assetFailures++;else finished++;later(JKParkSchedule.next(lastKind).quiet);}
 // Convert a complete modeled gait cycle into a screen-space stride.
 function gaitMilliseconds(kind,size,pixelsPerSecond){
  if(kind==='bird')return 232.71;if(kind==='plane')return 1333;
  const stride=kind==='car'?size*240/104/4.5*Math.PI*.6:
    kind==='dog'?size*.46/.65*.38/.62:
    kind==='child'?size*.62/1.45*(.68*.62/.5):
    kind==='bicycle'?size/2.7*3.094:size/(kind==='family'?2.4:2.1)*(.68/.62);
  return Math.max(480,stride/pixelsPerSecond*1000);
 }
 async function start(){
  timer=0;due=0;if(paused()||active)return;
  const kind=JKParkSchedule.next(lastKind).kind,node=document.createElement('div');node.className='park-activity';active={kind,node,animations:[],loading:true};const owner=active;
  const compact=innerWidth/innerHeight<.9,foregroundUrl=new URL(compact?'occlusion-mobile.webp':'occlusion-desktop.webp',base).href;
  const actors=kind==='visitor'?['person','dog']:kind==='family'?['family','child']:[kind],loaded=await Promise.all([...actors.map(k=>new URL('actors/'+k+'.webp',base).href),foregroundUrl].map(async url=>{const i=new Image();i.src=url;try{await i.decode();return true;}catch{return false;}}));
  if(active!==owner)return;if(loaded.some(ok=>!ok)){retire(true);return;}
  const reverse=kind!=='visitor'&&Math.random()>.5,duration=specs[actors[0]][2]*1000,mediaW=compact?720:1600,mediaH=compact?1280:900,scale=Math.max(innerWidth/mediaW,innerHeight/mediaH),cropY=(mediaH*scale-innerHeight)*.45;
  const size=(kind==='plane'?38:kind==='bird'?27:kind==='visitor'?145:kind==='car'?111:kind==='bicycle'?90:84)*scale;
  const ground=(kind==='plane'?.15:kind==='bird'?.36:kind==='visitor'?.78:kind==='family'?(compact?.584:.615):(compact?.593:.633))*mediaH*scale-cropY;
  Object.assign(node.style,{width:size*1.5+'px',height:size+'px',top:ground-size+'px'});
  for(const k of actors){
   const [w,h]=specs[k],sprite=document.createElement('span');sprite.className='park-actor';const factor=k==='dog'?.46:k==='child'?.62:1;
   Object.assign(sprite.style,{width:size*factor*w/h+'px',height:size*factor+'px',bottom:-size*factor*({car:.345,bicycle:.12,family:.11,child:.10,person:.05,dog:.24}[k]||0)+'px',left:k==='dog'?-size*.7+'px':k==='child'?size*.61+'px':'0',backgroundImage:`url("${new URL('actors/'+k+'.webp',base).href}")`,transform:reverse?'scaleX(-1)':''});node.append(sprite);
   owner.animations.push(sprite.animate(Array.from({length:33},(_,f)=>({backgroundPosition:`${f%8/7*100}% ${Math.floor(f%32/8)/3*100}%`,offset:f/32})),{duration:gaitMilliseconds(k,size,(innerWidth+Math.max(480,size*6))/(duration/1000)),iterations:Infinity,easing:'steps(1,end)'}));
  }
  layer.append(node);const front=document.createElement('img');front.className='park-occlusion';front.alt='';front.src=foregroundUrl;node.after(front);owner.foreground=front;const margin=Math.max(240,size*3),a=reverse?innerWidth+margin:-margin,b=reverse?-margin:innerWidth+margin;
  const keys=kind==='visitor'?[{transform:`translate3d(${a}px,0,0) scale(.85)`},{transform:`translate3d(${innerWidth*.25}px,${-innerHeight*.08}px,0) scale(.73)`,offset:.45},{transform:`translate3d(${b}px,${-innerHeight*.19}px,0) scale(.55)`}]:[{transform:`translate3d(${a}px,0,0)`},{transform:`translate3d(${b}px,0,0)`}];
  const travel=node.animate(keys,{duration,easing:'linear',fill:'forwards'});owner.animations.push(travel);owner.loading=false;travel.finished.then(()=>{if(active===owner)retire();},()=>{});if(paused())stop();
 }
 window.addEventListener('jk:launch',()=>{entered=true;resume();});window.addEventListener('jk:app-focus',e=>{appOpen=Boolean(e.detail?.open);resume();});document.addEventListener('visibilitychange',resume);
 motion.addEventListener('change',()=>{if(motion.matches&&active){const n=active;active=null;n.animations.forEach(a=>a.cancel());n.node.remove();n.foreground?.remove();remaining=45000;}resume();});
 window.addEventListener('pagehide',()=>{suspended=true;stop();});window.addEventListener('pageshow',()=>{suspended=false;resume();});window.addEventListener('resize',()=>{if(active)retire();},{passive:true});
 window.JKDepthWallpaper=Object.freeze({get status(){return image.complete&&image.naturalWidth?'poster':'waiting';},get paused(){return paused();},get sceneIndex(){return 0;},get sceneName(){return 'fontana-park';},get quality(){return{mode:'poster-and-single-atlas',reason:'one-composited-activity',scale:1};},get drawCalls(){return 0;},get pointCount(){return 0;},get water(){return{enabled:false,backend:'none',media:{format:'poster',readyState:image.complete?4:0}};},get park(){return{representation:'baked-original-3d',usesPhotograph:false,active:active?.kind||null,concurrentActivities:active?1:0,finished,assetFailures,quietMilliseconds:remaining};},dispose(){stop();active?.animations.forEach(a=>a.cancel());layer.remove();}});
 resume();
})();
