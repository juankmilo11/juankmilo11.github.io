// Isolated production-like build: fixtures never enter the published FCT bundle.
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const project=path.resolve(__dirname,'../projects/FCT');
const buildRoot=path.resolve(__dirname,'../dist/fct-actions-qa-build');
const output=process.env.FCT_QA_OUTPUT||path.join(os.tmpdir(),'fct-actions-qa');
const PASS={kind:'pass'},passes=()=>Array.from({length:2},()=>({...PASS}));
const state=p=>p.evaluate(()=>window.qaCards.get());

function assertInside(box,width,height,label){
 assert.ok(box&&box.x>=-.6&&box.y>=-.6&&box.x+box.width<=width+.6&&box.y+box.height<=height+.6,`${label} must fit ${width}×${height}: ${JSON.stringify(box)}`);
}
function intersects(a,b){return a&&b&&a.x<b.x+b.width-1&&a.x+a.width>b.x+1&&a.y<b.y+b.height-1&&a.y+a.height>b.y+1;}

(async()=>{
 const {build}=await import(pathToFileURL(require.resolve('vite',{paths:[project]})).href);
 await build({root:project,logLevel:'warn',build:{outDir:buildRoot,emptyOutDir:true},plugins:[{
  name:'card960-browser-fixtures',transform(code,id){
   const normalized=id.replaceAll('\\','/');
   if(normalized.endsWith('/src/tactics-board3d.js')){const marker='return {render,play,resize,';assert.ok(code.includes(marker),'3D test hook matches renderer API');return code.replace(marker,'window.qaCardScene={scene,camera,controls,units,rack,renderer,THREE};'+marker);}
   if(!normalized.endsWith('/src/tactics-ui.js'))return;
   return code+`\nwindow.qaCards={
    get:()=>structuredClone({match,draft,planning,resolving,presenting,history,reviewIndex,currentExchange,currentEvent,selectedId,pendingTarget}),
    async view(next){await setView(next);},
    load(s){phaseToken++;three?.cancelIntro();three?.cancelPlayback();presenting=false;reviewPlaying=false;playbackState=null;playbackEvent=null;playbackExchange=null;currentEvent=null;currentExchange=null;planning=false;resolving=false;roundPrepared=0;reviewIndex=null;history=[];clearIntent();forecastMemo=null;aiWorker?.terminate();aiWorker=null;match=structuredClone(s);viewer='w';draft=[];selectedId=null;selectedSquare=null;inspectedId=null;lastEvent=null;$('#result-dialog').close();prepareRound();aiWorker?.terminate();aiWorker=null;aiPending=Promise.resolve(Array.from({length:2},()=>({kind:'pass'})));},
    opponent(orders){aiWorker?.terminate();aiWorker=null;aiPending=Promise.resolve(orders);}
   };`;
  }
 }]});
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.svg':'image/svg+xml'};
 const server=http.createServer((req,res)=>{
  let file;try{file=path.resolve(buildRoot,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/FCT(?=\/|$)/,''));}catch{res.writeHead(400).end();return;}
  if(file!==buildRoot&&!file.startsWith(buildRoot+path.sep)){res.writeHead(403).end();return;}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  const size=fs.statSync(file).size,range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.setHeader('Accept-Ranges','bytes');
  if(range){const start=+range[1],end=range[2]?Math.min(size-1,+range[2]):size-1;if(start>=size||end<start){res.writeHead(416).end();return;}res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});fs.createReadStream(file,{start,end}).pipe(res);}
  else{res.setHeader('Content-Length',size);fs.createReadStream(file).pipe(res);}
 });
 let browser;
 try{
  fs.mkdirSync(output,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin=`http://127.0.0.1:${server.address().port}/FCT/`;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const engine=await import(pathToFileURL(path.join(project,'src/tactics-engine.js')).href);
  function battle(seed=71){const s=engine.createMatch({seed});for(const side of ['w','b']){engine.autoDeploy(s,side);engine.confirmDeployment(s,side);}engine.beginBattle(s);return s;}
  function fixture(placements,round=1){
   const s=battle();s.round=round;s.firstSide=engine.firstSideForRound(round);
   s.units=s.units.filter(u=>placements[u.id]);for(const u of s.units)Object.assign(u,{square:placements[u.id],homeSquare:placements[u.id],captured:false,hasMoved:true});
   return s;
  }
  function fixedHand(s,side,orders){s.hands[side]=orders.map((order,i)=>({...order,id:`fixture-${side}-${i}`,cardId:`fixture-${side}-${i}`}));}
  async function ready(p){await p.waitForFunction(()=>window.qaCards?.get().planning&&!window.qaCards.get().presenting,null,{timeout:35000});}
  async function view(p,next='2d'){await p.locator(`[data-view="${next}"]`).click();await p.waitForFunction(next=>!document.querySelector(next==='2d'?'#board-2d':'#board-3d').hidden,next);}
  async function control(p,selector){const element=p.locator(selector);if(!await element.isVisible()){const detail=element.locator('xpath=ancestor::details[1]');if(await detail.count())await detail.locator('summary').click();}await element.click();}
  async function load(p,s){await p.evaluate(s=>window.qaCards.load(s),s);await ready(p);await view(p);}
  async function confirmAndFinish(p,nextRound){await p.locator('#plan-confirm').click();await p.waitForFunction(round=>window.qaCards.get().match.round===round&&window.qaCards.get().planning,nextRound,{timeout:25000});}
  async function fillWait(p,n=3){for(let i=0;i<n;i++)await p.locator('#wait-action').click();}
  async function overflow(p){return p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);}
  async function check3d(p,width,height,label){
   await view(p,'3d');await p.waitForFunction(()=>window.qaCardScene?.renderer.info.render.frame>0);
   const projection=await p.evaluate(async()=>{
    const {scene,camera,units,THREE,renderer}=window.qaCardScene;
    if(!scene.getObjectByName('tactics-air')||!scene.getObjectByName('tactics-wind')||(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!scene.getObjectByName('bird-flocks')))throw new Error('Tactical atmosphere missing');
    await Promise.all([...units.values()].map(e=>e.visual.userData.ready));
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    let worstX=0,worstY=0;
    for(const e of units.values()){
     const box=new THREE.Box3().setFromObject(e.visual);
     for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const v=new THREE.Vector3(x,y,z).project(camera);worstX=Math.max(worstX,Math.abs(v.x));worstY=Math.max(worstY,Math.abs(v.y));
     }
    }
    return{worstX,worstY,frames:renderer.info.render.frame};
   });
   assert.ok(projection.worstX<=1.01&&projection.worstY<=1.01,`all real 3D figures fit ${width}×${height}: ${JSON.stringify(projection)}`);
   assertInside(await p.locator('#board-3d canvas').boundingBox(),width,height,'3D canvas');
   await p.screenshot({path:path.join(output,`${label}-${width}x${height}.png`),timeout:20000});await view(p);
  }
  for(const [width,height]of[[1280,900],[390,844],[844,390]].filter(([w])=>!process.env.FCT_QA_WIDTH||Number(process.env.FCT_QA_WIDTH)===w)){
   const c=await browser.newContext({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(25000);
   await p.goto(origin,{waitUntil:'domcontentloaded'});await p.locator('#tutorial-open').click();assert.match(await p.locator('#fct-tutorial').textContent(),/una vez por partida/);await p.keyboard.press('Escape');
   await p.goto(origin+'tactics.html',{waitUntil:'domcontentloaded'});await ready(p);await view(p);
   assert.equal(await p.locator('#card-hand').count(),0);
   const s=fixture({'w-k':'a1','w-r':'d4','w-p1':'f4','b-k':'h8','b-p1':'e6','b-r':'e7'});await load(p,s);
   await p.locator('[data-square="d4"]').click();await p.locator('[data-square="e4"]').click();assert.equal(await p.locator('#piece-focus').isVisible(),true);await p.waitForFunction(()=>document.querySelector('#focus-model canvas'));assert.equal(await p.locator('#remaining-white .army-color').count(),1);assert.ok(!/Blancas|Negras/.test(await p.locator('.army-scoreboard').textContent()));assert.equal(await p.locator('[data-square="e4"] .destination-ghost').count(),1);if(width===1280){await view(p,'3d');assert.equal(await p.evaluate(()=>qaCardScene.scene.getObjectByName('drag-contact-shadow').visible),true);await view(p);}await p.locator('[data-confirm-move]').click();assert.equal((await state(p)).draft.length,1);
   await p.locator('[data-square="e4"]').click();await p.locator('#attack-action').click();assert.match(await p.locator('#hand-note').textContent(),/1 rival · 1 aliado/);assert.ok(await p.locator('.is-attack-zone').count()>0);
   await p.locator('[data-confirm-move]').click();assert.equal((await state(p)).draft.length,2);assert.equal(await p.locator('#plan-confirm').isEnabled(),true);
   assertInside(await p.locator('.command-column').boundingBox(),width,height,'Commands');assert.equal(await overflow(p),false);
   await p.screenshot({path:path.join(output,`actions-${width}.png`),timeout:20000});await confirmAndFinish(p,2);
   const live=await state(p);for(const id of['w-p1','b-p1'])assert.equal(live.match.units.find(u=>u.id===id).captured,true);assert.equal(live.match.units.find(u=>u.id==='b-r').captured,false);assert.equal(live.match.units.find(u=>u.id==='w-r').square,'e4');assert.equal(live.match.units.find(u=>u.id==='w-r').attackUsed,true);assert.equal(live.match.log.length,4);assert.equal(await p.locator('#exchange-white li').count(),2);assert.equal(await p.locator('#exchange-black li').count(),2);
   await control(p,'#review-open');await p.locator('[data-review="first"]').click();await p.waitForFunction(()=>!qaCards.get().reviewPlaying);assert.equal(await p.locator('[data-square="f4"] .tactical-token').count(),1);await p.locator('#review-return').click();
   if(width===1280){await check3d(p,width,height,'attack-replay');p.once('dialog',d=>d.accept());await control(p,'#new-match');await ready(p);await fillWait(p,2);await confirmAndFinish(p,2);assert.equal((await state(p)).match.log.length,4);}
   assert.deepEqual(errors,[]);console.log(`PASS ${width}x${height}: free move + stationary friendly-fire attack, 4-action reveal, replay, tutorial and bounds`);await c.close();
  }
 }finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1;});
