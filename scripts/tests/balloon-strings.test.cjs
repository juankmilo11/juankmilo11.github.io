const test=require('node:test');
const assert=require('node:assert/strict');
const strings=require('../../shared/balloon-strings.js');

test('a pulled string trails its anchor, reverses and settles without stretching',()=>{
  const rope=strings.create(200,200,50);
  for(let i=1;i<=120;i++)strings.advance(rope,200+i,200,50,1/60,60,0);
  assert.ok(rope.points.at(-1).x<rope.x-20);
  for(let i=1;i<=160;i++)strings.advance(rope,320-i,200,50,1/60,-60,0);
  assert.ok(rope.points.at(-1).x>rope.x+20);
  for(let i=0;i<1000;i++)strings.advance(rope,160,200,50,1/60);
  assert.ok(rope.motion<.001);
  assert.ok(Math.abs(rope.points.at(-1).x-160)<.1);
  assert.ok(Math.abs(rope.points.at(-1).y-200-rope.length)<.1);
  assert.equal(rope.points[0].x,160);assert.equal(rope.points[0].y,200);
});

test('strings remain bounded at 30, 60 and 120Hz and recover after resize or suspension',()=>{
  const tips=[];
  for(const hz of [30,60,120]){
    const rope=strings.create(200,200,43);
    for(let i=1;i<=hz*3;i++)strings.advance(rope,200+i/hz*60,200,43,1/hz,60,0);
    const sum=rope.points.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-rope.points[i].x,p.y-rope.points[i].y),0);
    assert.ok(sum<rope.length*1.03);
    tips.push(rope.points.at(-1).x);
    strings.advance(rope,900,700,25,10,0,0);
    assert.equal(rope.points[0].x,900);assert.equal(rope.points[0].y,700);
    assert.ok(rope.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
    assert.ok(Math.abs(rope.points.at(-1).y-700-rope.length)<.01);
  }
  assert.ok(Math.max(...tips)-Math.min(...tips)<1);
});

test('latex neck lags a pull, stretches upwards and relaxes after a reversal',()=>{
  const neck=strings.createNeck();
  for(let i=0;i<90;i++)strings.advanceNeck(neck,1/60,160,-180,.15);
  assert.ok(neck.bend<-.7);assert.ok(neck.stretch>.12);
  for(let i=0;i<90;i++)strings.advanceNeck(neck,1/60,-160,0,-.15);
  assert.ok(neck.bend>.7);
  for(let i=0;i<300;i++)strings.advanceNeck(neck,1/60);
  assert.ok(Math.abs(neck.bend)<.001&&Math.abs(neck.stretch)<.001&&neck.motion<.001);
});

test('neck response stays bounded across frame rates, extreme impulses and reduced motion',()=>{
  const bends=[];
  for(const hz of [30,60,120]){
    const neck=strings.createNeck();
    for(let i=0;i<hz*2;i++)strings.advanceNeck(neck,1/hz,120,-120,.4);
    bends.push(neck.bend);
    for(let i=0;i<100;i++)strings.advanceNeck(neck,10,i%2?1e5:-1e5,-1e5,1);
    assert.ok(Number.isFinite(neck.bend)&&Math.abs(neck.bend)<=2.25);
    assert.ok(neck.stretch>=-.24&&neck.stretch<=.38);
    strings.advanceNeck(neck,0,100,100,1);
    assert.equal(neck.bend,0);assert.equal(neck.motion,0);
  }
  assert.ok(Math.max(...bends)-Math.min(...bends)<.03);
});
