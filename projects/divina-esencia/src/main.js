import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import './styles.css';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {catalog,latestOnly} from './catalog.js';
import {createIntro} from './intro.js';
import {clamp,smooth,wrap,shortestTarget,poseFor,journeyWeight} from './choreography.js';
gsap.registerPlugin(ScrollTrigger);
// Keep transitions on elapsed time when a device misses frames; otherwise a
// short selection can stretch into many seconds on a software renderer.
gsap.ticker.lagSmoothing(0);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const stage=$('#stage'),host=$('#canvas-host'),photoLayer=$('#photo-layer'),labels=$('#product-labels'),range=$('#fragrance-range'),ui=$('#carousel-ui'),status=$('#selection-status'),menu=$('#site-menu'),menuToggle=$('#menu-toggle');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobileQuery=matchMedia('(max-width:700px)'),gate=latestOnly();
const state={cursor:0,progress:0,rawProgress:0,active:0,requested:0,transitioning:false,ready:false,assetsSettled:false,photoMode:false,yaw:0,velocity:0};
let renderer,scene,camera,environment,frame=0,last=0,lastPaint=0,frames=0,updates=0,contextFailed=false,suspended=false,visible=true,cursorTween=null,drag=null,progressTween,scrollController,manualTween,resizeTimer;
let dirty=true,paintedActive=null;
let width=1,height=1,elapsed=0,lastHud=-1,lastActive=-1,slowFrames=0,pixelLimit=1.35,lastRenderDuration=0;
const cache=new Map(),members=[],raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),screenPoint=new THREE.Vector3(),box=new THREE.Box3();
const chapterLinks=$$('.journey-nav a'),profileCopy=$('.chapter-profile .chapter-copy'),notesCopy=$('.notes-copy'),noteRows=$$('.note-row');
const intro=createIntro({reduced,onEnter:()=>{resize();ScrollTrigger.refresh();wake();}});
const menuButtons=[];
function makeChoices(){
 for(const v of catalog){
  const m=document.createElement('button');m.type='button';m.textContent=v.name;m.setAttribute('aria-label','Elegir referencia '+v.name);m.dataset.id=v.id;m.addEventListener('click',()=>{closeMenu();select(v.index);goTo('#coleccion')});$('#menu-fragrances').append(m);menuButtons.push(m);
 }
 const photoChoice=document.createElement('button');photoChoice.type='button';photoChoice.className='menu-photo';photoChoice.textContent='Vista fotográfica';photoChoice.setAttribute('aria-pressed','false');photoChoice.addEventListener('click',()=>{state.photoMode=!state.photoMode;photoChoice.setAttribute('aria-pressed',String(state.photoMode));document.body.classList.toggle('photo-view',state.photoMode);closeMenu();wake()});$('#menu-fragrances').append(photoChoice);
}
function initScene(){
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(30,1,.02,100);
 scene.add(new THREE.AmbientLight('#fff3e5',1.15));
 const key=new THREE.DirectionalLight('#fff6e8',3.6);key.position.set(-4,4,6);scene.add(key);
 const rim=new THREE.DirectionalLight('#fff1df',2.2);rim.position.set(4,2,-3);scene.add(rim);
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();environment=pmrem.fromScene(room,.045);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextFailed=true;stop();renderScene(0);status.textContent='La colección continúa en vista fotográfica.';});
 }catch{renderer?.dispose();renderer=null;contextFailed=true;}
 for(const v of catalog)for(const copy of[-1,0,1]){
  const holder=new THREE.Group(),tilt=new THREE.Group(),spin=new THREE.Group();holder.add(tilt);tilt.add(spin);scene.add(holder);
  const photo=document.createElement('button');photo.type='button';photo.className='fallback-product';photo.tabIndex=-1;photo.dataset.index=v.index;photo.setAttribute('aria-hidden','true');
  const img=document.createElement('img');img.src=v.photo;img.alt='Referencia '+v.name;img.decoding='async';photo.append(img);photoLayer.append(photo);
  const label=document.createElement('span');label.className='floating-label';label.textContent=v.name;labels.append(label);
  members.push({v,copy,holder,tilt,spin,model:null,photo,label,d:0,pose:null});
 }
 resize();
}
async function loadAsset(v){
 if(!renderer||contextFailed){cache.set(v.id,null);return;}
 try{
  const gltf=await new GLTFLoader().loadAsync(v.model),bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  gltf.scene.position.sub(center);const asset=new THREE.Group();asset.add(gltf.scene);asset.scale.setScalar(2/Math.max(size.y,.001));
  asset.traverse(o=>{if(o.isMesh){o.castShadow=false;o.userData.fragrance=v.index;const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials)if(m.map)m.map.anisotropy=Math.min(2,renderer.capabilities.getMaxAnisotropy());}});
  cache.set(v.id,asset);
  for(const item of members.filter(m=>m.v.id===v.id)){item.model=asset.clone(true);item.spin.add(item.model);}
 }catch{cache.set(v.id,null);}
 wake();
}
async function loadCollection(){
 // Two network/decode lanes keep the initial collection responsive on phones.
 let next=0,settled=0;await Promise.all([0,1].map(async()=>{while(next<catalog.length){const v=catalog[next++];await loadAsset(v);intro.progress(++settled/catalog.length)}}));
 state.assetsSettled=true;intro.ready();status.textContent=catalog[state.active].name+'. Colección lista. Arrastra para elegir y desliza para descubrir.';wake();
}
function resize(){
 lastHud=-1;
 const r=stage.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
 camera.aspect=width/height;camera.position.set(0,0,mobileQuery.matches?7.7:7.5);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 if(renderer&&!contextFailed){const ratio=Math.min(devicePixelRatio||1,pixelLimit,Math.sqrt(1250000/(width*height)));renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);}
 renderScene(0);
}
function updateActive(force=false){
 const index=wrap(Math.round(state.cursor),catalog.length);state.active=index;if(!force&&index===lastActive)return;lastActive=index;
 const v=catalog[index];$('#product-name').textContent=v.name;$$('[data-name]').forEach(el=>el.textContent=v.name.toUpperCase());$('[data-profile-heading]').textContent=v.heading;$('[data-signature]').textContent=v.signature;$('[data-description]').textContent=v.description;
 for(const key of['top','heart','base'])$('#notes-'+key).textContent=v.notes[key].join(' · ');
 $('#product-order').href=v.order;$('#reference-source').href=v.source;$('#product-number').textContent=String(index+1).padStart(2,'0');range.value=String(index);range.setAttribute('aria-valuetext',v.name);
 menuButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 gsap.to(document.documentElement,{'--accent':v.accent,'--scene-tone':v.backdrop,duration:reduced.matches?0:.7,ease:'power2.out',overwrite:'auto'});
 status.textContent=v.name+', referencia seleccionada.';
}
function setCopy(el,alpha){
 const a=clamp(alpha);el.style.opacity=String(a);el.style.transform='translate3d(0,'+((1-a)*26).toFixed(2)+'px,0)';el.style.visibility=a<.002?'hidden':'visible';el.inert=a<.08;
}
function updateHud(){
 const p=state.progress;if(Math.abs(p-lastHud)<.0001)return;lastHud=p;
 const w=journeyWeight(p),alpha=1-w;
 ui.style.opacity=String(alpha);ui.classList.toggle('is-inactive',alpha<.025);ui.inert=alpha<.08;
 $('.selection-caption').style.opacity=String(1-smooth((p-.86)/.10));
 let profile=smooth((p-.17)/.07)*(1-smooth((p-.44)/.075));
 let notes=smooth((p-.49)/.065)*(1-smooth((p-.86)/.08));
 if(reduced.matches){profile=p>=.21&&p<.49?1:0;notes=p>=.49&&p<.91?1:0;}
 setCopy(profileCopy,profile);setCopy(notesCopy,notes);
 const phase=p<.18?0:p<.49?1:p<.91?2:3;
 chapterLinks.forEach((a,i)=>a.classList.toggle('is-active',i===phase));document.body.dataset.phase=['collection','profile','notes','closing'][phase];
 const note=clamp(Math.floor((p-.50)/.125),0,2);noteRows.forEach((el,i)=>el.classList.toggle('is-active',i===note));
 document.documentElement.style.setProperty('--progress',String(p));document.documentElement.style.setProperty('--wash',(20+w*47)+'%');
 ui.style.setProperty('--arrow-y',(48-smooth((p-.85)/.15)*19)+'%');
 ui.style.setProperty('--closing-lift',(smooth((p-.85)/.15)*(mobileQuery.matches?(height<=700?60:25):(height<=650?30:0)))+'px');
}
function projectMember(item){
 screenPoint.copy(item.holder.position).project(camera);const factor=height/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*(camera.position.z-item.pose.z));
 const x=(screenPoint.x*.5+.5)*width,y=(-screenPoint.y*.5+.5)*height,photoH=2*item.pose.s*factor,photoW=photoH*.48;
 const fallback=!item.model||!renderer||contextFailed||state.photoMode;
 item.photo.hidden=!item.holder.visible||!fallback;
 if(fallback&&!item.photo.hidden){item.photo.style.width=photoW.toFixed(1)+'px';item.photo.style.height=photoH.toFixed(1)+'px';item.photo.style.transform='translate3d('+(x-photoW/2).toFixed(2)+'px,'+(y-photoH/2).toFixed(2)+'px,0) rotate('+(item.pose.rz*180/Math.PI).toFixed(2)+'deg)';item.photo.style.zIndex=String(100-Math.round(Math.abs(item.d)*10));}
 const labelVisible=state.progress<.85&&item.holder.visible&&journeyWeight(state.progress)<.22&&Math.abs(item.d)>.55&&Math.abs(item.d)<2.45&&width>700;
 item.label.hidden=!labelVisible;if(labelVisible)item.label.style.transform='translate3d('+x.toFixed(1)+'px,'+(y+photoH/2+15).toFixed(1)+'px,0) translateX(-50%)';
}
function renderScene(dt){
 if(!scene||!camera)return;
 updateActive();updateHud();const cursor=wrap(state.cursor,catalog.length),mobile=mobileQuery.matches,w=journeyWeight(state.progress);
 if(!reduced.matches&&!drag){state.velocity*=Math.exp(-dt*4.4);state.yaw+=state.velocity*dt;}
 for(const item of members){
  const d=item.v.index+item.copy*catalog.length-cursor;item.d=d;
  const pose=poseFor(d,state.progress,mobile,reduced.matches);if(mobile&&height<700){const focus=1-smooth(Math.abs(d)/.85);pose.s*=1-w*focus*.13;pose.y+=w*focus*.08;}item.pose=pose;item.holder.visible=Math.abs(d)<2.65&&(w<.93||Math.abs(d)<.49);
  item.holder.position.set(pose.x,pose.y+(!reduced.matches?Math.sin(elapsed*1.3+item.v.index)*.022*(1-w):0),pose.z);item.holder.scale.setScalar(pose.s);
  item.tilt.rotation.set(pose.rx,0,pose.rz);item.spin.rotation.y=pose.ry+state.yaw*(1-smooth(Math.abs(d)/.8));projectMember(item);
 }
 scene.updateMatrixWorld(true);paintedActive=catalog[state.active].id;updates++;
 if(renderer&&!contextFailed&&visible&&!document.hidden&&!suspended&&!state.photoMode){
  const start=performance.now();renderer.render(scene,camera);frames++;lastRenderDuration=performance.now()-start;
 }
}
function tick(now){
 frame=0;if(document.hidden||suspended||!visible||!menu.hidden)return;
 const dt=lastPaint?Math.min(.15,(now-lastPaint)/1000):0;last=now;
 if(now-lastPaint>=1000/30){
  if(!reduced.matches&&state.assetsSettled&&lastPaint&&renderer&&!contextFailed&&!state.photoMode){
   slowFrames=now-lastPaint>110||lastRenderDuration>52?slowFrames+1:Math.max(0,slowFrames-1);
   if(slowFrames>=6){
    const current=renderer.getPixelRatio(),next=Math.max(.65,current*.82);slowFrames=0;
    if(next<current-.03){pixelLimit=next;renderer.setPixelRatio(next);renderer.setSize(width,height,false);}
   }
  }
  elapsed+=dt;lastPaint=now;renderScene(dt);dirty=false;
 }
 if(!reduced.matches||state.transitioning||drag||Math.abs(state.progress-state.rawProgress)>.0003||dirty)frame=requestAnimationFrame(tick);
}
function wake(){dirty=true;if(!frame&&!document.hidden&&!suspended&&visible&&menu.hidden)frame=requestAnimationFrame(tick);}
function stop(){cancelAnimationFrame(frame);frame=0;last=0;lastPaint=0;slowFrames=0;}
function select(index,options={}){
 const targetIndex=wrap(Math.round(index),catalog.length),token=gate.next();state.requested=targetIndex;cursorTween?.kill();state.velocity=0;manualTween?.kill();state.yaw=0;state.transitioning=true;
 const target=shortestTarget(state.cursor,targetIndex,catalog.length);
 if(reduced.matches){state.cursor=target;state.transitioning=false;updateActive();wake();return Promise.resolve();}
 return new Promise(resolve=>{
  cursorTween=gsap.to(state,{cursor:target,duration:options.duration||.8,ease:'power3.inOut',overwrite:'auto',onUpdate:()=>{updateActive();wake()},onComplete:()=>{if(gate.isCurrent(token)){state.cursor=wrap(target,catalog.length);state.transitioning=false;updateActive();wake()}resolve();},onInterrupt:resolve});wake();
 });
}
function goTo(hash){
 const target=$(hash);if(!target)return;
 const targetY=target.getBoundingClientRect().top+scrollY;
 window.scrollTo({top:targetY,behavior:reduced.matches?'instant':'smooth'});
}
function installScroll(){
 progressTween=gsap.fromTo(state,{progress:0},{progress:1,ease:'none',paused:true,onUpdate:()=>{wake()}});
 scrollController=ScrollTrigger.create({trigger:$('#experience'),start:'top top',end:'bottom bottom',animation:progressTween,scrub:reduced.matches?true:.65,invalidateOnRefresh:true,onUpdate:s=>{state.rawProgress=s.progress;wake();},onRefresh:s=>{state.rawProgress=s.progress;wake();}});
 document.fonts.ready.then(()=>ScrollTrigger.refresh());
}
function closeMenu(){
 if(menu.hidden)return;menu.hidden=true;menuToggle.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open');$('#experience').inert=false;menuToggle.focus({preventScroll:true});wake();
}
function hitIndex(e){
 const photo=e.target.closest?.('.fallback-product');if(photo)return Number(photo.dataset.index);
 if(!renderer||contextFailed)return null;const r=stage.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);
 scene.updateMatrixWorld(true);const hits=raycaster.intersectObjects(members.filter(m=>m.holder.visible&&m.model).map(m=>m.model),true);return hits.find(h=>h.object.userData.fragrance!==undefined)?.object.userData.fragrance??null;
}
function pointerDown(e){
 if(e.button!==0||!e.isPrimary||!state.ready||drag)return;state.velocity=0;
 drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,time:e.timeStamp,startCursor:state.cursor,axis:null,carousel:journeyWeight(state.progress)<.30,velocity:0,target:e.target};
}
function pointerMove(e){
 if(!drag||drag.id!==e.pointerId)return;const d=drag,dx=e.clientX-d.startX,dy=e.clientY-d.startY;
 if(!d.axis&&Math.hypot(dx,dy)>7){d.axis=Math.abs(dx)>Math.abs(dy)*1.1?'horizontal':'vertical';if(d.axis==='horizontal'){cursorTween?.kill();state.transitioning=false;d.startCursor=state.cursor;stage.setPointerCapture(e.pointerId);e.preventDefault();}}
 if(d.axis==='horizontal'){
  e.preventDefault();const dt=Math.max(.008,(e.timeStamp-d.time)/1000),step=e.clientX-d.x;
  if(d.carousel){const pixels=mobileQuery.matches?145:245;state.cursor=d.startCursor-dx/pixels;d.velocity=clamp(-step/pixels/dt,-7,7);state.requested=wrap(Math.round(state.cursor),catalog.length);}
  else{const angle=step/width*Math.PI*2;state.yaw+=angle;state.velocity=clamp(angle/dt,-5,5);}
  wake();
 }
 d.x=e.clientX;d.time=e.timeStamp;
}
function pointerEnd(e,cancelled=false){
 if(!drag||e&&e.pointerId!==undefined&&drag.id!==e.pointerId)return;const d=drag;drag=null;if(stage.hasPointerCapture(d.id))stage.releasePointerCapture(d.id);
 if(cancelled){state.velocity=0;if(d.carousel&&d.axis==='horizontal')select(Math.round(state.cursor));return;}
 if(d.axis==='horizontal'&&d.carousel)select(Math.round(state.cursor+d.velocity*.15));
 else if(!d.axis&&d.carousel&&e){const index=hitIndex(e);if(index!==null){if(index===state.active&&!state.transitioning)goTo('#perfil');else select(index);}}
 if(reduced.matches)state.velocity=0;wake();
}
stage.addEventListener('pointerdown',pointerDown);stage.addEventListener('pointermove',pointerMove,{passive:false});
document.addEventListener('pointerup',e=>pointerEnd(e),true);document.addEventListener('pointercancel',e=>pointerEnd(e,true),true);
// Touch starts with implicit capture on the canvas/photo. Its loss bubbles when
// capture moves to the stage and must not cancel that newly acquired drag.
stage.addEventListener('lostpointercapture',e=>{if(e.target===stage)pointerEnd(e,true)});
stage.addEventListener('keydown',e=>{const direction=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(direction){e.preventDefault();if(journeyWeight(state.progress)<.3)select(state.requested+direction);else{state.yaw+=direction*.22;wake()}}else if(e.key==='Enter'){e.preventDefault();goTo('#perfil')}else if(e.key==='Home'){e.preventDefault();state.yaw=0;goTo('#coleccion');wake()}});
$('#previous').addEventListener('click',()=>select(state.requested-1));$('#next').addEventListener('click',()=>select(state.requested+1));range.addEventListener('input',()=>select(Number(range.value),{duration:.55}));
menuToggle.addEventListener('click',()=>{if(!menu.hidden){closeMenu();return;}menu.hidden=false;menuToggle.setAttribute('aria-expanded','true');document.body.classList.add('menu-open');$('#experience').inert=true;stop();menu.querySelector('a').focus();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();pointerEnd(null,true);}if(e.key==='Tab'&&!menu.hidden){const focusable=[...document.querySelectorAll('.header a,.header button'),...menu.querySelectorAll('a,button')].filter(el=>el.getClientRects().length),i=focusable.indexOf(document.activeElement);if(e.shiftKey&&i===0){e.preventDefault();focusable.at(-1).focus()}else if(!e.shiftKey&&i===focusable.length-1){e.preventDefault();menuToggle.focus()}}});
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const hash=a.getAttribute('href');if(!$(hash))return;e.preventDefault();closeMenu();goTo(hash);}));
document.addEventListener('visibilitychange',()=>document.hidden?stop():wake());window.addEventListener('blur',()=>pointerEnd(null,true));
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{resize();ScrollTrigger.refresh();wake()},120);},{passive:true});
mobileQuery.addEventListener('change',()=>{resize();ScrollTrigger.refresh();});
reduced.addEventListener('change',()=>{pointerEnd(null,true);state.velocity=0;cursorTween?.kill();state.transitioning=false;state.cursor=Math.round(state.cursor);scrollController?.kill();progressTween?.kill();installScroll();wake();});
window.addEventListener('pagehide',()=>{suspended=true;stop();});window.addEventListener('pageshow',()=>{suspended=false;wake();});
function currentMember(){return members.filter(m=>m.v.index===state.active).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d))[0];}
function fit(){
 const m=currentMember();if(!m?.model||!camera)return null;scene.updateMatrixWorld(true);box.setFromObject(m.model);const points=[];for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z])points.push(new THREE.Vector3(x,y,z).project(camera));
 return{left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.max(...points.map(p=>p.y)),bottom:Math.min(...points.map(p=>p.y))};
}
window.DEExperience=Object.freeze({select:id=>select(catalog.findIndex(v=>v.id===id)),snapshot:()=>({ready:state.ready,intro:intro.snapshot(),rendered:paintedActive,assetsSettled:state.assetsSettled,active:catalog[state.active].id,requested:catalog[state.requested].id,title:$('#product-name').textContent,selected:catalog[state.active].id,photo:catalog[state.active].photo,modelReady:Boolean(currentMember()?.model),modelId:currentMember()?.model?catalog[state.active].id:null,transitioning:state.transitioning,models:[...cache.values()].filter(Boolean).length,count:catalog.length,webgl:Boolean(renderer&&!contextFailed),progress:state.progress,rawProgress:state.rawProgress,phase:document.body.dataset.phase,carouselWeight:1-journeyWeight(state.progress),cursor:state.cursor,yaw:state.yaw,reduced:reduced.matches,frames,updates,pixelRatio:renderer?.getPixelRatio()||0,drawCalls:renderer?.info.render.calls||0,visibleModels:members.filter(m=>m.holder.visible).map(m=>({id:m.v.id,distance:m.d,position:m.holder.position.toArray(),scale:m.pose.s,loaded:Boolean(m.model)})),fit:fit(),headerHeight:$('.header').getBoundingClientRect().height})});
makeChoices();initScene();state.ready=true;updateActive(true);installScroll();renderScene(0);void loadCollection();wake();
