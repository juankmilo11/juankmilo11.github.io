const test=require('node:test'),assert=require('node:assert/strict'),yin=require('../../shared/yin-sphere.js');
test('spherical yin yang has complementary meridians and exactly balanced ink including the eyes',()=>{
 let dark=0,total=0;
 for(let j=0;j<240;j++){const y=-1+(j+.5)/120,r=Math.sqrt(1-y*y);
  for(let i=0;i<360;i++){const a=(i+.37)/360*Math.PI*2,x=r*Math.sin(a),z=r*Math.cos(a);
   const ink=yin.ink(x,y,z);dark+=ink;total++;
   assert.equal(ink+yin.ink(-x,y,-z),1,'opposite meridians exchange equal surface areas');
  }
 }
 assert.equal(dark/total,.5);
});
test('front eyes, smooth silhouette and back mapping stay finite through a complete rotation',()=>{
 assert.equal(yin.ink(0,.5,Math.sqrt(.75)),1);assert.equal(yin.ink(0,-.5,Math.sqrt(.75)),0);
 assert.equal(yin.ink(0,.5,-Math.sqrt(.75)),0);assert.equal(yin.ink(0,-.5,-Math.sqrt(.75)),1);
 for(let i=0;i<720;i++)for(const y of[-.999999,-.7,-.001,.001,.7,.999999]){const a=i*Math.PI/360,r=Math.sqrt(1-y*y);assert.ok([0,1].includes(yin.ink(r*Math.sin(a),y,r*Math.cos(a))));}
});
