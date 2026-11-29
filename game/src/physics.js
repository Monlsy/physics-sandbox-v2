// Verlet physics core for Tumbleworks: particles, sticks, gravity and collisions.
// A particle keeps its current and previous position, so velocity is implicit; a
// stick keeps two particles at a fixed rest distance. Nothing here knows about
// tools, challenges or drawing — it only moves dots and rods.

import { FIELD, GRAVITY, SOLVER_PASSES } from './config.js';

/** A fresh, empty engine. */
export function createEngine() {
  return {
    particles: [],
    sticks: [],
    gravity: GRAVITY,
    passes: SOLVER_PASSES,
    airDrag: 0.998,
    /** Impacts recorded during the last step, for thuds and dust: {x, y, speed}. */
    impacts: [],
  };
}

/** Add a particle. `radius` is its collision size; `pinned` never moves. */
export function addParticle(engine, x, y, radius, pinned = false) {
  const p = {
    x, y, px: x, py: y,
    r: radius, pinned, dead: false,
    group: 0, kind: 'dot',
  };
  engine.particles.push(p);
  return p;
}

/**
 * Add a stick between two particles. `material` decides how it looks and when it
 * snaps: wood gives way under strain, rope stretches further, metal never breaks.
 */
export function addStick(engine, a, b, material = 'wood') {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rest = Math.hypot(dx, dy) || 1;
  const stick = {
    a, b, rest, material,
    strain: 0,
    breakAt: material === 'wood' ? 0.28 : material === 'rope' ? 0.45 : Infinity,
    dead: false,
  };
  engine.sticks.push(stick);
  return stick;
}

/** Push two particles apart so their circles just touch. */
function separateCircles(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const min = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min || d2 === 0) return;
  const d = Math.sqrt(d2);
  const push = (min - d) / d;
  const wA = a.pinned ? 0 : 1;
  const wB = b.pinned ? 0 : 1;
  const sum = wA + wB;
  if (sum === 0) return;
  const ox = dx * push * 0.5;
  const oy = dy * push * 0.5;
  a.x -= ox * (2 * wA / sum);
  a.y -= oy * (2 * wA / sum);
  b.x += ox * (2 * wB / sum);
  b.y += oy * (2 * wB / sum);
}

/** Push a particle out of a solid line segment, recording the hit if it was hard. */
function collideSegment(p, seg, engine) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((p.x - seg.x1) * dx + (p.y - seg.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = seg.x1 + dx * t;
  const cy = seg.y1 + dy * t;
  const ox = p.x - cx;
  const oy = p.y - cy;
  const d2 = ox * ox + oy * oy;
  if (d2 >= p.r * p.r || d2 === 0) return;
  const d = Math.sqrt(d2);
  const push = (p.r - d) / d;
  const impact = Math.hypot(p.x - p.px, p.y - p.py);
  p.x += ox * push;
  p.y += oy * push;
  if (impact > 3.5 && engine.impacts.length < 24) {
    engine.impacts.push({ x: p.x, y: p.y, speed: impact });
  }
}

/**
 * Advance the world by `dt` seconds against the solid segments (`solids`).
 * `onBreak` is called with a broken stick's midpoint so the world can add debris.
 */
export function stepEngine(engine, solids, dt, onBreak) {
  engine.impacts.length = 0;
  const g = engine.gravity * dt * dt;

  // Verlet integration: new position = current + damped velocity + gravity.
  for (const p of engine.particles) {
    if (p.dead || p.pinned) continue;
    const vx = (p.x - p.px) * engine.airDrag;
    const vy = (p.y - p.py) * engine.airDrag;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + g;
  }

  // Relax the sticks several times so structures hold their shape.
  for (let pass = 0; pass < engine.passes; pass += 1) {
    for (const s of engine.sticks) {
      if (s.dead) continue;
      const dx = s.b.x - s.a.x;
      const dy = s.b.y - s.a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = (d - s.rest) / d;
      const wA = s.a.pinned ? 0 : 1;
      const wB = s.b.pinned ? 0 : 1;
      const sum = wA + wB;
      if (sum === 0) continue;
      const ox = dx * diff;
      const oy = dy * diff;
      s.a.x += ox * (wA / sum);
      s.a.y += oy * (wA / sum);
      s.b.x -= ox * (wB / sum);
      s.b.y -= oy * (wB / sum);
    }
  }

  // Round things (balls, wheel rims) bump into each other, but never inside
  // their own part: parts share a group id, and same-group pairs are skipped.
  const rounds = engine.particles.filter((p) => !p.dead && p.r >= 6);
  for (let i = 0; i < rounds.length; i += 1) {
    for (let j = i + 1; j < rounds.length; j += 1) {
      const a = rounds[i];
      const b = rounds[j];
      if (a.group !== 0 && a.group === b.group) continue;
      separateCircles(a, b);
    }
  }

  // Solid ground, platforms and walls, then the arena bounds.
  for (const p of engine.particles) {
    if (p.dead || p.pinned) continue;
    for (const seg of solids) collideSegment(p, seg, engine);
    if (p.x < p.r) p.x = p.r;
    if (p.x > FIELD.width - p.r) p.x = FIELD.width - p.r;
    if (p.y < p.r) p.y = p.r;
    if (p.y > FIELD.height - p.r) {
      p.y = FIELD.height - p.r;
      const impact = Math.hypot(p.x - p.px, p.y - p.py);
      if (impact > 4 && engine.impacts.length < 24) {
        engine.impacts.push({ x: p.x, y: p.y, speed: impact });
      }
    }
  }

  // Sticks stretched past their limit snap, loudest first is not needed —
  // cap the breaks per step so one blast does not shred everything at once.
  let breaks = 0;
  for (const s of engine.sticks) {
    if (s.dead || !Number.isFinite(s.breakAt)) continue;
    const dx = s.b.x - s.a.x;
    const dy = s.b.y - s.a.y;
    const len = Math.hypot(dx, dy);
    s.strain = (len - s.rest) / s.rest;
    if (Math.abs(s.strain) > s.breakAt && breaks < 8) {
      s.dead = true;
      breaks += 1;
      if (onBreak) onBreak((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, s.material);
    }
  }
}

/** Drop every particle and stick marked dead. */
export function pruneEngine(engine) {
  engine.particles = engine.particles.filter((p) => !p.dead);
  engine.sticks = engine.sticks.filter((s) => !s.dead && !s.a.dead && !s.b.dead);
}
