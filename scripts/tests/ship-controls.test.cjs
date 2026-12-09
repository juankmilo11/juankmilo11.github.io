const test=require('node:test'),assert=require('node:assert/strict');
const controls=require('../../shared/ship-controls.js');
test('flight unlocks only at maximum positive rotation speed',()=>{
  for(const speed of [30,7,2,0,-1,NaN,Infinity])assert.equal(controls.unlocked(speed),false);
  assert.equal(controls.unlocked(.5),true);
});
test('the floating joystick has a quiet margin and bounded diagonal thrust',()=>{
  for(const [x,y]of[[0,0],[6,0],[0,-8],[4,4]])assert.equal(controls.joystick(x,y).power,0);
  const halfway=controls.joystick(18,0);assert.equal(halfway.x,.5);assert.equal(halfway.y,0);
  const diagonal=controls.joystick(150,-150);assert.equal(diagonal.power,1);assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-10);
});
test('clock, flight and both transformation directions remain distinguishable',()=>{
  assert.equal(controls.phase(0,0),'clock');assert.equal(controls.phase(0,1),'deploying');
  assert.equal(controls.phase(.6,1),'deploying');assert.equal(controls.phase(1,1),'flight');
  assert.equal(controls.phase(1,0),'folding');assert.equal(controls.phase(.3,0),'folding');
});
