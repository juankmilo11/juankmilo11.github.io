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
test('two successful rolls crack then break, while ordinary bounces preserve damage',()=>{
  let damage=life.damageAfterBounce(0,()=>0);
  assert.equal(damage,1);
  damage=life.damageAfterBounce(damage,()=>.9); assert.equal(damage,1);
  damage=life.damageAfterBounce(damage,()=>0); assert.equal(damage,2);
  assert.equal(life.damageAfterBounce(damage,()=>0),2);
});
test('scene fields remain gentle and liquid uses one coherent current',()=>{
  assert.deepEqual(life.field('road',0,0,800,600,3),{x:0,y:0});
  assert.deepEqual(life.field('liquid',100,200,800,600,3),life.field('liquid',700,400,800,600,3));
  for(const world of ['galaxy','liquid'])for(let i=0;i<100;i++){
    const field=life.field(world,i*8,i*6,800,600,i*.2);
    assert.ok(Math.hypot(field.x,field.y)<7);
  }
});
test('fragments fall and remain on the floor in every scene, including after resize',()=>{
  for(const world of ['road','galaxy','liquid']){
    const p={x:400,y:100,vx:30,vy:0,size:20,angle:0,spin:2,landed:false};
    for(let i=0;i<600;i++)life.stepShard(p,1/60,world,800,600,i/60);
    assert.equal(p.landed,true); assert.equal(p.y,591); assert.equal(p.vy,0);
    for(let i=0;i<100;i++){life.stepShard(p,1/60,world,800,600,i/60);assert.equal(p.y,591);}
    life.stepShard(p,1/60,world,320,400,1);assert.equal(p.y,391);assert.ok(p.x<=312);
  }
});
test('particle contact callback fires only on incoming physical sphere impacts',()=>{
  const a=physics.createBody({x:100,y:100,r:20,mass:1,vx:100}),b=physics.createBody({x:150,y:100,r:20,mass:1,vx:0});
  const impacts=[]; const options={width:600,height:400,onCollision:(a,b,c)=>impacts.push(c)};
  physics.step([a,b],.2,options);
  assert.equal(impacts.length,1);assert.equal(impacts[0].speed,100);
  physics.step([a,b],.2,options); assert.equal(impacts.length,1);
});
