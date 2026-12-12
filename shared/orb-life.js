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
  return {fractureChance, shipFractureChance, damageAfterBounce, damageAfterShipImpact, splitChildren, field};
});
