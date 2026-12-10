// Isolated production-like build: fixtures never enter the published FCT bundle.
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const project=path.resolve(__dirname,'../projects/FCT');
const buildRoot=path.resolve(__dirname,'../dist/fct-cards-qa-build');
const output=process.env.FCT_QA_OUTPUT||path.join(os.tmpdir(),'fct-cards-qa');
const PASS={kind:'pass'},passes=()=>Array.from({length:3},()=>({...PASS}));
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
    load(s){phaseToken++;three?.cancelIntro();three?.cancelPlayback();presenting=false;reviewPlaying=false;playbackState=null;playbackEvent=null;playbackExchange=null;currentEvent=null;currentExchange=null;planning=false;resolving=false;roundPrepared=0;reviewIndex=null;history=[];clearIntent();forecastMemo=null;aiWorker?.terminate();aiWorker=null;match=structuredClone(s);viewer='w';draft=[];selectedId=null;selectedSquare=null;inspectedId=null;lastEvent=null;$('#result-dialog').close();prepareRound();aiWorker?.terminate();aiWorker=null;aiPending=Promise.resolve(Array.from({length:3},()=>({kind:'pass'})));},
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
   s.hands={w:[],b:[]};for(const side of ['w','b'])engine.dealHand(s,side);return s;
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
  async function tutorial(p,width,height){
   await p.goto(origin,{waitUntil:'domcontentloaded'});await p.locator('#tutorial-open').click();
   const dialog=p.locator('#fct-tutorial');await dialog.waitFor({state:'visible'});assertInside(await dialog.boundingBox(),width,height,'Tutorial');
   assert.match(await p.locator('#tutorial-title').textContent(),/formación/i);
   await p.locator('[data-tutorial-next]').click();assert.equal(await p.locator('[data-tutorial-card]').count(),5);
   assert.equal(await p.locator('[data-tutorial-next]').isDisabled(),true);
   await p.locator('[data-tutorial-card]').first().click();await p.locator('[data-tutorial-wait]').click();await p.locator('[data-tutorial-wait]').click();
   assert.equal(await p.locator('.tutorial-plan .tutorial-slot:not(.is-empty)').count(),3);
   const initial=await p.locator('.tutorial-slot-copy').allTextContents();await p.locator('[data-tutorial-down="0"]').click();
   assert.deepEqual(await p.locator('.tutorial-slot-copy').allTextContents(),[initial[1],initial[0],initial[2]]);
   await p.locator('[data-tutorial-remove="0"]').click();assert.equal(await p.locator('[data-tutorial-next]').isDisabled(),true);await p.locator('[data-tutorial-wait]').click();
   await p.locator('[data-tutorial-next]').click();assert.equal(await p.locator('.tutorial-exchange-columns .is-hidden').count(),3);
   await p.locator('[data-tutorial-reveal]').click();assert.equal(await p.locator('.tutorial-exchange-columns .is-hidden').count(),0);
   for(let i=0;i<6;i++)await p.locator('[data-tutorial-reveal]').click();assert.match(await p.locator('.tutorial-reveal .tutorial-hint').textContent(),/ronda 2/i);
   await p.screenshot({path:path.join(output,`tutorial-${width}x${height}.png`),timeout:20000});
   assert.equal(await overflow(p),false);await p.keyboard.press('Escape');assert.equal(await dialog.isVisible(),false);
   assert.equal(await p.locator('#tutorial-open').evaluate(n=>n===document.activeElement),true);
   console.log(`PASS ${width}×${height}: tutorial, three-card practice, order editing, dual reveal and Escape focus`);
  }
  const sizes=[[1440,950],[390,844],[320,568],[844,390]].filter(([w])=>!process.env.FCT_QA_WIDTH||process.env.FCT_QA_WIDTH.split(',').map(Number).includes(w));
  for(const [width,height]of sizes){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:'reduce'});
   const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
   await tutorial(p,width,height);
   await p.goto(origin+'tactics.html',{waitUntil:'domcontentloaded'});await ready(p);await check3d(p,width,height,'field-3d');
   await p.evaluate(()=>window.qaCards.opponent(Array.from({length:3},()=>({kind:'pass'}))));
   const start=await state(p),handIds=await p.locator('#card-hand [data-card-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.cardId));
   assert.equal(handIds.length,5);assert.equal(new Set(handIds).size,5);assert.equal(start.match.units.filter(u=>!u.captured).length,32);
   assert.deepEqual(start.match.units.filter(u=>u.color==='w'&&u.square[1]==='1').sort((a,b)=>a.square.localeCompare(b.square)).map(u=>u.type),start.match.units.filter(u=>u.color==='b'&&u.square[1]==='8').sort((a,b)=>a.square.localeCompare(b.square)).map(u=>u.type));
   assertInside(await p.locator('.command-column').boundingBox(),width,height,'Scrollable command viewport');
   const boardBox=await p.locator('#board-2d').boundingBox(),handBox=await p.locator('#card-hand').boundingBox();
   assert.ok(boardBox.width>=159&&boardBox.height>=159,`2D board remains usable: ${JSON.stringify(boardBox)}`);assert.equal(intersects(boardBox,handBox),false,'hand must not cover the interactive board');assert.equal(await overflow(p),false);
   const offered=new Set(start.match.hands.w.map(c=>[c.unitId,c.target,c.promotion??''].join(':')));
   const outside=engine.getAvailableOrders(start.match,'w').find(c=>!offered.has([c.unitId,c.target,c.promotion??''].join(':')));
   assert.ok(outside,'initial board has moves outside the five-card hand');
   await p.locator(`[data-square="${outside.from}"]`).click();await p.locator(`[data-square="${outside.target}"]`).click();
   assert.equal((await state(p)).draft.length,0);assert.equal((await state(p)).pendingTarget,null,'board cannot invent a move outside the hand');
   // Advancing browser time must neither auto-submit nor replace the fixed hand.
   await p.clock.install();await p.clock.fastForward(25000);const untimed=await state(p);
   assert.equal(untimed.match.round,start.match.round);assert.equal(untimed.planning,true);assert.equal(untimed.draft.length,0);
   assert.deepEqual(await p.locator('#card-hand [data-card-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.cardId)),handIds);
   await p.clock.resume();
   await p.locator('#card-hand [data-card-id]:not(:disabled)').first().click();assert.equal((await state(p)).draft.length,1);
   await fillWait(p,2);assert.equal((await state(p)).draft.length,3);assert.equal((await state(p)).planning,true);assert.equal(await p.locator('#plan-confirm').isEnabled(),true);
   const queued=(await state(p)).draft;await p.locator('[data-plan-down="0"]').click();
   assert.equal((await state(p)).draft[0].kind,'pass');assert.equal((await state(p)).draft[1].cardId,queued[0].cardId);
   await p.locator('[data-plan-remove="0"]').click();assert.equal((await state(p)).draft.length,2);assert.equal(await p.locator('#plan-confirm').isDisabled(),true);
   await fillWait(p,1);assert.deepEqual(await p.locator('#card-hand [data-card-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.cardId)),handIds);
   await p.screenshot({path:path.join(output,`card-plan-${width}x${height}.png`),timeout:20000});
   await p.locator('#plan-confirm').click();await p.locator('#exchange-panel').waitFor({state:'visible'});
   assert.equal(await p.locator('#exchange-white li').count(),3);assert.equal(await p.locator('#exchange-black li').count(),3);
   await p.waitForFunction(()=>window.qaCards.get().planning&&window.qaCards.get().match.round===2,null,{timeout:25000});
   const resolved=await state(p);assert.equal(resolved.match.log.length,6);assert.deepEqual(resolved.match.log.map(e=>e.side),['w','b','w','b','w','b']);
   await control(p,'#review-open');await p.locator('[data-review="first"]').click();await p.waitForFunction(()=>!window.qaCards.get().reviewPlaying);
   await p.locator('[data-review="last"]').click();await p.waitForFunction(()=>!window.qaCards.get().reviewPlaying);
   assert.equal(await p.locator('#exchange-white li').count(),3);assert.equal(await p.locator('#exchange-black li').count(),3);await p.locator('#review-return').click();
   if(width===1440){
    // Capturing a king keeps the rival's remaining piece and completes six actions.
    const capture=fixture({'w-k':'a1','w-r':'d4','b-k':'d8','b-r':'h7'}),card=engine.getAvailableOrders(capture,'w').find(o=>o.unitId==='w-r'&&o.target==='d8');assert.ok(card);fixedHand(capture,'w',[card]);
    await load(p,capture);await p.locator('#card-hand [data-card-id]').click();await fillWait(p,2);await confirmAndFinish(p,2);
    const after=await state(p);assert.equal(after.match.units.find(u=>u.id==='b-k').captured,true);assert.equal(after.match.winner,null);assert.equal(after.match.log.length,6);assert.equal(await p.locator('#result-dialog').isVisible(),false);
    await check3d(p,width,height,'captured-king-3d');assert.equal(await p.evaluate(()=>qaCardScene.rack.has('b-k')&&!qaCardScene.units.has('b-k')),true);
    await control(p,'#review-open');await p.locator('[data-review="first"]').click();await p.waitForFunction(()=>!qaCards.get().reviewPlaying);await view(p,'3d');assert.equal(await p.evaluate(()=>qaCardScene.units.has('b-k')&&!qaCardScene.rack.has('b-k')),true);await p.locator('#review-return').click();await view(p);
    const ending=fixture({'w-k':'a1','w-r':'d4','b-k':'h8'},20);await load(p,ending);await fillWait(p);await p.locator('#plan-confirm').click();await p.locator('#result-dialog[open]').waitFor();
    assert.equal((await state(p)).match.winner,'w');assert.equal((await state(p)).match.round,20);assert.match(await p.locator('#result-description').textContent(),/pieza/i);
    const draw=fixture({'w-k':'a1','w-r':'d4','b-k':'h8','b-r':'g7'},20);await load(p,draw);await fillWait(p);await p.locator('#plan-confirm').click();await p.locator('#result-dialog[open]').waitFor();assert.equal((await state(p)).match.winner,'draw');assert.match(await p.locator('#result-title').textContent(),/empate/i);
    console.log('PASS king capture continues, round20 survivor score and tied-result dialog');
   }
   if(await p.locator('#result-dialog').isVisible())await p.locator('#result-again').click();
   else{p.once('dialog',dialog=>dialog.accept());await control(p,'#new-match');}
   await ready(p);const reset=await state(p);assert.equal(reset.match.round,1);assert.equal(reset.draft.length,0);assert.equal(reset.match.units.filter(u=>!u.captured).length,32);assert.equal(reset.match.hands.w.length,5);
   if(width===1440){
    // A fresh match owns a real Worker: no scripted opponent reply here.
    await fillWait(p);await confirmAndFinish(p,2);
    const live=await state(p);assert.equal(live.match.log.length,6);
    const ownHand=new Set(live.currentExchange.plans.b.filter(o=>o.kind==='move').map(o=>o.cardId));
    assert.equal(ownHand.size,live.currentExchange.plans.b.filter(o=>o.kind==='move').length);
    assert.equal(await p.locator('#exchange-black li').count(),3);
    console.log('PASS real AI Worker seals its dealt hand and completes a six-action round');
   }
   assert.deepEqual(errors,[]);console.log(`PASS ${width}×${height}: fixed hand, no timer, queue edit/confirmation, six-action reveal, review and fresh-match reset; no overflow`);await context.close();
  }
 }finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1;});
