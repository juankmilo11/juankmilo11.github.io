(function (root, factory) {
  'use strict';
  var physics = factory();
  if (typeof module === 'object' && module.exports) module.exports = physics;
  else root.JKOrbPhysics = physics;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MAX_SPEED = 850;
  var EPSILON = 1e-9;
  var SKIN = 1e-5;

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

  function configuration(options) {
    options = options || {};
    var height = Math.min(1e7, Math.max(0, finite(options.height, 0)));
    var bounds = {
      width: Math.min(1e7, Math.max(0, finite(options.width, 0))),
      top: Math.min(height, Math.max(0, finite(options.top, 0))),
      bottom: Math.min(height, Math.max(0, finite(options.bottom, height)))
    };
    if (bounds.bottom < bounds.top) bounds.bottom = bounds.top;
    var obstacles = [];
    (Array.isArray(options.obstacles) ? options.obstacles : []).forEach(function (source) {
      if (!source) return;
      var width = Math.min(1e7, Math.max(0, finite(source.width, 0)));
      var height = Math.min(1e7, Math.max(0, finite(source.height, 0)));
      if (!width || !height) return;
      var radius = Math.min(width / 2, height / 2, Math.max(0, finite(source.radius, 0)));
      var x = finite(source.x, 0), y = finite(source.y, 0);
      obstacles.push({ source: source, x: x, y: y, width: width, height: height, radius: radius, vx: finite(source.vx, 0), vy: finite(source.vy, 0),
        left: x + radius, right: x + width - radius, top: y + radius, bottom: y + height - radius });
    });
    return { bounds: bounds, obstacles: obstacles,
      onWall: typeof options.onWall === 'function' ? options.onWall : null,
      onObstacle: typeof options.onObstacle === 'function' ? options.onObstacle : null,
      onCollision: typeof options.onCollision === 'function' ? options.onCollision : null };
  }

  function clamp(value, low, high) {
    return high < low ? (low + high) / 2 : Math.max(low, Math.min(high, value));
  }

  // A rounded rectangle is its inset rectangle swept by a corner-radius disk.
  // Expanding that disk by body.r gives exact circle/face and circle/corner
  // contacts, rather than reflecting every impact off the enclosing AABB.
  function obstacleContact(body, obstacle) {
    var closestX = clamp(body.x, obstacle.left, obstacle.right);
    var closestY = clamp(body.y, obstacle.top, obstacle.bottom);
    var dx = body.x - closestX, dy = body.y - closestY;
    var distance = Math.hypot(dx, dy);
    var radius = body.r + obstacle.radius;
    if (distance > EPSILON) {
      var depth = radius - distance;
      return depth > EPSILON ? { x: dx / distance, y: dy / distance, depth: depth } : null;
    }
    var edges = [
      { x: -1, y: 0, depth: body.x - obstacle.x + body.r },
      { x: 1, y: 0, depth: obstacle.x + obstacle.width + body.r - body.x },
      { x: 0, y: -1, depth: body.y - obstacle.y + body.r },
      { x: 0, y: 1, depth: obstacle.y + obstacle.height + body.r - body.y }
    ];
    edges.sort(function (a, b) { return a.depth - b.depth; });
    return edges[0];
  }

  function insideBounds(body, x, y, bounds) {
    return x >= body.r - EPSILON && x <= bounds.width - body.r + EPSILON &&
      y >= bounds.top + body.r - EPSILON && y <= bounds.bottom - body.r + EPSILON;
  }

  function outsideObstacles(body, x, y, obstacles) {
    var probe = { x: x, y: y, r: body.r };
    return !obstacles.some(function (obstacle) { return obstacleContact(probe, obstacle); });
  }

  function safeProjection(body, contact, config) {
    var bounds = config.bounds, obstacles = config.obstacles;
    var x = body.x + contact.x * (contact.depth + SKIN);
    var y = body.y + contact.y * (contact.depth + SKIN);
    if (insideBounds(body, x, y, bounds) && outsideObstacles(body, x, y, obstacles)) return { x: x, y: y };

    // Resizing or a large Yin Yang in a narrow margin may make the nearest
    // normal projection impossible. Find the closest feasible edge/corner or
    // intersection of an expanded rounded corner with a viewport boundary.
    var candidates = [];
    var lowX = body.r, highX = bounds.width - body.r;
    var lowY = bounds.top + body.r, highY = bounds.bottom - body.r;
    function add(nextX, nextY) {
      if (Number.isFinite(nextX) && Number.isFinite(nextY)) candidates.push({
        x: clamp(nextX, lowX, highX), y: clamp(nextY, lowY, highY)
      });
    }
    add(body.x, body.y);
    add(x, y);
    [lowX, highX].forEach(function (edgeX) { [lowY, highY].forEach(function (edgeY) { add(edgeX, edgeY); }); });
    obstacles.forEach(function (obstacle) {
      add(obstacle.x - body.r - SKIN, body.y);
      add(obstacle.x + obstacle.width + body.r + SKIN, body.y);
      add(body.x, obstacle.y - body.r - SKIN);
      add(body.x, obstacle.y + obstacle.height + body.r + SKIN);
      var radius = body.r + obstacle.radius;
      [obstacle.left, obstacle.right].forEach(function (cornerX) {
        [obstacle.top, obstacle.bottom].forEach(function (cornerY) {
          [lowX, highX].forEach(function (edgeX) {
            var square = radius * radius - (edgeX - cornerX) * (edgeX - cornerX);
            if (square >= 0) {
              var offset = Math.sqrt(square) + SKIN;
              add(edgeX, cornerY - offset); add(edgeX, cornerY + offset);
            }
          });
          [lowY, highY].forEach(function (edgeY) {
            var square = radius * radius - (edgeY - cornerY) * (edgeY - cornerY);
            if (square >= 0) {
              var offset = Math.sqrt(square) + SKIN;
              add(cornerX - offset, edgeY); add(cornerX + offset, edgeY);
            }
          });
        });
      });
    });
    var best = null, bestDistance = Infinity, fallback = candidates[0], leastOverlap = Infinity;
    candidates.forEach(function (candidate) {
      var distance = (candidate.x - body.x) ** 2 + (candidate.y - body.y) ** 2;
      if (insideBounds(body, candidate.x, candidate.y, bounds) && outsideObstacles(body, candidate.x, candidate.y, obstacles)) {
        if (distance < bestDistance) { best = candidate; bestDistance = distance; }
      } else {
        var overlap = obstacles.reduce(function (sum, obstacle) {
          var collision = obstacleContact({ x: candidate.x, y: candidate.y, r: body.r }, obstacle);
          return sum + (collision ? collision.depth * collision.depth : 0);
        }, 0);
        if (overlap < leastOverlap) { leastOverlap = overlap; fallback = candidate; }
      }
    });
    // A control can cover the viewport, or the disk can be too large to fit.
    // With no feasible candidate, retain a finite least-overlapping position.
    return best || fallback;
  }

  function staticObstacles(body, config, reflect) {
    for (var index = 0; index < config.obstacles.length; index++) {
      var obstacle = config.obstacles[index];
      var contact = obstacleContact(body, obstacle);
      if (!contact) continue;
      var next = safeProjection(body, contact, config);
      var dx = next.x - body.x, dy = next.y - body.y;
      var distance = Math.hypot(dx, dy);
      var normal = distance > EPSILON ? { x: dx / distance, y: dy / distance } : { x: contact.x, y: contact.y };
      body.x = next.x; body.y = next.y;
      var approach = (body.vx - obstacle.vx) * normal.x + (body.vy - obstacle.vy) * normal.y;
      if (reflect && !body.held && approach < -EPSILON) {
        body.vx -= 2 * approach * normal.x;
        body.vy -= 2 * approach * normal.y;
        limitSpeed(body);
        if (config.onObstacle) config.onObstacle(body, obstacle.source, normal);
      }
    }
  }

  /** Project one held/home/resize position without changing its input velocity. */
  function projectBody(body, options) {
    var config = configuration(options);
    sanitize(body);
    var held = body.held;
    body.held = true;
    walls(body, config.bounds, null, false);
    staticObstacles(body, config, false);
    body.held = held;
    return body;
  }

  function collide(a, b, onCollision) {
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
    if (onCollision) onCollision(a, b, {x: nx, y: ny, speed: -approach});
  }

  /** Mutate bodies in place. dt is seconds; held positions are caller-controlled. */
  function step(bodies, dt, options) {
    var config = configuration(options);
    var bounds = config.bounds, onWall = config.onWall;
    var minimumRadius = Infinity;
    bodies.forEach(function (body) {
      sanitize(body);
      walls(body, bounds, onWall, false);
      staticObstacles(body, config, true);
      minimumRadius = Math.min(minimumRadius, body.r);
    });
    // Discard long background-tab backlogs. Within a live frame, travel is at
    // most 0.35 of the smallest radius per substep, preventing fast tunnelling.
    dt = Math.min(1, Math.max(0, finite(dt, 0)));
    if (!dt || !bodies.length) return bodies;
    // Base the bound on the cap: a collision with a dragged disk can accelerate
    // another disk beyond its speed at the beginning of the frame.
    var substeps = Math.min(8192, Math.max(1, Math.ceil(dt * 120), Math.ceil(dt * MAX_SPEED / (minimumRadius * 0.35))));
    var interval = dt / substeps;
    for (var substep = 0; substep < substeps; substep++) {
      bodies.forEach(function (body) {
        if (!body.held) {
          body.x += body.vx * interval;
          body.y += body.vy * interval;
        }
        walls(body, bounds, onWall, true);
        staticObstacles(body, config, true);
      });
      // Multiple passes settle clusters and a disk wedged against a wall.
      for (var pass = 0; pass < 3; pass++) {
        for (var a = 0; a < bodies.length; a++) {
          for (var b = a + 1; b < bodies.length; b++) collide(bodies[a], bodies[b], config.onCollision);
        }
        bodies.forEach(function (body) {
          walls(body, bounds, onWall, false);
          staticObstacles(body, config, true);
        });
      }
    }
    return bodies;
  }

  function kineticEnergy(bodies) {
    return bodies.reduce(function (energy, body) {
      return energy + 0.5 * body.mass * (body.vx * body.vx + body.vy * body.vy);
    }, 0);
  }

  return { createBody: createBody, step: step, projectBody: projectBody, kineticEnergy: kineticEnergy, MAX_SPEED: MAX_SPEED };
}));
