const test=require('node:test');
const assert=require('node:assert/strict');
const life=require('../../shared/orb-life.js');
const physics=require('../../shared/orb-physics.js');

test('satellites stay inside the viewport, physically separate in 3D and genuinely cross behind the core',()=>{
 for(const[w,h]of[[320,320],[320,480],[390,844],[844,390],[1440,900],[2560,1080]]){
  const radii=[...Array(4).fill(life.controlRadius('app',w,h)),life.controlRadius('small',w,h),life.controlRadius('core',w,h)],layout=life.orbitLayout(radii,w,h,55);let rearOcclusions=0;
  for(let step=0;step<720;step++){
   const points=radii.map((r,i)=>{const p=life.orbitPoint(layout,i,step*Math.PI/360),scale=life.perspectiveScale(h,p.depth);return{...p,r:r*scale,worldRadius:r,wx:(p.x-layout.x)/scale,wy:(p.y-layout.y)/scale};});
   for(const[p,i]of points.map((p,i)=>[p,i])){assert.ok(p.x-p.r>=-1&&p.x+p.r<=w+1&&p.y-p.r>=-1&&p.y+p.r<=h+1,`clipped ${w}x${h}`);for(const q of points.slice(i+1))assert.ok(Math.hypot(p.wx-q.wx,p.wy-q.wy,p.depth-q.depth)>p.worldRadius+q.worldRadius+1,`3D intersection ${w}x${h}`);}
   const core=points.at(-1);rearOcclusions+=points.slice(0,-1).filter(p=>p.depth<0&&Math.hypot(p.x-core.x,p.y-core.y)<p.r+core.r).length;
  }
  assert.ok(rearOcclusions>10,`Far bubbles must pass behind the Yin Yang at ${w}x${h}`);
 }
});

test('exactly one percent of uniformly spaced wall rolls cause damage',()=>{
  let hits=0;
  for(let i=0;i<10000;i++)hits+=life.damageAfterBounce(0,()=>(i+.5)/10000);
  assert.equal(hits,100);
  assert.equal(life.damageAfterBounce(0,()=>.01),0);
  assert.equal(life.damageAfterBounce(0,()=>.009999),1);
});

test('ship impacts have an independent two percent probability',()=>{
  let hits=0;
  for(let i=0;i<10000;i++)hits+=life.damageAfterShipImpact(0,()=>(i+.5)/10000);
  assert.equal(hits,200);
  assert.equal(life.shipFractureChance,.02);
  assert.equal(life.damageAfterShipImpact(0,()=>.02),0);
  assert.equal(life.damageAfterShipImpact(0,()=>.019999),1);
  // Small leaves can burst on either kind of impact, producing no descendants.
  assert.equal(life.damageAfterBounce(0,()=>0),1);
  assert.deepEqual(life.splitChildren({generation:2}),[]);
});

test('the two scene fields remain gentle',()=>{
  assert.deepEqual(life.field('road',0,0,800,600,3),{x:0,y:0});
  for(const world of ['galaxy'])for(let i=0;i<100;i++){
    const field=life.field(world,i*8,i*6,800,600,i*.2);
    assert.ok(Math.hypot(field.x,field.y)<7);
  }
});

test('particle contact callback fires only on incoming physical sphere impacts',()=>{
  const a=physics.createBody({x:100,y:100,r:20,mass:1,vx:100}),b=physics.createBody({x:150,y:100,r:20,mass:1,vx:0});
  const impacts=[]; const options={width:600,height:400,onCollision:(a,b,c)=>impacts.push(c)};
  physics.step([a,b],.2,options);
  assert.equal(impacts.length,1);assert.equal(impacts[0].speed,100);
  physics.step([a,b],.2,options); assert.equal(impacts.length,1);
});

test('splitting conserves mass, creates two functional children, then four inert leaves',()=>{
  const parent={x:100,y:200,vx:30,vy:-20,r:50,mass:4,generation:0};
  const children=life.splitChildren(parent);
  assert.equal(children.length,2);
  assert.equal(children.reduce((sum,c)=>sum+c.mass,0),parent.mass);
  assert.ok(children.every(c=>c.functional&&c.generation===1&&c.r===36));
  assert.ok(Math.hypot(children[0].x-children[1].x,children[0].y-children[1].y)>parent.r);
  const leaves=children.flatMap(life.splitChildren);
  assert.equal(leaves.length,4);
  assert.ok(leaves.every(c=>!c.functional&&c.generation===2&&c.r<36));
  assert.equal(leaves.reduce((sum,c)=>sum+c.mass,0),parent.mass);
  assert.deepEqual(leaves.flatMap(life.splitChildren),[]);
});
test('entry and reorganization make one continuous Z orbit, gather behind the core and settle without a jump',()=>{
 for(const[w,h]of[[320,320],[390,844],[844,390],[1440,900]]){
  const layout=life.orbitLayout([22,22,22,22,16,24],w,h,55);layout.phase=.37;
  for(let i=0;i<layout.count;i++){
   const start={x:w*.2,y:h*.6,depth:30,reform:1};assert.deepEqual(life.returnPoint(layout,i,start,0),{x:start.x,y:start.y});
   const gather=life.returnPose(layout,i,start,.2);assert.ok(Math.hypot(gather.x-layout.x,gather.y-layout.y)<1e-8);assert.ok(gather.depth<0&&gather.reform===0);
   const end=life.returnPose(layout,i,start,1),home=life.orbitPoint(layout,i,layout.phase);assert.ok(Math.hypot(end.x-home.x,end.y-home.y)<1e-8);assert.equal(end.depth,home.depth);
   let angle=null,turn=0,near=0,far=100;
   for(let j=1;j<=1000;j++){const q=j/1000,p=life.arrivalPose(layout,i,q),projection=life.perspectiveScale(h,p.depth);near=Math.max(near,projection);far=Math.min(far,projection);const a=Math.atan2((p.y-layout.y)/layout.ry,(p.x-layout.x)/layout.rx);if(angle!==null)turn+=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));angle=a;assert.ok(Number.isFinite(p.x+p.y+p.depth));}
   assert.ok(turn>12.56&&turn<12.57);const scales=Array.from({length:360},(_,j)=>life.perspectiveScale(h,life.orbitPoint(layout,i,j*Math.PI/180).depth));assert.ok(Math.max(...scales)>2.15&&Math.min(...scales)<.65,'Every satellite visibly travels near and far');
   const before=life.arrivalPose(layout,i,.9999);assert.ok(Math.hypot(before.x-end.x,before.y-end.y)<.001,'C2 settle has no positional snap');
  }
 }
});
