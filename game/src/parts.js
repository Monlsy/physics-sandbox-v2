// Part factories for Tumbleworks: every thing the player can build, made from
// particles and sticks. Each part gets its own group id so its own particles
// never collide with each other, and a kind so the renderer knows how to draw it.

import { addParticle, addStick } from './physics.js';

let nextGroup = 1;

function newGroup() {
  nextGroup += 1;
  return nextGroup;
}

function tag(p, group, kind) {
  p.group = group;
  p.kind = kind;
  return p;
}

/** A wooden beam: two joints and one stick. */
export function makeBeam(engine, x1, y1, x2, y2) {
  const g = newGroup();
  const a = tag(addParticle(engine, x1, y1, 4), g, 'wood');
  const b = tag(addParticle(engine, x2, y2, 4), g, 'wood');
  const stick = addStick(engine, a, b, 'wood');
  return { particles: [a, b], sticks: [stick] };
}

/** A wooden crate: four corners, four edges and both diagonals so it keeps its shape. */
export function makeBox(engine, cx, cy, size = 64) {
  const g = newGroup();
  const h = size / 2;
  const tl = tag(addParticle(engine, cx - h, cy - h, 5), g, 'wood');
  const tr = tag(addParticle(engine, cx + h, cy - h, 5), g, 'wood');
  const br = tag(addParticle(engine, cx + h, cy + h, 5), g, 'wood');
  const bl = tag(addParticle(engine, cx - h, cy + h, 5), g, 'wood');
  const sticks = [
    addStick(engine, tl, tr, 'wood'),
    addStick(engine, tr, br, 'wood'),
    addStick(engine, br, bl, 'wood'),
    addStick(engine, bl, tl, 'wood'),
    addStick(engine, tl, br, 'wood'),
    addStick(engine, tr, bl, 'wood'),
  ];
  return { particles: [tl, tr, br, bl], sticks };
}

/** A heavy ball: one big round particle that rolls and smashes. */
export function makeBall(engine, x, y, radius = 18) {
  const g = newGroup();
  const p = tag(addParticle(engine, x, y, radius), g, 'ball');
  return { particles: [p], sticks: [] };
}

/**
 * A wheel: a hub, eight rim joints and spokes, with a metal rim ring. The rim
 * joints are the round things that touch the ground, so it really rolls.
 */
export function makeWheel(engine, x, y, radius = 26) {
  const g = newGroup();
  const hub = tag(addParticle(engine, x, y, 5), g, 'wheel');
  const rim = [];
  const sticks = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const p = tag(addParticle(engine, x + Math.cos(a) * radius, y + Math.sin(a) * radius, 7), g, 'wheel');
    rim.push(p);
    sticks.push(addStick(engine, hub, p, 'metal'));
  }
  for (let i = 0; i < 8; i += 1) {
    sticks.push(addStick(engine, rim[i], rim[(i + 1) % 8], 'metal'));
  }
  return { particles: [hub, ...rim], sticks };
}

/** A rope: a chain of small joints from one point to another. */
export function makeRope(engine, x1, y1, x2, y2, segments = 8) {
  const g = newGroup();
  const particles = [];
  const sticks = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const p = tag(addParticle(engine, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3), g, 'rope');
    particles.push(p);
    if (i > 0) sticks.push(addStick(engine, particles[i - 1], p, 'rope'));
  }
  return { particles, sticks };
}

/**
 * A triangulated tower: a stack of square cells, each braced with a diagonal.
 * `pinBase` nails the bottom row down, which is what keeps a tall tower standing.
 * Returns the parts plus the top joints, so the challenge can watch them fall.
 */
export function makeTruss(engine, x, baseY, width = 72, levels = 5, levelH = 62, pinBase = true) {
  const g = newGroup();
  const particles = [];
  const sticks = [];
  let prev = null;
  for (let level = 0; level <= levels; level += 1) {
    const y = baseY - level * levelH;
    const left = tag(addParticle(engine, x - width / 2, y, 4, pinBase && level === 0), g, 'wood');
    const right = tag(addParticle(engine, x + width / 2, y, 4, pinBase && level === 0), g, 'wood');
    particles.push(left, right);
    sticks.push(addStick(engine, left, right, 'wood'));
    if (prev) {
      sticks.push(addStick(engine, prev[0], left, 'wood'));
      sticks.push(addStick(engine, prev[1], right, 'wood'));
      // Alternate the diagonal so the tower braces both ways.
      if (level % 2 === 0) sticks.push(addStick(engine, prev[0], right, 'wood'));
      else sticks.push(addStick(engine, prev[1], left, 'wood'));
    }
    prev = [left, right];
  }
  return { particles, sticks, top: prev };
}

/** Nail one particle in place: it never moves again until erased. */
export function pinParticle(p) {
  p.pinned = true;
  p.kind = 'pin';
  return p;
}

/** The nearest live particle within `maxDist` of a point, or null. */
export function nearestParticle(engine, x, y, maxDist = 34) {
  let best = null;
  let bestD = maxDist;
  for (const p of engine.particles) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
