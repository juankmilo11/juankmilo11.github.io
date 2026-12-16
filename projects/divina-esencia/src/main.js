import '@fontsource/allura/latin-400.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import './styles.css';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createStudioEnvironment} from './studio.js';
import gsap from 'gsap';
import {catalog,latestOnly} from './catalog.js';
import {createIntro} from './intro.js';
import {createLoopScroll,cycleProgress} from './loop-scroll.js';
import {createCoinCursor} from './coin-cursor.js';
import {clamp,smooth,wrap,shortestTarget,poseFor,arrivalPose,journeyWeight} from './choreography.js';
gsap.ticker.lagSmoothing(0);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const stage=$('#stage'),host=$('#canvas-host'),photoLayer=$('#photo-layer'),labels=$('#product-labels'),ui=$('#carousel-ui'),status=$('#selection-status'),photoToggle=$('#photo-toggle');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobileQuery=matchMedia('(max-width:700px)'),fine=matchMedia('(hover:hover) and (pointer:fine)'),gate=latestOnly();
const state={interactive:false,entered:false,cursor:0,travel:0,rawTravel:0,progress:0,rawProgress:0,active:0,requested:0,transitioning:false,ready:false,assetsSettled:false,photoMode:false,photoBlend:0,yaw:0,velocity:0,hoverId:-1,pointerX:0,pointerY:0,lookX:0,lookY:0,lookGain:1,arrival:reduced.matches?1:0};
let arrivalTween;
stage.setAttribute('aria-busy','true');
let renderer,scene,camera,key,rim,backdrop,frame=0,lastPaint=0,frames=0,updates=0,contextFailed=false,suspended=false,cursorTween=null,drag=null,resizeTimer;
let dirty=true,paintedActive=null,width=1,height=1,elapsed=0,lastActive=-1,slowFrames=0,pixelLimit=1.35,lastRenderDuration=0,lastHit=0,hoverChanges=0;
const assetErrors=new Map(),assetFetchAttempts=new Map();
const cache=new Map(),members=[],raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),screenPoint=new THREE.Vector3(),box=new THREE.Box3();
const profileCopy=$('.chapter-profile .chapter-copy'),notesCopy=$('.notes-copy'),noteRows=$$('.note-row');
const applyTravel=()=>{state.progress=cycleProgress(state.travel);wake()};
const driveTravel=gsap.quickTo(state,'travel',{duration:.65,ease:'power2.out',onUpdate:applyTravel});
const loop=createLoopScroll({reduced,onTravel:value=>{
 if(!state.interactive&&Math.abs(value)>.002){window.scrollTo(0,0);return;}
 state.rawTravel=value;state.rawProgress=cycleProgress(value);
 if(reduced.matches){driveTravel.tween.pause();state.travel=value;applyTravel()}else driveTravel(value);
}});
const intro=createIntro({reduced,onEnter:()=>{state.entered=true;loop.start();resize();if(reduced.matches)finishArrival();else arrivalTween=gsap.to(state,{arrival:1,duration:2.1,ease:'none',onUpdate:wake,onComplete:()=>{renderScene(0);updateInteraction()}});wake()}});
const coin=createCoinCursor({reduced,asset:import.meta.env.BASE_URL+'images/dve-coin.png'});
function updateInteraction(){state.interactive=state.entered&&state.arrival>=1;$('.header').inert=$('#experience').inert=!state.interactive;stage.setAttribute('aria-busy',String(!state.interactive));if(state.interactive&&(document.activeElement===document.body||$('#intro').contains(document.activeElement)))stage.focus({preventScroll:true});wake();}
function finishArrival(){arrivalTween?.kill();state.arrival=1;if(scene&&camera)renderScene(0);updateInteraction();}
// Capture input before stage, link and loop-scroll handlers. Discard early gestures
// rather than replaying them after the collection has settled.
for(const type of['pointerdown','click','dblclick','dragstart','wheel','touchmove','keydown'])window.addEventListener(type,event=>{
 if(state.interactive)return;
 if((type==='wheel'||type==='keydown')&&(event.ctrlKey||event.metaKey))return;
 if(type==='keydown'&&intro.snapshot().active&&['Escape','Enter'].includes(event.key))return;
 if(event.cancelable)event.preventDefault();event.stopImmediatePropagation();
},{capture:true,passive:false});
function initScene(){
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(30,1,.02,100);
 // Real geometry behind the glass is essential: Three's transparent canvas
 // otherwise supplies white to its transmission pass, making crystal look opaque.
 backdrop=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
  uniforms:{accent:{value:new THREE.Color(catalog[0].accent)},tone:{value:new THREE.Color(catalog[0].backdrop)},wash:{value:.23},arrival:{value:state.arrival}},
  vertexShader:'varying vec2 screenUV;void main(){screenUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 screenUV;uniform vec3 accent;uniform vec3 tone;uniform float wash;uniform float arrival;void main(){vec2 p=screenUV;vec3 c=mix(vec3(.0021,.0018,.0012),tone,pow(1.-p.y,1.8)*.65);float glow=exp(-dot((p-vec2(.58,.15))*vec2(1.2,1.1),(p-vec2(.58,.15))*vec2(1.2,1.1))*5.);c=mix(c,accent,glow*wash*.45);c*=mix(.06,1.,arrival);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}',
  depthWrite:false,toneMapped:false
 }));backdrop.position.z=-20;camera.add(backdrop);scene.add(camera);
 scene.add(new THREE.AmbientLight('#fff0ce',.5));
 key=new THREE.DirectionalLight('#fff1d1',2.0);key.position.set(-4,4,6);scene.add(key);
 rim=new THREE.DirectionalLight('#f8dfa2',2.3);rim.position.set(4,2,-3);scene.add(rim);
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.transmissionResolutionScale=.5;renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
  renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement);
  scene.environment=createStudioEnvironment(renderer);
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();contextFailed=true;state.photoMode=true;state.photoBlend=1;updatePhotoToggle();wake();status.textContent='Colección en vista fotográfica.'});
 }catch{renderer?.dispose();renderer=null;contextFailed=true;state.photoMode=true;state.photoBlend=1;}
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=96;const ctx=shadowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48);gradient.addColorStop(0,'#000b');gradient.addColorStop(.5,'#0005');gradient.addColorStop(1,'#0000');ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
 const shadowTexture=new THREE.CanvasTexture(shadowCanvas),shadowGeometry=new THREE.PlaneGeometry(1.4,.34),shadowMaterial=new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity:.35,depthWrite:false,toneMapped:false});
 for(const v of catalog)for(const copy of[-1,0,1]){
  const holder=new THREE.Group(),tilt=new THREE.Group(),spin=new THREE.Group();holder.add(tilt);tilt.add(spin);scene.add(holder);
  const shadow=new THREE.Mesh(shadowGeometry,shadowMaterial);shadow.position.set(0,-1.10,-.3);holder.add(shadow);
  const photo=document.createElement('button');photo.type='button';photo.className='fallback-product';photo.tabIndex=-1;photo.dataset.index=v.index;photo.setAttribute('aria-hidden','true');
  const img=document.createElement('img');img.alt='Referencia '+v.name;img.decoding='async';photo.append(img);photoLayer.append(photo);
  const label=document.createElement('span');label.className='floating-label';label.textContent=v.name;labels.append(label);
  const item={v,copy,holder,tilt,spin,model:null,photo,img,label,d:0,pose:null,hover:0,aspect:.48};members.push(item);
  img.addEventListener('load',()=>{item.aspect=img.naturalWidth/img.naturalHeight;wake()});img.src=v.photo;
 }
 updatePhotoToggle();resize();
}
async function loadAsset(v,bytes){
 if(!renderer||contextFailed||!bytes){cache.set(v.id,null);return;}
 try{
  const gltf=await new GLTFLoader().parseAsync(bytes,new URL('.',new URL(v.model,location.href)).href),bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  gltf.scene.position.sub(center);const asset=new THREE.Group();asset.add(gltf.scene);asset.scale.setScalar(2/Math.max(size.y,.001));
  asset.traverse(o=>{if(o.isMesh){o.castShadow=false;o.userData.fragrance=v.index;const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials){m.envMapIntensity=1.1;if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());}}});
  cache.set(v.id,asset);
 }catch(error){cache.set(v.id,null);assetErrors.set(v.id,error.name+': '+error.message);}
}
async function loadCollection(){
 // Finish network reads before publishing meshes. A slow first shader compile
 // must not consume the timeout of another in-flight download.
 const buffers=new Map();let next=0,fetched=0,settled=0;
 async function readModel(v){
  if(!renderer||contextFailed)return;
  assetFetchAttempts.set(v.id,(assetFetchAttempts.get(v.id)||0)+1);
  try{const response=await fetch(v.model,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error('Model unavailable: '+response.status);buffers.set(v.id,await response.arrayBuffer());assetErrors.delete(v.id);}
  catch(error){assetErrors.set(v.id,error.name+': '+error.message);}
 }
 await Promise.all([0,1].map(async()=>{while(next<catalog.length){await readModel(catalog[next++]);intro.progress(++fetched/catalog.length*.5)}}));
 // Retry a transient download once; absent files and decoding errors retain PNG fallback.
 const retry=catalog.filter(v=>!buffers.has(v.id)&&/^(TimeoutError|AbortError|TypeError):|Model unavailable: 5\d\d/.test(assetErrors.get(v.id)||''));let retryNext=0;
 await Promise.all([0,1].map(async()=>{while(retryNext<retry.length)await readModel(retry[retryNext++])}));
 next=0;await Promise.all([0,1].map(async()=>{while(next<catalog.length){const v=catalog[next++];await loadAsset(v,buffers.get(v.id));intro.progress(.5+ ++settled/catalog.length*.5)}}));
 for(const item of members){const asset=cache.get(item.v.id);if(asset){item.model=asset.clone(true);item.spin.add(item.model)}}
 buffers.clear();state.assetsSettled=true;intro.ready();status.textContent=catalog[state.active].name+'. Colección lista.';wake();
}

function resize(){
 const r=stage.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);camera.aspect=width/height;camera.position.set(0,0,mobileQuery.matches?8.1:7.5);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 backdrop.scale.set(40*Math.tan(THREE.MathUtils.degToRad(15))*camera.aspect,40*Math.tan(THREE.MathUtils.degToRad(15)),1);
 if(renderer&&!contextFailed){const ratio=Math.min(devicePixelRatio||1,pixelLimit,Math.sqrt(1250000/(width*height)));renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);}renderScene(0);
}
function updateActive(force=false){
 const index=wrap(Math.round(state.cursor),catalog.length);state.active=index;if(!force&&index===lastActive)return;lastActive=index;
 const v=catalog[index];$('#product-name').textContent=v.name;$$('[data-name]').forEach(el=>el.textContent=v.name);$('[data-signature]').textContent=v.signature;$('[data-description]').textContent=v.description;
 for(const name of['top','heart','base'])$('#notes-'+name).textContent=v.notes[name].join(' · ');
 $('#product-order').href=v.order;$('#reference-source').href=v.source;
 gsap.to(document.documentElement,{'--accent':v.accent,'--scene-tone':v.backdrop,duration:reduced.matches?0:1,ease:'power2.out',overwrite:'auto'});status.textContent=v.name+', referencia seleccionada.';
 for(const [name,color]of[['accent',v.accent],['tone',v.backdrop]]){const c=new THREE.Color(color);gsap.to(backdrop.material.uniforms[name].value,{r:c.r,g:c.g,b:c.b,duration:reduced.matches?0:1,ease:'power2.out',overwrite:'auto'});}
}
function setCopy(el,alpha){const a=clamp(alpha);el.style.opacity=String(a);el.style.transform='translate3d(0,'+((1-a)*22).toFixed(2)+'px,0)';el.style.visibility=a<.002?'hidden':'visible';el.inert=a<.08;}
function updateHud(){
 const p=state.progress,w=journeyWeight(p),alpha=(1-w)*smooth((state.arrival-.22)/.65);ui.style.opacity=String(alpha);ui.classList.toggle('is-inactive',alpha<.025);ui.inert=alpha<.08;
 document.documentElement.style.setProperty('--arrival',String(smooth(state.arrival)));
 let profile=smooth((p-.17)/.07)*(1-smooth((p-.44)/.065)),notes=smooth((p-.49)/.06)*(1-smooth((p-.81)/.07));
 if(reduced.matches){profile=p>=.21&&p<.48?1:0;notes=p>=.49&&p<.86?1:0;}
 setCopy(profileCopy,profile);setCopy(notesCopy,notes);document.body.dataset.phase=p<.18||p>.94?'collection':p<.49?'profile':p<.85?'notes':'return';
 const note=clamp(Math.floor((p-.50)/.11),0,2);noteRows.forEach((el,i)=>el.classList.toggle('is-active',i===note));document.documentElement.style.setProperty('--progress',String(p));document.documentElement.style.setProperty('--wash',(23+w*38)+'%');
}
function projectMember(item){
 screenPoint.copy(item.holder.position).project(camera);const factor=height/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*(camera.position.z-item.pose.z));
 const x=(screenPoint.x*.5+.5)*width,y=(-screenPoint.y*.5+.5)*height,photoH=2*item.pose.s*factor*(1+item.hover*.035),photoW=photoH*item.aspect;
 const broken=!item.model||!renderer||contextFailed,alpha=broken?1:state.photoBlend;
 item.photo.hidden=!item.holder.visible||alpha<.001;
 if(!item.photo.hidden){item.photo.style.opacity=String(alpha);item.photo.style.width=photoW.toFixed(1)+'px';item.photo.style.height=photoH.toFixed(1)+'px';item.photo.style.transform='translate3d('+(x-photoW/2).toFixed(2)+'px,'+(y-photoH/2).toFixed(2)+'px,0) rotate('+(item.tilt.rotation.z*180/Math.PI).toFixed(2)+'deg)';item.photo.style.zIndex=String(100-Math.round(Math.abs(item.d)*10));}
 const show=state.arrival>.85&&item.holder.visible&&journeyWeight(state.progress)<.15&&Math.abs(item.d)>.55&&Math.abs(item.d)<2.45&&width>700;item.label.hidden=!show;if(show)item.label.style.transform='translate3d('+x.toFixed(1)+'px,'+(y+photoH/2+16).toFixed(1)+'px,0) translateX(-50%)';
}
function renderScene(dt){
 if(!scene||!camera)return;updateActive();updateHud();const cursor=wrap(state.cursor,catalog.length),mobile=mobileQuery.matches,w=journeyWeight(state.progress);
 const damping=1-Math.exp(-dt*5),gain=drag?.axis==='horizontal' ? .25 : 1;
 state.lookX+=(state.pointerX-state.lookX)*damping;state.lookY+=(state.pointerY-state.lookY)*damping;state.lookGain+=(gain-state.lookGain)*damping;
 if(!reduced.matches&&!drag){state.velocity*=Math.exp(-dt*4.4);state.yaw+=state.velocity*dt;}
 for(const item of members){
  const d=item.v.index+item.copy*catalog.length-cursor;item.d=d;const arrival=arrivalPose(poseFor(d,state.progress,mobile,reduced.matches),d,state.arrival),pose=arrival.pose,selected=1-smooth(Math.abs(d)/.85);
  if(mobile&&height<700){pose.s*=1-w*selected*.13;pose.y+=w*selected*.08;}
  item.hover+=(Number(item.v.index===state.hoverId)-item.hover)*(reduced.matches?1:1-Math.exp(-dt*6));item.pose=pose;item.holder.visible=arrival.visible&&Math.abs(d)<2.65&&(w<.93||Math.abs(d)<.49);
  const look=reduced.matches?0:state.lookGain*smooth(state.arrival)*(1-w*.7)/(1+Math.abs(d)*.25);
  item.holder.position.set(pose.x+state.lookX*.025*look,pose.y+(!reduced.matches?Math.sin(elapsed*1.25+item.v.index)*.022*(1-w)+item.hover*.035-state.lookY*.018*look:0),pose.z);item.holder.scale.setScalar(pose.s*(1+item.hover*.035));
  item.tilt.rotation.set(pose.rx+state.lookY*.035*look,0,pose.rz-state.lookX*.045*look);item.spin.rotation.y=pose.ry+state.yaw*selected+state.lookX*(.075+item.hover*.025)*look;projectMember(item);
 }
 key.position.set(-4+w*1.8+state.lookX*.15,4+w*.8,6);key.intensity=2.0+w*.3;rim.position.set(4-w*1.5,2.5,-3);scene.environmentRotation.y=Math.sin(state.progress*Math.PI*2)*.2+(!reduced.matches?Math.sin(elapsed*.08)*.04:0);
 if(renderer)renderer.toneMappingExposure=.88-w*.07;host.style.opacity=String(1-state.photoBlend);scene.updateMatrixWorld(true);paintedActive=catalog[state.active].id;updates++;
 backdrop.material.uniforms.wash.value=.23+w*.38;
 backdrop.material.uniforms.arrival.value=smooth(state.arrival);
 if(renderer&&!contextFailed&&!document.hidden&&!suspended&&state.photoBlend<.999){const start=performance.now();renderer.render(scene,camera);frames++;lastRenderDuration=performance.now()-start;}
}
function tick(now){
 frame=0;if(document.hidden||suspended)return;const dt=lastPaint?Math.min(.15,(now-lastPaint)/1000):0;
 if(now-lastPaint>=1000/30-.5){
  if(!reduced.matches&&state.assetsSettled&&lastPaint&&renderer&&!contextFailed&&state.photoBlend<.999){slowFrames=now-lastPaint>100||lastRenderDuration>52?slowFrames+1:Math.max(0,slowFrames-1);if(slowFrames>=6){const current=renderer.getPixelRatio(),next=Math.max(.65,current*.82);slowFrames=0;if(next<current-.03){pixelLimit=next;renderer.setPixelRatio(next);renderer.setSize(width,height,false);}}}
  elapsed+=dt;lastPaint=now;renderScene(dt);dirty=false;
 }
 if(!reduced.matches||state.transitioning||Math.abs(state.travel-state.rawTravel)>.0003||dirty)frame=requestAnimationFrame(tick);
}
function wake(){dirty=true;if(!frame&&!document.hidden&&!suspended)frame=requestAnimationFrame(tick)}
function stop(){cancelAnimationFrame(frame);frame=0;lastPaint=0;slowFrames=0;}
function select(index,options={}){
 if(!state.interactive)return Promise.resolve();
 const next=wrap(Math.round(index),catalog.length),token=gate.next();state.requested=next;cursorTween?.kill();state.velocity=0;state.yaw=0;state.transitioning=true;const target=shortestTarget(state.cursor,next,catalog.length);
 if(reduced.matches){state.cursor=wrap(target,catalog.length);state.transitioning=false;updateActive();wake();return Promise.resolve();}
 return new Promise(resolve=>{cursorTween=gsap.to(state,{cursor:target,duration:options.duration||1,ease:'power3.inOut',overwrite:'auto',onUpdate:()=>{updateActive();wake()},onComplete:()=>{if(gate.isCurrent(token)){state.cursor=wrap(target,catalog.length);state.transitioning=false;updateActive();wake()}resolve()},onInterrupt:resolve});wake()});
}
function updatePhotoToggle(){photoToggle.disabled=!renderer||contextFailed;photoToggle.setAttribute('aria-pressed',String(state.photoMode));const label=state.photoMode&&!contextFailed?'Vista 3D':'Vista fotográfica';photoToggle.setAttribute('aria-label',label);photoToggle.title=label;}
photoToggle.addEventListener('click',()=>{if(!state.interactive)return;state.photoMode=!state.photoMode;updatePhotoToggle();gsap.to(state,{photoBlend:state.photoMode?1:0,duration:reduced.matches?0:.65,ease:'power2.inOut',overwrite:'auto',onUpdate:wake});wake()});
function hitIndex(event){
 const photo=event.target.closest?.('.fallback-product');if(photo)return Number(photo.dataset.index);if(!renderer||contextFailed||state.photoBlend>.8)return null;
 const r=stage.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);scene.updateMatrixWorld(true);
 const hits=raycaster.intersectObjects(members.filter(m=>m.holder.visible&&m.model).map(m=>m.model),true);return hits.find(h=>h.object.userData.fragrance!==undefined)?.object.userData.fragrance??null;
}
function pointAt(event){const r=stage.getBoundingClientRect();state.pointerX=clamp((event.clientX-r.left)/width*2-1,-1,1);state.pointerY=clamp((event.clientY-r.top)/height*2-1,-1,1);wake();}
function restPointer(){state.pointerX=0;state.pointerY=0;state.hoverId=-1;wake();}
function pointerDown(event){if(event.button!==0||!event.isPrimary||!state.ready||!state.interactive||drag)return;pointAt(event);state.velocity=0;drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,time:event.timeStamp,startCursor:state.cursor,axis:null,carousel:journeyWeight(state.progress)<.3,velocity:0};}
function pointerMove(event){
 if(!state.interactive)return;
 if(event.pointerType==='mouse'||drag)pointAt(event);
 if(!drag){if(fine.matches&&event.pointerType==='mouse'&&event.timeStamp-lastHit>55){lastHit=event.timeStamp;const hovered=hitIndex(event)??-1;if(hovered!==state.hoverId){state.hoverId=hovered;hoverChanges++;wake()}}return;}
 if(drag.id!==event.pointerId)return;const d=drag,dx=event.clientX-d.startX,dy=event.clientY-d.startY;
 if(!d.axis&&Math.hypot(dx,dy)>7){d.axis=Math.abs(dx)>Math.abs(dy)*1.1?'horizontal':'vertical';if(d.axis==='horizontal'){cursorTween?.kill();state.transitioning=false;d.startCursor=state.cursor;stage.setPointerCapture(event.pointerId);event.preventDefault()}}
 if(d.axis==='vertical')restPointer();
 if(d.axis==='horizontal'){event.preventDefault();const dt=Math.max(.008,(event.timeStamp-d.time)/1000),step=event.clientX-d.x;if(d.carousel){const pixels=mobileQuery.matches?145:245;state.cursor=d.startCursor-dx/pixels;d.velocity=clamp(-step/pixels/dt,-7,7);state.requested=wrap(Math.round(state.cursor),catalog.length)}else if(!state.photoMode){const angle=step/width*Math.PI*2;state.yaw+=angle;state.velocity=clamp(angle/dt,-5,5)}wake()}
 d.x=event.clientX;d.time=event.timeStamp;
}
function pointerEnd(event,cancelled=false){
 if(!drag||event&&event.pointerId!==undefined&&drag.id!==event.pointerId)return;const d=drag;drag=null;if(stage.hasPointerCapture(d.id))stage.releasePointerCapture(d.id);
 if(event?.pointerType!=='mouse')restPointer();
 if(cancelled){state.velocity=0;if(d.carousel&&d.axis==='horizontal')select(Math.round(state.cursor));return;}
 if(d.axis==='horizontal'&&d.carousel)select(Math.round(state.cursor+(reduced.matches?0:d.velocity*.15)));
 else if(!d.axis&&d.carousel&&event){const index=hitIndex(event);if(index!==null){if(index===state.active&&!state.transitioning)loop.goTo(.29,{duration:2.2});else select(index)}}
 if(reduced.matches)state.velocity=0;wake();
}
stage.addEventListener('pointerdown',pointerDown);stage.addEventListener('pointermove',pointerMove,{passive:false});stage.addEventListener('pointerleave',restPointer);
document.addEventListener('pointerup',event=>pointerEnd(event),true);document.addEventListener('pointercancel',event=>pointerEnd(event,true),true);stage.addEventListener('lostpointercapture',event=>{if(event.target===stage)pointerEnd(event,true)});
stage.addEventListener('keydown',event=>{if(!state.interactive)return;const direction=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;if(direction){event.preventDefault();if(journeyWeight(state.progress)<.3)select(state.requested+direction);else if(!state.photoMode){state.yaw+=direction*.22;wake()}}else if(event.key==='Enter'){event.preventDefault();loop.goTo(.29,{duration:2.2})}else if(event.key==='Home'){event.preventDefault();loop.goTo(0,{duration:3.1})}});
$('#previous').addEventListener('click',()=>select(state.requested-1));$('#next').addEventListener('click',()=>select(state.requested+1));
$$('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();loop.goTo(link.hash==='#perfil'?.29:0,{duration:link.classList.contains('brand')?3.1:2.2})}));
document.addEventListener('visibilitychange',()=>document.hidden?stop():wake());window.addEventListener('blur',()=>{restPointer();pointerEnd(null,true)});window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{resize();loop.refresh();wake()},120)},{passive:true});
reduced.addEventListener('change',()=>{if(reduced.matches)finishArrival();restPointer();pointerEnd(null,true);state.velocity=0;cursorTween?.kill();state.transitioning=false;state.cursor=Math.round(state.cursor);driveTravel.tween.pause();state.travel=state.rawTravel;applyTravel();wake()});
window.addEventListener('pagehide',()=>{suspended=true;stop()});window.addEventListener('pageshow',()=>{suspended=false;wake()});
function currentMember(){return members.filter(m=>m.v.index===state.active).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d))[0]}
function fit(){const m=currentMember();if(!m?.model||!camera)return null;scene.updateMatrixWorld(true);box.setFromObject(m.model);const points=[];for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z])points.push(new THREE.Vector3(x,y,z).project(camera));return{left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.max(...points.map(p=>p.y)),bottom:Math.min(...points.map(p=>p.y))}}
window.DEExperience=Object.freeze({select:id=>select(catalog.findIndex(v=>v.id===id)),navigate:progress=>{if(state.interactive)loop.goTo(progress)},snapshot:()=>({interactive:state.interactive,ready:state.ready,arrival:state.arrival,look:{x:state.lookX,y:state.lookY,targetX:state.pointerX,targetY:state.pointerY},intro:intro.snapshot(),rendered:paintedActive,assetsSettled:state.assetsSettled,active:catalog[state.active].id,requested:catalog[state.requested].id,title:$('#product-name').textContent,photo:catalog[state.active].photo,photoMode:state.photoMode,photoBlend:state.photoBlend,modelReady:Boolean(currentMember()?.model),modelId:currentMember()?.model?catalog[state.active].id:null,transitioning:state.transitioning,models:[...cache.values()].filter(Boolean).length,count:catalog.length,assets:[...cache].map(([id,model])=>({id,loaded:Boolean(model),attempts:assetFetchAttempts.get(id)||0,error:assetErrors.get(id)||null})),webgl:Boolean(renderer&&!contextFailed),progress:state.progress,rawProgress:state.rawProgress,travel:state.travel,loop:loop.snapshot(),phase:document.body.dataset.phase,carouselWeight:1-journeyWeight(state.progress),cursor:state.cursor,yaw:state.yaw,reduced:reduced.matches,frames,updates,pixelRatio:renderer?.getPixelRatio()||0,drawCalls:renderer?.info.render.calls||0,hover:state.hoverId,hoverChanges,coin:coin.snapshot(),visibleModels:members.filter(m=>m.holder.visible).map(m=>({id:m.v.id,distance:m.d,position:m.holder.position.toArray(),scale:m.pose.s,tilt:m.tilt.rotation.toArray().slice(0,3),spin:m.spin.rotation.y,loaded:Boolean(m.model)})),fit:fit(),headerHeight:$('.header').getBoundingClientRect().height})});
initScene();state.ready=true;updateActive(true);renderScene(0);void loadCollection();wake();
