const assert=require('node:assert/strict');const{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
 if(!process.env.JK_QA_MOBILE_ONLY){
 const c=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:.6,reducedMotion:'reduce'});await c.route(/\/shared\/depth-wallpaper\.js/,r=>r.abort());
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('net::ERR_FAILED'))errors.push(m.text())});
 await p.goto((process.env.JK_QA_URL||'http://127.0.0.1:4173/'),{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>JKExperience.snapshot().entered&&JKOrbSurfaces.snapshot().framesRendered>0,null,{timeout:45000});
 const initial=await p.evaluate(()=>JKOrbSurfaces.snapshot());assert.equal(initial.status,'ready');assert.equal(initial.yinAsset,'ready');assert.equal(initial.yinDetail,'interactive');assert.equal(initial.yinMapping,'continuous-equal-area');
 await p.screenshot({path:'/tmp/juanka-refined-front.png'});
 // Physical rotation, capture outside bubble and release while remaining hovered.
 await p.emulateMedia({reducedMotion:'no-preference'});const body=await p.evaluate(()=>JKZeroGravity.snapshot().bodies[1]);
 await p.mouse.move(body.x+body.r*.35,body.y);await p.mouse.down({button:'right'});
 await p.waitForFunction(()=>JKOrbSurfaces.snapshot().rightRotation);
 const pinned=await p.evaluate(()=>JKZeroGravity.snapshot().bodies[1]);
 for(let i=1;i<=8;i++){await p.mouse.move(body.x+body.r*.35+i*10,body.y+i*3);await p.waitForTimeout(22);}
 const rotated=await p.evaluate(()=>({s:JKOrbSurfaces.snapshot(),b:JKZeroGravity.snapshot().bodies[1]}));
 assert.ok(Math.hypot(rotated.b.x-pinned.x,rotated.b.y-pinned.y)<.1,'right drag must not translate the sphere');
 assert.notDeepEqual(rotated.s.angularStates[1].q,initial.angularStates[1].q);
 await p.mouse.up({button:'right'});await p.mouse.move(body.x,body.y);
 const release=await p.evaluate(()=>JKOrbSurfaces.snapshot().angularStates[1]);assert.ok(release.manual);assert.ok(Math.hypot(...release.velocity)>.5);
 await p.waitForTimeout(850);const coast=await p.evaluate(()=>JKOrbSurfaces.snapshot().angularStates[1]);assert.ok(coast.manual);assert.notDeepEqual(coast.q,release.q);assert.ok(Math.hypot(...coast.velocity)<Math.hypot(...release.velocity));
 await p.screenshot({path:'/tmp/juanka-refined-spin.png'});
 await p.waitForFunction(()=>!JKOrbSurfaces.snapshot().angularStates[1].manual,null,{timeout:12000});
 // Loss of focus cancels capture safely.
 await p.mouse.move(body.x,body.y);await p.mouse.down({button:'right'});await p.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal(await p.evaluate(()=>JKOrbSurfaces.snapshot().rightRotation),false);await p.mouse.up({button:'right'});
 assert.equal(await p.locator('#reloj,.ship-joystick').count(),0);assert.equal(await p.evaluate(()=>typeof JKClockShip),'undefined');
 await p.locator('.pausa-orbitas').click();await p.waitForFunction(()=>JKZeroGravity.snapshot().motion==='orbiting',null,{timeout:30000}).catch(async error=>{console.log('RETURN DIAGNOSTIC',JSON.stringify(await p.evaluate(()=>({physics:JKZeroGravity.snapshot(),hidden:document.hidden,orb:JKOrbSurfaces.snapshot().framesRendered}))));throw error;});
 // Core keeps orientation when switching from its automatic turn to manual rotation.
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(400);
 const core=await p.evaluate(()=>JKZeroGravity.snapshot().bodies.at(-1));
 await p.mouse.move(core.x+core.r*.2,core.y);
 const facing=await p.evaluate(()=>JKOrbSurfaces.snapshot().angularStates.at(-1).orientation);
 await p.mouse.down({button:'right'});await p.waitForTimeout(200);
 const grabbed=await p.evaluate(()=>JKOrbSurfaces.snapshot().angularStates.at(-1).orientation);
 assert.ok(Math.abs(facing.reduce((sum,v,i)=>sum+v*grabbed[i],0))>.999,'core should not snap when picked up');
 await p.mouse.move(core.x+core.r*.6,core.y+30,{steps:4});await p.mouse.up({button:'right'});await p.waitForTimeout(350);
 const turned=await p.evaluate(()=>JKOrbSurfaces.snapshot().angularStates.at(-1));assert.notDeepEqual(turned.orientation,grabbed);assert.equal(turned.manual,false);
 await p.waitForTimeout(200);assert.deepEqual(await p.evaluate(()=>JKOrbSurfaces.snapshot().angularStates.at(-1).orientation),turned.orientation);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({desktop:true,mapping:initial.yinMapping,pinned:true,inertia:true,drawCalls:initial.drawCalls,clockRemoved:true,responsiveOrbits:true}));await c.close();}
 // Mobile must retain native touches and never engage desktop rotation.
 const mobile=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:.6,isMobile:true,hasTouch:true,reducedMotion:'reduce'});await mobile.route(/\/shared\/depth-wallpaper\.js/,r=>r.abort());const m=await mobile.newPage();await m.goto((process.env.JK_QA_URL||'http://127.0.0.1:4173/'));await m.waitForFunction(()=>JKExperience.snapshot().entered&&JKOrbSurfaces.snapshot().framesRendered>0,null,{timeout:45000});
 await m.locator('.enlace').first().dispatchEvent('pointerdown',{button:2,pointerType:'mouse',pointerId:99});assert.equal(await m.evaluate(()=>JKOrbSurfaces.snapshot().rightRotation),false);await m.screenshot({path:'/tmp/juanka-refined-mobile.png'});await m.evaluate(()=>window.dispatchEvent(new CustomEvent('jk:rotation',{detail:{seconds:.5}})));
 assert.equal(await m.locator('#reloj,.ship-joystick').count(),0);await m.locator('.pausa-orbitas').tap();await m.waitForFunction(()=>JKZeroGravity.snapshot().motion==='resting'||JKZeroGravity.snapshot().motion==='orbiting');
 console.log('PASS mobile touch exclusion, real WebGL, organizer and removed clock/ship');await mobile.close();
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
