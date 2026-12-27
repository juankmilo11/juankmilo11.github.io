// Bake the existing original 3D actors once, rather than render a second 3D
// world on every visitor's device. Transparent atlases retain the modeled gait.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),out=path.join(root,'img/fondos/fontana/actors');
const html=`<style>body{margin:0}canvas{display:block}</style><script type="module">
import * as T from '/pages/paula/js/vendor/three.module.js';
import {loadFontanaPark,PARK_ACTORS} from '/shared/fontana-park.js';
import {walkingGait} from '/shared/fontana-street-life.js';
import {visitAt} from '/shared/fontana-ambient-life.js';
const park=(await loadFontanaPark(T)).create(),r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.setPixelRatio(1);document.body.append(r.domElement);
const original=[...park.scene.children],groups=original.filter(x=>x.isGroup),layer=n=>groups.find(g=>g.name.startsWith(n+' '));
window.poster=(w,h)=>{original.forEach(x=>x.visible=true);for(const n of ['26','27','33','34','36','37','38'])layer(n).visible=false;park.resize(w,h);park.animate(0,{reduced:true});r.setSize(w,h);park.configureRenderer(r);r.render(park.scene,park.camera);return r.domElement.toDataURL('image/webp',.93)};
const specs={family:{n:'34',match:/adult blue/,time:12,w:160,h:176,size:2.4},child:{n:'34',match:/child amber/,time:12,w:100,h:128,size:1.45},dog:{n:'36',match:/dog enter/,time:12,w:192,h:96,size:1.35},person:{n:'34',match:/^park-enter/,time:12,w:112,h:176,size:2.1},car:{n:'33',match:/car-ochre/,time:23,w:240,h:104,size:4.5},bicycle:{n:'26',time:10,w:216,h:176,size:2.7},bird:{n:'27',time:18,w:128,h:96,size:1.1},plane:{n:'37',time:8,w:144,h:80,size:7.4}};
window.atlas=kind=>{
 const s=specs[kind],g=layer(s.n),selected=s.match?g.children.filter(o=>s.match.test(o.name)):g.children;
 original.forEach(o=>o.visible=o.isLight||o===g);g.visible=true;g.children.forEach(o=>o.visible=selected.includes(o));
 park.scene.background=null;park.scene.fog=null;r.shadowMap.enabled=false;
 const camera=new T.PerspectiveCamera(35,s.w/s.h,.01,1000),atlas=document.createElement('canvas');atlas.width=s.w*8;atlas.height=s.h*4;const c=atlas.getContext('2d');r.setSize(s.w,s.h);r.setClearColor(0,0);
 const familySpeed=Math.abs(PARK_ACTORS[2].to-PARK_ACTORS[2].from)*42/PARK_ACTORS[2].duration,visitorSpeed=visitAt('enter',12).speed;
 const period=kind==='family'?1/walkingGait(0,familySpeed).cadence:kind==='child'?1/walkingGait(0,familySpeed,.62,0,true).cadence:kind==='person'?1/walkingGait(0,visitorSpeed).cadence:kind==='dog'?.38/(visitorSpeed*.62):kind==='bicycle'?1/1.5:kind==='bird'?Math.PI*2/27:kind==='car'?Math.PI*.6/(1.36*58/20):1;
 let anchor=null;
 for(let i=0;i<32;i++){
  park.animate(s.time+i/32*period,{reduced:false,dt:1/24});g.children.forEach(o=>o.visible=selected.includes(o));selected.forEach(o=>{o.visible=true;if(['family','child','person','dog'].includes(kind))o.rotation.y=0;});
  park.scene.updateMatrixWorld(true);const box=new T.Box3();selected.forEach(o=>box.union(new T.Box3().setFromObject(o)));const measured=box.getCenter(new T.Vector3());if(!anchor)anchor=measured.clone().sub(selected[0].position);const center=selected[0].position.clone().add(anchor);
  const distance=s.size/(2*Math.tan(35*Math.PI/360));camera.position.copy(center).add(new T.Vector3(.12,.12,1).normalize().multiplyScalar(distance));camera.lookAt(center);r.render(park.scene,camera);c.drawImage(r.domElement,(i%8)*s.w,Math.floor(i/8)*s.h);
 }
 return {data:atlas.toDataURL('image/webp',.91),cell:[s.w,s.h],frames:32,sourcePeriod:period,sampling:"one complete gait cycle"};
};
window.occlusion=(w,h)=>{park.resize(w,h);park.animate(0,{reduced:true});original.forEach(o=>o.visible=o.isLight||['18','19','20','21','22','29','30'].some(n=>o.name.startsWith(n+' ')));park.scene.background=null;r.shadowMap.enabled=false;r.setSize(w,h);r.setClearColor(0,0);r.render(park.scene,park.camera);return r.domElement.toDataURL('image/webp',.94)};
window.ready=true;</script>`;
const server=http.createServer((q,s)=>{const p=new URL(q.url,'http://localhost').pathname;if(p==='/')return s.end(html);const f=path.resolve(root,'.'+p);if(!f.startsWith(root+'/')||!fs.existsSync(f))return s.writeHead(404).end();s.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':'application/octet-stream');fs.createReadStream(f).pipe(s)});
(async()=>{fs.mkdirSync(out,{recursive:true});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});try{const p=await b.newPage();p.on('pageerror',e=>console.error(e));await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>window.ready,null,{timeout:120000});
 const manifest={source:'original Fontana 3D actors',columns:8,rows:4,actors:{}};
 if(!process.env.PARK_ONLY_OCCLUSION)for(const kind of ['family','child','person','dog','car','bicycle','bird','plane']){const {data,...meta}=await p.evaluate(k=>atlas(k),kind);fs.writeFileSync(path.join(out,kind+'.webp'),Buffer.from(data.split(',')[1],'base64'));manifest.actors[kind]=meta;console.log('Baked',kind)}
 // New empty park images: no resident, traffic, or partially visible crossings.
 // Reload restores the sky/fog after the transparent actor pass.
 await p.reload();await p.waitForFunction(()=>window.ready,null,{timeout:120000});
 if(!process.env.PARK_ONLY_OCCLUSION&&!process.env.PARK_ONLY_ACTORS)for(const [name,w,h]of [['quiet-desktop',1600,900],['quiet-mobile',720,1280]]){const data=await p.evaluate(([w,h])=>poster(w,h),[w,h]);fs.writeFileSync(path.join(out,'..',name+'.webp'),Buffer.from(data.split(',')[1],'base64'));console.log('Baked',name)}
 if(!process.env.PARK_ONLY_ACTORS)for(const [name,w,h]of [['occlusion-desktop',1600,900],['occlusion-mobile',720,1280]]){const data=await p.evaluate(([w,h])=>occlusion(w,h),[w,h]);fs.writeFileSync(path.join(out,'..',name+'.webp'),Buffer.from(data.split(',')[1],'base64'));console.log('Baked',name)}
 if(!process.env.PARK_ONLY_OCCLUSION)fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
