/* Small deterministic rules shared by the controller and its tests. */
(function (root, factory) {
  const rules = factory();
  if (typeof module === 'object' && module.exports) module.exports = rules;
  else root.JKOrbLife = rules;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  const fractureChance = .01;
  function damageAfterBounce(damage, random = Math.random) {
    return damage >= 2 ? 2 : random() < fractureChance ? damage + 1 : damage;
  }
  function field(world, x, y, width, height, time) {
    if (world === 'galaxy') {
      const dx = width / 2 - x, dy = height / 2 - y;
      const distance = Math.hypot(dx, dy) || 1;
      // One coherent, slow orbit rather than unrelated per-sphere impulses.
      return {x: dx / distance * 3 - dy / distance * 6, y: dy / distance * 3 + dx / distance * 6};
    }
    if (world === 'liquid') return {x: Math.sin(time * .35) * 5, y: Math.cos(time * .35) * 3};
    return {x: 0, y: 0};
  }
  function stepShard(piece, dt, world, width, height, time) {
    const floor = Math.max(0, height - piece.size * .35 - 2);
    const flow = world === 'galaxy' ? Math.sign(width / 2 - piece.x) * 16 : world === 'liquid' ? Math.sin(time * .6) * 20 : 12;
    if (!piece.landed) {
      piece.vx += (flow - piece.vx) * (1 - Math.exp(-dt * .7));
      piece.vy += 540 * dt;
      piece.y += piece.vy * dt;
      piece.angle += piece.spin * dt;
      if (piece.y >= floor) {piece.y = floor; piece.vy = 0; piece.landed = true;}
    } else {
      piece.y = floor;
      piece.vx += (flow - piece.vx) * (1 - Math.exp(-dt * 3));
      piece.angle += piece.vx * dt * .008;
    }
    piece.x += piece.vx * dt;
    const margin = piece.size * .4;
    if (piece.x < margin || piece.x > width - margin) {piece.x = Math.max(margin, Math.min(width - margin, piece.x)); piece.vx *= -.5;}
    return piece;
  }
  return {fractureChance, damageAfterBounce, field, stepShard};
});
