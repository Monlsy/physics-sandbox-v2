// The world: one challenge scene at a time, its ground, its goal, its score.
// The world owns the engine and everything the player builds in it; input and
// the renderer only talk to it through the small functions below.

import { FIELD, STEP } from './config.js';
import { createEngine, pruneEngine, stepEngine } from './physics.js';
import { makeBall, makeBeam, makeBox, makeRope, makeTruss, makeWheel, nearestParticle, pinParticle } from './parts.js';

export const CHALLENGES = {
  star: {
    name: 'Reach the Star',
    hint: 'Build up to the golden star on the high ledge.',
  },
  gap: {
    name: 'Cross the Gap',
    hint: 'Bridge the chasm, then roll a wheel to the far side.',
  },
  tower: {
    name: 'Knock the Tower',
    hint: 'Topple the tower — balls, wheels or a well-placed bomb.',
  },
};

/** Ground segments per challenge. A gap is a real chasm with a pit floor. */
function groundFor(challenge) {
  const y = FIELD.groundY;
  if (challenge === 'gap') {
    return [
      { x1: 0, y1: y, x2: 520, y2: y },
      { x1: 760, y1: y, x2: FIELD.width, y2: y },
      { x1: 520, y1: y, x2: 520, y2: FIELD.height },
      { x1: 760, y1: y, x2: 760, y2: FIELD.height },
      { x1: 520, y1: FIELD.height - 2, x2: 760, y2: FIELD.height - 2 },
    ];
  }
  return [{ x1: 0, y1: y, x2: FIELD.width, y2: y }];
}

export function createWorld(random) {
  const world = {
    engine: createEngine(),
    random,
    challenge: 'star',
    solids: [],
    /** The star challenge's ledge: a platform segment plus where it sits. */
    ledge: { x1: 1000, y1: 330, x2: 1200, y2: 330 },
    star: { x: 1100, y: 284 },
    towerTop: null,
    towerBaseX: 640,
    score: 0,
    parts: 0,
    won: false,
    banner: '',
    bannerT: 0,
    debris: [],
    flashes: [],
    preview: null,
    grabbed: null,
    time: 0,
    /** Event notes the audio layer reads each frame: 'thump' | 'creak' | 'boom' | 'win'. */
    events: [],
  };
  resetWorld(world, 'star');
  return world;
}

/** Clear the scene and lay out a fresh challenge. */
export function resetWorld(world, challenge) {
  world.challenge = challenge;
  world.engine = createEngine();
  world.solids = groundFor(challenge);
  world.debris = [];
  world.flashes = [];
  world.preview = null;
  world.grabbed = null;
  world.won = false;
  world.banner = '';
  world.bannerT = 0;
  world.towerTop = null;
  world.time = 0;
  if (challenge === 'star') {
    world.solids.push({ x1: world.ledge.x1, y1: world.ledge.y1, x2: world.ledge.x2, y2: world.ledge.y2 });
  }
  if (challenge === 'tower') {
    const tower = makeTruss(world.engine, world.towerBaseX, FIELD.groundY, 72, 5, 62, true);
    world.towerTop = tower.top;
  }
}

function addDebris(world, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const a = world.random() * Math.PI * 2;
    const speed = 40 + world.random() * 160;
    world.debris.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 60,
      life: 0.6 + world.random() * 0.5,
      age: 0,
      size: 2 + world.random() * 4,
      color,
      spin: (world.random() - 0.5) * 12,
      angle: world.random() * Math.PI,
    });
  }
  if (world.debris.length > 220) world.debris.splice(0, world.debris.length - 220);
}

/** Place a part by tool id at a point (or between two points for beam/rope). */
export function placePart(world, tool, x1, y1, x2 = x1, y2 = y1) {
  const engine = world.engine;
  let made = null;
  if (tool === 'beam') {
    if (Math.hypot(x2 - x1, y2 - y1) < 18) return false;
    made = makeBeam(engine, x1, y1, x2, y2);
  } else if (tool === 'box') {
    made = makeBox(engine, x1, y1, 64);
  } else if (tool === 'ball') {
    made = makeBall(engine, x1, y1, 18);
  } else if (tool === 'wheel') {
    made = makeWheel(engine, x1, y1, 26);
  } else if (tool === 'rope') {
    if (Math.hypot(x2 - x1, y2 - y1) < 24) return false;
    made = makeRope(engine, x1, y1, x2, y2, 8);
  }
  if (!made) return false;
  world.parts += 1;
  world.score += 1;
  return true;
}

/** Nail down the joint nearest a point. */
export function pinAt(world, x, y) {
  const p = nearestParticle(world.engine, x, y, 34);
  if (!p) return false;
  pinParticle(p);
  world.events.push('pin');
  return true;
}

/** Remove every particle and stick near a point. */
export function eraseAt(world, x, y, radius = 30) {
  const engine = world.engine;
  let removed = false;
  for (const p of engine.particles) {
    if (!p.dead && Math.hypot(p.x - x, p.y - y) < radius) {
      p.dead = true;
      removed = true;
    }
  }
  if (removed) {
    addDebris(world, x, y, 6, '#8a7a5a');
    pruneEngine(engine);
  }
  return removed;
}

/**
 * Detonate a bomb: a radial shove, nearby sticks shredded, dust and a flash.
 * Returns true so the caller can play the boom.
 */
export function detonate(world, x, y) {
  const engine = world.engine;
  const RADIUS = 280;
  const KILL = 130;
  for (const p of engine.particles) {
    if (p.dead || p.pinned) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy);
    if (d < RADIUS && d > 1) {
      const force = (1 - d / RADIUS) * 26;
      p.px = p.x - (dx / d) * force;
      p.py = p.y - (dy / d) * force - 6;
    }
  }
  for (const s of engine.sticks) {
    if (s.dead) continue;
    const mx = (s.a.x + s.b.x) / 2;
    const my = (s.a.y + s.b.y) / 2;
    if (Math.hypot(mx - x, my - y) < KILL) {
      s.dead = true;
      addDebris(world, mx, my, 3, '#a4713a');
    }
  }
  pruneEngine(engine);
  addDebris(world, x, y, 42, '#e8b34a');
  addDebris(world, x, y, 20, '#5a5a5a');
  world.flashes.push({ x, y, age: 0, life: 0.45, max: 190 });
  world.events.push('boom');
  return true;
}

/** Grab the nearest joint to drag it by hand. */
export function grabAt(world, x, y) {
  const p = nearestParticle(world.engine, x, y, 40);
  if (!p || p.pinned) return null;
  world.grabbed = p;
  p.px = p.x;
  p.py = p.y;
  return p;
}

export function moveGrabbed(world, x, y) {
  const p = world.grabbed;
  if (!p) return;
  p.x = x;
  p.y = y;
  p.px = x;
  p.py = y;
}

export function releaseGrabbed(world) {
  world.grabbed = null;
}

/** Has the current challenge just been won? Sets the banner and the score. */
function checkWin(world) {
  if (world.won) return;
  const engine = world.engine;
  if (world.challenge === 'star') {
    for (const p of engine.particles) {
      if (!p.dead && Math.hypot(p.x - world.star.x, p.y - world.star.y) < 52) {
        win(world, 'Star reached! +100');
        return;
      }
    }
  } else if (world.challenge === 'gap') {
    for (const p of engine.particles) {
      if (!p.dead && p.x > 800 && p.y > 580 && p.y < FIELD.groundY) {
        win(world, 'Gap crossed! +100');
        return;
      }
    }
  } else if (world.challenge === 'tower' && world.towerTop) {
    for (const p of world.towerTop) {
      if (!p.dead && (p.y > FIELD.groundY - 140 || Math.abs(p.x - world.towerBaseX) > 150)) {
        win(world, 'Tower down! +100');
        return;
      }
    }
  }
}

function win(world, message) {
  world.won = true;
  world.score += 100;
  world.banner = message;
  world.bannerT = 3;
  world.events.push('win');
}

/** Advance the world one fixed step, then update dust, flashes and the banner. */
export function stepWorld(world, dt = STEP) {
  world.time += dt;
  const engine = world.engine;
  stepEngine(engine, world.solids, dt, (x, y, material) => {
    addDebris(world, x, y, 5, material === 'rope' ? '#d8c49a' : '#a4713a');
    world.events.push('creak');
  });
  for (const hit of engine.impacts) {
    addDebris(world, hit.x, hit.y, 2, '#b9a98a');
    if (hit.speed > 6) world.events.push('thump');
  }
  for (const d of world.debris) {
    d.age += dt;
    d.vy += 900 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.angle += d.spin * dt;
    if (d.y > FIELD.height - 2) {
      d.y = FIELD.height - 2;
      d.vy *= -0.3;
      d.vx *= 0.7;
    }
  }
  world.debris = world.debris.filter((d) => d.age < d.life);
  for (const f of world.flashes) f.age += dt;
  world.flashes = world.flashes.filter((f) => f.age < f.life);
  if (world.bannerT > 0) {
    world.bannerT -= dt;
    if (world.bannerT <= 0) world.banner = '';
  }
  checkWin(world);
}
