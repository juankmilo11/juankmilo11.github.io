const test=require('node:test');
const assert=require('node:assert/strict');
const life=require('../../shared/orb-life.js');
const physics=require('../../shared/orb-physics.js');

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
