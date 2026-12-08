(function (root, factory) {
  'use strict';
  var physics = factory();
  if (typeof module === 'object' && module.exports) module.exports = physics;
  else root.JKOrbPhysics = physics;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MAX_SPEED = 2200;
  var EPSILON = 1e-9;

  function finite(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  }

  function limitSpeed(body) {
    var component = Math.max(Math.abs(body.vx), Math.abs(body.vy));
    if (!component) return;
    var unitSpeed = Math.hypot(body.vx / component, body.vy / component);
    if (component > MAX_SPEED / unitSpeed) {
      body.vx = (body.vx / component) * MAX_SPEED / unitSpeed;
      body.vy = (body.vy / component) * MAX_SPEED / unitSpeed;
    }
  }

  function sanitize(body) {
    body.x = finite(body.x, 0);
    body.y = finite(body.y, 0);
    body.r = Math.min(1e6, Math.max(1, finite(body.r, 1)));
    body.mass = Math.min(1e6, Math.max(0.001, finite(body.mass, 1)));
    body.vx = finite(body.vx, 0);
    body.vy = finite(body.vy, 0);
    limitSpeed(body);
    return body;
  }

  function createBody(options) {
    options = options || {};
    return sanitize({
      id: options.id,
      x: options.x,
      y: options.y,
      r: options.r,
      mass: options.mass,
      vx: options.vx,
      vy: options.vy,
      held: Boolean(options.held)
    });
  }

  function inverseMass(body) {
    return body.held ? 0 : 1 / body.mass;
  }

  function wallAxis(body, position, velocity, low, high, axis, onWall, mirror) {
    if (high <= low) {
      body[position] = (low + high) / 2;
      body[velocity] = 0;
      return;
    }
    var value = body[position];
    var speed = body[velocity];
    if (value >= low && value <= high) return;
    var below = value < low;
    var outward = below ? speed < 0 : speed > 0;
    if (body.held || !outward || !mirror) {
      body[position] = Math.min(high, Math.max(low, value));
    } else {
      // Fold the overshoot back into the interval. Even very narrow intervals
      // remain bounded without losing the distance travelled during this step.
      var span = high - low;
      var distance = below ? low - value : value - high;
      var crossings = 1 + Math.floor(distance / span);
      var folded = ((value - low) % (2 * span) + 2 * span) % (2 * span);
      body[position] = low + (folded <= span ? folded : 2 * span - folded);
      if (crossings % 2) body[velocity] = -speed;
      if (onWall) {
        for (var hit = 0; hit < Math.min(crossings, 32); hit++) {
          onWall(body, { axis: axis, side: (below !== Boolean(hit % 2)) ? 'min' : 'max' });
        }
      }
      return;
    }
    if (!body.held && outward) {
      body[velocity] = -speed;
      if (onWall) onWall(body, { axis: axis, side: below ? 'min' : 'max' });
    }
  }

  function walls(body, bounds, onWall, mirror) {
    wallAxis(body, 'x', 'vx', body.r, bounds.width - body.r, 'x', onWall, mirror);
    wallAxis(body, 'y', 'vy', bounds.top + body.r, bounds.bottom - body.r, 'y', onWall, mirror);
  }

  function collide(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var radii = a.r + b.r;
    var distanceSquared = dx * dx + dy * dy;
    if (distanceSquared > radii * radii) return;
    var inverseA = inverseMass(a);
    var inverseB = inverseMass(b);
    var inverseTotal = inverseA + inverseB;
    if (!inverseTotal) return;
    var distance = Math.sqrt(distanceSquared);
    var nx;
    var ny;
    if (distance > EPSILON) {
      nx = dx / distance;
      ny = dy / distance;
    } else {
      // Separating along the incoming velocity also handles coincident centers.
      var relativeX = b.vx - a.vx;
      var relativeY = b.vy - a.vy;
      var relativeSpeed = Math.hypot(relativeX, relativeY);
      nx = relativeSpeed > EPSILON ? -relativeX / relativeSpeed : 1;
      ny = relativeSpeed > EPSILON ? -relativeY / relativeSpeed : 0;
    }
    var overlap = radii - distance;
    a.x -= nx * overlap * inverseA / inverseTotal;
    a.y -= ny * overlap * inverseA / inverseTotal;
    b.x += nx * overlap * inverseB / inverseTotal;
    b.y += ny * overlap * inverseB / inverseTotal;

    var approach = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (approach >= -EPSILON) return;
    var impulse = -2 * approach / inverseTotal;
    a.vx -= impulse * inverseA * nx;
    a.vy -= impulse * inverseA * ny;
    b.vx += impulse * inverseB * nx;
    b.vy += impulse * inverseB * ny;
    // Kinematic dragging can inject energy. Only cap extreme speeds, never
    // gradually damp the free motion or normal elastic collisions.
    limitSpeed(a);
    limitSpeed(b);
  }

  /** Mutate bodies in place. dt is seconds; held positions are caller-controlled. */
  function step(bodies, dt, options) {
    options = options || {};
    var height = Math.max(0, finite(options.height, 0));
    var bounds = {
      width: Math.max(0, finite(options.width, 0)),
      top: Math.min(height, Math.max(0, finite(options.top, 0))),
      bottom: Math.min(height, Math.max(0, finite(options.bottom, height)))
    };
    if (bounds.bottom < bounds.top) bounds.bottom = bounds.top;
    var onWall = typeof options.onWall === 'function' ? options.onWall : null;
    var minimumRadius = Infinity;
    bodies.forEach(function (body) {
      sanitize(body);
      walls(body, bounds, onWall, false);
      minimumRadius = Math.min(minimumRadius, body.r);
    });
    // Discard long background-tab backlogs. Within a live frame, travel is at
    // most 0.35 of the smallest radius per substep, preventing fast tunnelling.
    dt = Math.min(1, Math.max(0, finite(dt, 0)));
    if (!dt || !bodies.length) return bodies;
    // Base the bound on the cap: a collision with a dragged disk can accelerate
    // another disk beyond its speed at the beginning of the frame.
    var substeps = Math.min(8192, Math.max(1, Math.ceil(dt * 240), Math.ceil(dt * MAX_SPEED / (minimumRadius * 0.35))));
    var interval = dt / substeps;
    for (var substep = 0; substep < substeps; substep++) {
      bodies.forEach(function (body) {
        if (!body.held) {
          body.x += body.vx * interval;
          body.y += body.vy * interval;
        }
        walls(body, bounds, onWall, true);
      });
      // Multiple passes settle clusters and a disk wedged against a wall.
      for (var pass = 0; pass < 3; pass++) {
        for (var a = 0; a < bodies.length; a++) {
          for (var b = a + 1; b < bodies.length; b++) collide(bodies[a], bodies[b]);
        }
        bodies.forEach(function (body) { walls(body, bounds, onWall, false); });
      }
    }
    return bodies;
  }

  function kineticEnergy(bodies) {
    return bodies.reduce(function (energy, body) {
      return energy + 0.5 * body.mass * (body.vx * body.vx + body.vy * body.vy);
    }, 0);
  }

  return { createBody: createBody, step: step, kineticEnergy: kineticEnergy, MAX_SPEED: MAX_SPEED };
}));
