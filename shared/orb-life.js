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
  // Exchange the previous core and small-control sizes, including short screens.
  function controlRadius(kind,width,height){
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const oldCore=Math.min(width<600?clamp(width*.14,44,72):clamp(width*.09,66,108),height*(height<480?.12:.25))*.25;
    const oldSmall=Math.min(clamp(width*.035,29,43),height*(height<480?.1:.16));
    return kind==='core'?oldSmall:kind==='small'?oldCore:Math.min(clamp(width*.045,37,64),height*(height<480?.1:.16));
  }
  const arcCache=new WeakMap();
  function orbitLayout(radii, width, height, headerBottom = 0, footerTop = height - 58) {
    const largest = Math.max(...radii.slice(0, -1));
    const top = Math.min(Math.max(16, headerBottom + 14), height * .14);
    const bottom = Math.min(height - 54, footerTop - 10);
    const clearance = radii.at(-1) + largest + 12;
    return {
      height, x: width / 2, y: (top + bottom) / 2, count: radii.length - 1,
      rx: Math.max(0, Math.min(width / 2 - largest - 14, Math.max(clearance, height<500?width/2-largest-14:width*.34))),
      ry: Math.max(0, Math.min((bottom - top) / 2 - largest, Math.max(clearance, (bottom - top) * .32)))
    };
  }
  function orbitPoint(layout, index, phase = 0) {
    if (index === layout.count) return {x: layout.x, y: layout.y};
    let angle = -Math.PI / 2 + index / layout.count * Math.PI * 2 + phase;
    // Equal travel distances prevent neighbours bunching at the tight ends of a compact ellipse.
    if(layout.count>=8){
      let table=arcCache.get(layout);
      if(!table){table=[0];let x=0,y=-layout.ry;for(let i=1;i<=512;i++){const a=-Math.PI/2+i/512*Math.PI*2,nx=Math.cos(a)*layout.rx,ny=Math.sin(a)*layout.ry;table.push(table.at(-1)+Math.hypot(nx-x,ny-y));x=nx;y=ny;}arcCache.set(layout,table);}
      const q=((index/layout.count+phase/(Math.PI*2))%1+1)%1,target=q*table.at(-1);let lo=0,hi=512;
      while(hi-lo>1){const mid=(lo+hi)>>1;if(table[mid]<target)lo=mid;else hi=mid;}
      angle=-Math.PI/2+(lo+(target-table[lo])/(table[hi]-table[lo]))/512*Math.PI*2;
    }
    return {x: layout.x + Math.cos(angle) * layout.rx, y: layout.y + Math.sin(angle) * layout.ry};
  }
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*v*(10+v*(-15+v*6));};
  function cameraDistance(height){return height/(2*Math.tan(Math.PI/8));}
  function perspectiveScale(height,depth=0){return cameraDistance(height)/(cameraDistance(height)-depth);}
  // A different precessing orbital plane per satellite. All envelopes are C2 at the joins.
  function orbitalPose(layout,index,t,minimum=0){
    const q=Math.max(0,Math.min(1,t)),u=smooth(q**(.96+(index%3)*.065)),seed=index*1.618;
    const turns=2+(index%2),angle=-Math.PI/2+index/layout.count*Math.PI*2+(u-1)*Math.PI*2*turns+.2*Math.sin(u*Math.PI*4+seed)*Math.sin(Math.PI*u)**2;
    const release=smooth(q/.14),settle=smooth((q-.82)/.18),envelope=Math.sin(Math.PI*u)**2;
    let x=Math.cos(angle),y=Math.sin(angle),z=0;
    const ax=(.6+index*.06)*Math.sin(u*Math.PI*2+seed)*envelope;
    const ay=(.65+index*.04)*Math.cos(u*Math.PI*2.6+seed)*envelope;
    const az=.36*Math.sin(u*Math.PI*1.4+seed)*envelope;
    [y,z]=[y*Math.cos(ax)-z*Math.sin(ax),y*Math.sin(ax)+z*Math.cos(ax)];
    [x,z]=[x*Math.cos(ay)+z*Math.sin(ay),-x*Math.sin(ay)+z*Math.cos(ay)];
    [x,y]=[x*Math.cos(az)-y*Math.sin(az),x*Math.sin(az)+y*Math.cos(az)];
    const radius=release*(.70+.30*settle),height=layout.height||layout.ry*3;
    const depth=height*((z*.18+.16*Math.sin(angle+seed))*envelope*release-.95*(1-release));
    return{x:layout.x+x*layout.rx*radius,y:layout.y+y*layout.ry*radius,depth,reform:minimum+(1-minimum)*release};
  }
  function arrivalPose(layout,index,t){
    return index===layout.count?{x:layout.x,y:layout.y,reform:1,depth:2}:orbitalPose(layout,index,t);
  }
  function returnPose(layout,index,start,t){
    if(index===layout.count){const u=smooth(t/.12);return{x:start.x+(layout.x-start.x)*u,y:start.y+(layout.y-start.y)*u,reform:1,depth:(start.depth||2)+(2-(start.depth||2))*u};}
    if(t<=.17){const u=smooth(t/.12);return{x:start.x+(layout.x-start.x)*u,y:start.y+(layout.y-start.y)*u,reform:(start.reform??1)*(1-u)+.18*u,depth:(start.depth||0)*(1-u)-(layout.height||layout.ry*3)*.95*u};}
    return orbitalPose(layout,index,(t-.17)/.83,.18);
  }
  function returnPoint(layout,index,start,t){const{x,y}=returnPose(layout,index,start,t);return{x,y};}
  return {cameraDistance,perspectiveScale,controlRadius,arrivalPose,returnPose,returnPoint,fractureChance, shipFractureChance, damageAfterBounce, damageAfterShipImpact, splitChildren, field, orbitLayout, orbitPoint};
});
