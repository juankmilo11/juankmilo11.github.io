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
