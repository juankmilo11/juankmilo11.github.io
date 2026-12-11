// Render the approved geometry into small transparent images for GPU/network failures.
// The capture hook is injected only into this isolated build browser response.
const fs=require('node:fs/promises');
const path=require('node:path');
const{chromium}=require('playwright');
(async()=>{
 const root=path.resolve(__dirname,'..'),source=await fs.readFile(path.join(root,'shared/orb-surfaces.js'),'utf8');
 const hook=`
 window.__captureFallbackArt=()=>{
  stop();renderer.setPixelRatio(1);renderer.setSize(256,256,false);
  camera.left=-1.08;camera.right=1.08;camera.top=1.08;camera.bottom=-1.08;camera.updateProjectionMatrix();
  updateModels(0);const images=[];
  const capture=(model,name,shell=false)=>{
   models.forEach(m=>m.root.visible=false);model.root.visible=true;model.root.position.set(0,0,0);model.root.scale.setScalar(1);
   model.sculpture.rotation.set(.06,-.08,0);model.aura.visible=false;
   if(shell)model.sculpture.children.forEach((item,index)=>item.visible=index===0);
   renderer.render(scene,camera);images.push({name,url:renderer.domElement.toDataURL('image/webp',.95)});
  };
  models.forEach((model,index)=>capture(model,['light','lbd','paca','fct','jk','instagram','yin'][index]));
  capture(models[1],'shell',true);return images;
 };
 `;
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const c=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  await c.route(/\/shared\/orb-surfaces\.js/,r=>r.fulfill({contentType:'text/javascript',body:source.replace('  void initialize();',hook+'  void initialize();')}));
  await c.route(/\/shared\/depth-wallpaper\.js/,r=>r.abort());await c.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());
  const p=await c.newPage();await p.goto(process.env.JK_QA_URL||'http://127.0.0.1:3000',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.JKOrbSurfaces?.status==='ready',null,{timeout:30000});
  const images=await p.evaluate(()=>__captureFallbackArt());
  const dir=path.join(root,'shared/assets/orb-fallback');await fs.mkdir(dir,{recursive:true});
  for(const image of images){const bytes=Buffer.from(image.url.split(',')[1],'base64');await fs.writeFile(path.join(dir,image.name+'.webp'),bytes);console.log(image.name+': '+bytes.length+' bytes');}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
