const test=require('node:test');
const assert=require('node:assert/strict');
const life=require('../../shared/orb-life.js');
const physics=require('../../shared/orb-physics.js');

test('satellite paths remain separated and inside portrait, landscape and desktop bounds for a full turn',()=>{
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  for(const [width,height] of [[320,320],[320,480],[390,844],[844,390],[1280,900],[1920,1080]]){
    const radii=['small',...Array(6).fill('app'),'small','core'].map(kind=>life.controlRadius(kind,width,height));
    const layout=life.orbitLayout(radii,width,height,55);
    for(let step=0;step<360;step++){
      const points=radii.map((_,i)=>life.orbitPoint(layout,i,step/180*Math.PI));
      points.forEach((p,i)=>{
        assert.ok(p.x-radii[i]>=0&&p.x+radii[i]<=width,`${width}x${height}: horizontal clipping`);
        assert.ok(p.y-radii[i]>=0&&p.y+radii[i]<=height,`${width}x${height}: vertical clipping`);
        for(let j=0;j<i;j++)assert.ok(Math.hypot(p.x-points[j].x,p.y-points[j].y)>=radii[i]+radii[j],`${width}x${height}: overlapping satellites`);
      });
    }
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
test('reorganization gathers continuously, makes multiple spatial orbits and finishes at home on responsive layouts',()=>{
 for(const [width,height]of[[1440,900],[390,844],[320,568],[844,390]]){
 const layout=life.orbitLayout([28,48,48,48,48,28,50],width,height,55);
 for(let index=0;index<layout.count;index++){
 const start={x:width*.4,y:height*.6};assert.deepEqual(life.returnPoint(layout,index,start,0),start);
 const end=life.returnPoint(layout,index,start,1),home=life.orbitPoint(layout,index,0);
 assert.ok(Math.hypot(end.x-home.x,end.y-home.y)<1e-9);
 let previous=null,turn=0;
 for(let i=171;i<=1000;i++){const p=life.returnPoint(layout,index,start,i/1000);assert.ok(p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height);const a=Math.atan2((p.y-layout.y)/layout.ry,(p.x-layout.x)/layout.rx);if(previous!==null)turn+=Math.atan2(Math.sin(a-previous),Math.cos(a-previous));previous=a;}
 assert.ok(turn>Math.PI*3.8&&turn<Math.PI*6.2,'Each satellite makes two or three continuous spatial turns');
 }
 }
});

test('core and small controls exchange their previous radii across responsive bounds',()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 for(const[w,h]of[[320,320],[390,844],[844,390],[1440,900],[2560,1080]]){
  const oldCore=Math.min(w<600?clamp(w*.14,44,72):clamp(w*.09,66,108),h*(h<480?.12:.25))*.25;
  const oldSmall=Math.min(clamp(w*.035,29,43),h*(h<480?.1:.16));
  assert.equal(life.controlRadius('core',w,h),oldSmall);assert.equal(life.controlRadius('small',w,h),oldCore);
 }
});


test('arrivals grow from the core and returns gather fully behind it before releasing',()=>{
 for(const[w,h]of[[1440,900],[390,844],[320,320],[844,390]]){
  const layout=life.orbitLayout(['app','app','app','small','core'].map(k=>life.controlRadius(k,w,h)),w,h,55);
  for(let i=0;i<layout.count;i++){
   const initial=life.arrivalPose(layout,i,0),final=life.arrivalPose(layout,i,1);assert.equal(initial.reform,0);assert.equal(initial.x,layout.x);assert.equal(initial.y,layout.y);assert.ok(initial.depth<0);assert.equal(final.reform,1);assert.ok(Math.hypot(final.x-life.orbitPoint(layout,i).x,final.y-life.orbitPoint(layout,i).y)<1e-8);
   const start={x:w*.2,y:h*.6};for(const t of[.13,.15,.17]){const p=life.returnPose(layout,i,start,t);assert.equal(p.x,layout.x);assert.equal(p.y,layout.y);assert.ok(p.depth<0);assert.ok(p.reform<.19);}
   for(let n=0;n<=100;n++){const p=life.returnPose(layout,i,start,n/100);assert.ok(Number.isFinite(p.x+p.y+p.reform+p.depth));assert.ok(p.reform>=0&&p.reform<=1);}
  }
 }
});


test('true perspective makes distance visible, with bounded projected sizes and continuous depth',()=>{for(const[w,h]of[[320,320],[390,844],[1440,900]]){const layout=life.orbitLayout([37,37,37,37,12,29],w,h,55);for(let i=0;i<layout.count;i++){let min=Infinity,max=0,last=null;for(let j=0;j<=200;j++){const p=life.arrivalPose(layout,i,j/200),scale=life.perspectiveScale(h,p.depth);min=Math.min(min,scale);max=Math.max(max,scale);assert.ok(scale>.5&&scale<1.5);if(last)assert.ok(Math.abs(p.depth-last.depth)<h*.07);last=p;}assert.ok(min<.6&&max>1.08,'Each satellite travels behind and then towards the camera');assert.ok(Math.abs(life.perspectiveScale(h,life.arrivalPose(layout,i,1).depth)-1)<1e-9);}}});
