import './styles.css';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import EmblaCarousel from 'embla-carousel';
import {catalog,wrapIndex,latestOnly} from './catalog.js';
const $=s=>document.querySelector(s),stage=$('#stage'),host=$('#canvas-host'),status=$('#selection-status'),text=$('#product-text'),photo=$('#product-photo'),photoToggle=$('#photo-toggle');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),requests=latestOnly(),cache=new Map();
let renderer,scene,camera,environment,frame=0,last=0,painted=0,frames=0,visible=true,contextFailed=false;
let floatGroup,tiltGroup,turnGroup,currentModel=null,active=catalog[0],requested=active,timeline=null,transitioning=false,photoMode=false,drag=null,velocity=0;
let modelWidth=.9,manualYaw=0;
const buttons=catalog.map(v=>{
 const slide=document.createElement('div');slide.className='fragrance-slide';
 const b=document.createElement('button');b.className='fragrance';b.type='button';b.dataset.id=v.id;b.setAttribute('aria-label',`Elegir referencia ${v.name}`);b.setAttribute('aria-pressed',String(v.index===0));
 b.innerHTML=`<span class="fragrance-image"><img src="${v.photo}" alt="Referencia ${v.name}" loading="lazy" width="80" height="120"></span><span><small>${String(v.index+1).padStart(2,'0')} / ${v.collection}</small><strong>${v.name}</strong><span class="house">INSPIRADO EN LATTAFA</span></span><span class="card-dot" aria-hidden="true"></span>`;
 b.tabIndex=v.index===0?0:-1;b.addEventListener('click',()=>select(v.index));
 b.addEventListener('keydown',e=>{const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(delta){e.preventDefault();const i=wrapIndex(v.index+delta);buttons[i].focus();select(i);}});
 slide.append(b);$('#fragrance-track').append(slide);return b;
});
const carousel=EmblaCarousel($('#fragrance-carousel'),{align:'start',containScroll:false,loop:false,breakpoints:{'(min-width: 701px)':{active:false}}});
carousel.on('select',()=>{const i=carousel.selectedScrollSnap();if(catalog[i]&&requested.id!==catalog[i].id)void select(i,false);});
$('#previous').addEventListener('click',()=>select(wrapIndex(requested.index-1)));$('#next').addEventListener('click',()=>select(wrapIndex(requested.index+1)));

function initRenderer(){
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  host.append(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,1,.01,100);floatGroup=new THREE.Group();tiltGroup=new THREE.Group();turnGroup=new THREE.Group();scene.add(floatGroup);floatGroup.add(tiltGroup);tiltGroup.add(turnGroup);tiltGroup.rotation.y=-.18;
  const studio=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromScene(studio,.04);scene.environment=environment.texture;studio.dispose();pmrem.dispose();
  scene.add(new THREE.AmbientLight('#fff2dc',1.2));const key=new THREE.DirectionalLight('#fff7e8',3);key.position.set(-3,4,5);scene.add(key);const rim=new THREE.DirectionalLight('#ffd0a0',1.5);rim.position.set(4,1,-2);scene.add(rim);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextFailed=true;stop();updateVisibility();status.textContent='Mostrando fotografía de referencia.';});
  resize();
 }catch{contextFailed=true;renderer?.dispose();renderer=null;updateVisibility();}
}
function resize(){if(!renderer)return;const {width,height}=stage.getBoundingClientRect();if(!width||!height)return;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5,Math.sqrt(1000000/(width*height))));renderer.setSize(width,height,false);camera.aspect=width/height;
 const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),distance=Math.max(1/tangent,modelWidth/2/tangent/camera.aspect)*1.27;
 camera.position.set(0,.035,distance);camera.lookAt(0,0,0);camera.updateProjectionMatrix();draw();
}
function updateVisibility(){const usable=Boolean(currentModel&&renderer&&!contextFailed);stage.classList.toggle('model-visible',usable);stage.classList.toggle('model-failed',!usable);stage.classList.toggle('photo-mode',photoMode);photoToggle.disabled=!usable;photoToggle.setAttribute('aria-pressed',String(photoMode));photoToggle.textContent=photoMode?'Ver modelo':'Ver foto';}
function draw(){if(renderer&&!contextFailed&&visible&&!document.hidden){renderer.render(scene,camera);frames++;}}
function stop(){cancelAnimationFrame(frame);frame=0;last=0;}
function tick(now){frame=0;if(!visible||document.hidden||!renderer||contextFailed)return;
 if(now-painted>=1000/30){const dt=Math.min(.1,(now-(last||now))/1000);last=now;painted=now;
  if(!reduced.matches&&!transitioning&&!drag){velocity*=Math.exp(-dt*4.2);manualYaw+=velocity*dt;turnGroup.rotation.y=manualYaw;floatGroup.position.y=Math.sin(now*.0013)*.025;tiltGroup.rotation.z=Math.sin(now*.0009)*.018;}
  if(reduced.matches){floatGroup.position.y=0;tiltGroup.rotation.z=0;}draw();
 }
 if(!reduced.matches||transitioning||drag)frame=requestAnimationFrame(tick);
}
function wake(){if(renderer&&!frame&&visible&&!document.hidden&&!contextFailed)frame=requestAnimationFrame(tick);else if(reduced.matches)draw();}
async function load(v){if(!renderer||contextFailed)return null;if(cache.has(v.id))return cache.get(v.id);
 const promise=new GLTFLoader().loadAsync(v.model).then(gltf=>{
  const group=new THREE.Group();group.name=v.id;const box=new THREE.Box3().setFromObject(gltf.scene),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  gltf.scene.position.sub(center);group.add(gltf.scene);const scale=2/Math.max(size.y,.0001);group.scale.setScalar(scale);group.userData.width=size.x*scale;
  group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.frustumCulled=true;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());}}});
  group.visible=false;turnGroup.add(group);return group;
 }).catch(()=>null);cache.set(v.id,promise);return promise;
}
function commit(v,model,token){if(!requests.isCurrent(token))return;
 if(currentModel)currentModel.visible=false;currentModel=model;if(model){model.visible=true;modelWidth=model.userData.width;}
 active=v;$('#product-name').textContent=v.name;$('#product-house').textContent=v.house;$('#product-description').textContent=v.description;$('#product-number').textContent=String(v.index+1).padStart(2,'0');$('#product-order').href=v.order;
 photo.src=v.photo;photo.alt=`Fotografía oficial de la referencia ${v.name}`;
 buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===v.index));b.tabIndex=i===v.index?0:-1;});
 updateVisibility();resize();status.textContent=model?`${v.name} · Referencia seleccionada. Arrastra para girarla.`:`${v.name} · Mostrando fotografía de referencia.`;
}
async function select(index,scroll=true){const v=catalog[wrapIndex(index)],token=requests.next();requested=v;timeline?.kill();gsap.killTweensOf(text);drag=null;velocity=0;transitioning=true;status.textContent=`Preparando ${v.name}…`;
 if(scroll)carousel.scrollTo(v.index);
 const model=await load(v);if(!requests.isCurrent(token))return;
 if(reduced.matches||!currentModel){commit(v,model,token);gsap.set(document.documentElement,{'--accent':v.accent,'--backdrop':v.backdrop});gsap.set(text,{opacity:1,y:0});transitioning=false;manualYaw=turnGroup?.rotation.y||0;wake();return;}
 const start=turnGroup?.rotation.y||0;
 timeline=gsap.timeline({onComplete:()=>{if(!requests.isCurrent(token))return;transitioning=false;if(turnGroup){turnGroup.rotation.y%=Math.PI*2;manualYaw=turnGroup.rotation.y;}gsap.set(text,{opacity:1,y:0});wake();}});
 if(turnGroup)timeline.to(turnGroup.rotation,{y:start+Math.PI*16,duration:1,ease:'power2.inOut'},0);
 timeline.to(text,{opacity:0,y:-12,duration:.18,ease:'power2.in'},0).to(document.documentElement,{'--accent':v.accent,'--backdrop':v.backdrop,duration:1,ease:'power2.inOut'},0).call(()=>commit(v,model,token),[],.5).fromTo(text,{opacity:0,y:18},{opacity:1,y:0,duration:.3,ease:'power2.out'},.7);wake();
}
function releaseDrag(e){if(!drag||e&&drag.id!==e.pointerId)return;const id=drag.id;drag=null;if(stage.hasPointerCapture(id))stage.releasePointerCapture(id);if(reduced.matches)velocity=0;wake();}
stage.addEventListener('pointerdown',e=>{if(e.button!==0||transitioning||!currentModel||photoMode||contextFailed)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,horizontal:false};velocity=0;stage.setPointerCapture(e.pointerId);wake();});
stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.horizontal&&Math.abs(dx)>3&&Math.abs(dx)>Math.abs(dy)*1.1)drag.horizontal=true;
 if(drag.horizontal){e.preventDefault();const change=dx/stage.clientWidth*Math.PI*1.5;manualYaw+=change;turnGroup.rotation.y=manualYaw;velocity=Math.max(-6,Math.min(6,change/Math.max(.008,(e.timeStamp-drag.time)/1000)));draw();}
 drag.x=e.clientX;drag.y=e.clientY;drag.time=e.timeStamp;
},{passive:false});
for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,releaseDrag);
stage.addEventListener('keydown',e=>{if(transitioning||!currentModel)return;const delta=e.key==='ArrowLeft'?-.2:e.key==='ArrowRight'?.2:0;if(delta||e.key==='Home'){e.preventDefault();manualYaw=e.key==='Home'?0:manualYaw+delta;velocity=0;turnGroup.rotation.y=manualYaw;draw();}});
photoToggle.addEventListener('click',()=>{photoMode=!photoMode;updateVisibility();draw();});
new ResizeObserver(resize).observe(stage);new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)wake();else stop();},{rootMargin:'80px'}).observe(stage);
document.addEventListener('visibilitychange',()=>document.hidden?stop():wake());window.addEventListener('blur',()=>{releaseDrag();velocity=0;});
reduced.addEventListener('change',()=>{velocity=0;releaseDrag();timeline?.kill();void select(requested.index);wake();});
window.addEventListener('pagehide',()=>{timeline?.kill();stop();});
function projectedFit(){if(!currentModel||!camera)return null;scene.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(currentModel),points=[];for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z])points.push(new THREE.Vector3(x,y,z).project(camera));return {left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.max(...points.map(p=>p.y)),bottom:Math.min(...points.map(p=>p.y))};}
window.DEExperience=Object.freeze({select:id=>select(catalog.findIndex(v=>v.id===id)),snapshot:()=>({active:active.id,requested:requested.id,title:$('#product-name').textContent,photo:photo.getAttribute('src'),selected:buttons.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.id,transitioning,models:cache.size,fit:projectedFit(),modelReady:Boolean(currentModel),modelId:currentModel?.name,webgl:Boolean(renderer&&!contextFailed),reduced:reduced.matches,yaw:turnGroup?.rotation.y||0,frames,pixelRatio:renderer?.getPixelRatio()||0,count:catalog.length,bounds:currentModel&&camera?new THREE.Box3().setFromObject(currentModel).getSize(new THREE.Vector3()).toArray():null})});
initRenderer();void select(0);
