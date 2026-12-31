/* Small deterministic rules shared by the controller and its tests. */
(function (root, factory) {
  const rules = factory();
  if (typeof module === 'object' && module.exports) module.exports = rules;
  else root.JKOrbLife = rules;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  const fractureChance = .01;
  const shipFractureChance = .02;
  function damageAfterBounce(damage, random = Math.random) {
    return damage >= 2 ? 2 : random() < fractureChance ? damage + 1 : damage;
  }
  function damageAfterShipImpact(damage, random = Math.random) {
    return damage >= 2 ? 2 : random() < shipFractureChance ? damage + 1 : damage;
  }
  function field(world, x, y, width, height, time) {
    if (world === 'galaxy') {
      const dx = width / 2 - x, dy = height / 2 - y;
      const distance = Math.hypot(dx, dy) || 1;
      // One coherent, slow orbit rather than unrelated per-sphere impulses.
      return {x: dx / distance * 3 - dy / distance * 6, y: dy / distance * 3 + dx / distance * 6};
    }
    return {x: 0, y: 0};
  }
  function splitChildren(body) {
    const generation=(body.generation||0)+1;if(generation>2)return [];
    const angle=Math.atan2(body.vy||0,body.vx||1)+Math.PI/2;
    return [-1,1].map(sign=>({generation,functional:generation===1,r:body.r*.72,mass:body.mass/2,
      x:body.x+Math.cos(angle)*body.r*.75*sign,y:body.y+Math.sin(angle)*body.r*.75*sign,
      vx:body.vx*.65+Math.cos(angle)*sign*42,vy:body.vy*.65+Math.sin(angle)*sign*42}));
  }
  // Physical ring around Z, tilted towards the camera. Fit the projected
  // silhouette, not a 2D ellipse enlarged after positioning.
  function controlRadius(kind,width,height){
    const short=Math.min(width,height)*(width<400&&height<400?.72:width<400&&height<600?.9:1),r=width<600?Math.min(28,short*.06):Math.min(44,short*.06);
    return kind==='core'?Math.min(width<600?29:43,short*.075):kind==='small'?r*.72:r;
  }
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*v*(10+v*(-15+v*6));};
  function cameraDistance(height){return height/(2*Math.tan(Math.PI/8));}
  function perspectiveScale(height,depth=0){return cameraDistance(height)/(cameraDistance(height)-depth);}
  function projectedRadius(body,height){const t=Math.max(0,Math.min(1,body.reform??1));return body.r*perspectiveScale(height,body.depth||0)*t*t*(3-2*t);}
  function orbitLayout(radii,width,height,headerBottom=0,footerTop=height-58){
    const largest=Math.max(...radii.slice(0,-1)),top=Math.min(Math.max(60,headerBottom+14),height*.19),bottom=Math.min(height-54,footerTop-10);
    const layout={height,width,x:width/2,y:(top+bottom)/2,count:radii.length-1,phase:0,tilt:height<480?.58:.70,portrait:height>width};
    const ax=Math.max(largest+1,width/2-14),ay=Math.max(largest+1,(bottom-top)/2);let rx=Infinity,ry=Infinity;
    for(let i=0;i<360;i++){const a=i*Math.PI/180,c=Math.cos(a),s=Math.sin(a),p=1/(1-layout.tilt*(s));if(Math.abs(c)>.001)rx=Math.min(rx,(ax/p-largest)/Math.abs(c));if(Math.abs(s)>.001)ry=Math.min(ry,(ay/p-largest)/Math.abs(s));}
    // The far arc actually crosses behind the core on portrait as well as desktop.
    ry=Math.min(ry,(radii.at(-1)*(1+layout.tilt)+largest)*.78);
    layout.rx=Math.max(0,rx);layout.ry=Math.max(0,ry);return layout;
  }
  function ringPoint(layout,index,phase=0,release=1){
    if(index===layout.count)return{x:layout.x,y:layout.y,depth:2,reform:1};
    const a=-Math.PI/2+index/layout.count*Math.PI*2+phase,D=cameraDistance(layout.height);
    const depth=D*(layout.tilt*(Math.sin(a))*release-2.8*(1-release));
    const p=perspectiveScale(layout.height,depth),radial=release;
    return{x:layout.x+Math.cos(a)*layout.rx*radial*p,y:layout.y+Math.sin(a)*layout.ry*radial*p,depth,reform:release};
  }
  function orbitPoint(layout,index,phase=0){return ringPoint(layout,index,phase);}
  function arrivalPose(layout,index,t){
    if(index===layout.count)return ringPoint(layout,index);
    const q=Math.max(0,Math.min(1,t)),gesture=Math.sin(q*Math.PI)**2,individual=Math.sin(index*2.399+q*Math.PI*2)*.10*gesture;return ringPoint(layout,index,(layout.phase||0)-Math.PI*4*(1-smooth(q))+individual,smooth(q/.32));
  }
  function returnPose(layout,index,start,t){
    if(index===layout.count){const u=smooth(t/.2);return{x:start.x+(layout.x-start.x)*u,y:start.y+(layout.y-start.y)*u,reform:1,depth:(start.depth??2)+(2-(start.depth??2))*u};}
    if(t<.2){const u=smooth(t/.2);return{x:start.x+(layout.x-start.x)*u,y:start.y+(layout.y-start.y)*u,reform:(start.reform??1)*(1-u),depth:(start.depth||0)*(1-u)-cameraDistance(layout.height)*2.8*u};}
    return arrivalPose(layout,index,(t-.2)/.8);
  }
  function returnPoint(layout,index,start,t){const{x,y}=returnPose(layout,index,start,t);return{x,y};}
  return {cameraDistance,perspectiveScale,projectedRadius,controlRadius,arrivalPose,returnPose,returnPoint,fractureChance, shipFractureChance, damageAfterBounce, damageAfterShipImpact, splitChildren, field, orbitLayout, orbitPoint};
});
