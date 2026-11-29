// Screenshot staging for Tumbleworks: ?shot=title|tower|collapse|vehicle&seed=N
// plays the real rules forward from a fresh world for a fixed number of steps,
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.
//
// Two staging facts matter most. A truss tower only stands when its base row is
// pinned, and a wheel only rests on a deck made of fat, closely spaced joints —
// a lattice lets the rim slip between the joints and launch the wheel.

import { FIELD, STEP } from './config.js';
import { addParticle, addStick } from './physics.js';
import { makeBall, makeBeam, makeBox, makeRope, makeTruss, makeWheel } from './parts.js';
import { detonate, resetWorld, stepWorld } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * A solid plank deck across the gap: a little truss — two rows of joints,
 * fat on top (radius 8, so wheels roll on it) and triangulated — chained
 * together and nailed at both ends. A single chain sags like a hammock
 * under a cart; the truss stays flat.
 */
function buildPlankDeck(world, x1, x2, y) {
  const engine = world.engine;
  const group = 4242;
  const top = [];
  const bottom = [];
  for (let x = x1; x <= x2; x += 15) {
    const t = addParticle(engine, x, y, 8, false);
    t.group = group;
    t.kind = 'wood';
    const b = addParticle(engine, x, y + 24, 4, false);
    b.group = group;
    b.kind = 'wood';
    top.push(t);
    bottom.push(b);
  }
  for (let i = 0; i < top.length; i += 1) {
    addStick(engine, top[i], bottom[i], 'metal');
    if (i > 0) {
      addStick(engine, top[i - 1], top[i], 'metal');
      addStick(engine, bottom[i - 1], bottom[i], 'metal');
      // Alternate the diagonal so the deck braces both ways.
      if (i % 2 === 0) addStick(engine, top[i - 1], bottom[i], 'metal');
      else addStick(engine, bottom[i - 1], top[i], 'metal');
    }
  }
  // Nail the deck down at both ends and at intervals along its length: a
  // near-taut span sags a long way on a hair of stretch, and the bolts that
  // hold it read as part of the build.
  for (const i of [0, 4, 7, 11, top.length - 1]) {
    top[i].pinned = true;
    bottom[i].pinned = true;
  }
}

/** A little cart: two wheels and a wooden chassis between their hubs. */
function buildCart(world, cx, deckY) {
  const engine = world.engine;
  const hubY = deckY - 41;
  const left = makeWheel(engine, cx - 45, hubY, 26);
  const right = makeWheel(engine, cx + 45, hubY, 26);
  addStick(engine, left.particles[0], right.particles[0], 'wood');
}

/** A busy building yard: a pinned tower, a beam triangle, crates, balls and a wheel. */
function stageTitle(world) {
  resetWorld(world, 'star');
  const engine = world.engine;
  makeTruss(engine, 210, FIELD.groundY, 72, 4, 62, true);
  makeBeam(engine, 320, FIELD.groundY, 400, 540);
  makeBeam(engine, 400, 540, 490, FIELD.groundY);
  makeBeam(engine, 320, FIELD.groundY, 490, FIELD.groundY);
  makeBox(engine, 560, FIELD.groundY - 32, 64);
  makeBox(engine, 636, FIELD.groundY - 32, 64);
  makeBox(engine, 598, FIELD.groundY - 96, 64);
  makeBall(engine, 790, 580, 18);
  makeBall(engine, 850, 610, 18);
  makeBall(engine, 920, 590, 18);
  makeWheel(engine, 1020, FIELD.groundY - 34, 26);
  const rope = makeRope(engine, 700, 110, 700, 320, 8);
  rope.particles[0].pinned = true;
  makeBeam(engine, 1080, 480, 1200, 420);
  for (let i = 0; i < 180; i += 1) stepWorld(world, STEP);
  return { screen: SCREEN_TITLE, best: world.score };
}

/** The tall tower, pinned at its base, standing still. */
function stageTower(world) {
  resetWorld(world, 'tower');
  for (let i = 0; i < 120; i += 1) stepWorld(world, STEP);
  return { screen: SCREEN_PLAY, best: world.score };
}

/** The same tower, bombed at its base half a second in, caught mid-topple. */
function stageCollapse(world) {
  resetWorld(world, 'tower');
  for (let i = 0; i < 30; i += 1) stepWorld(world, STEP);
  detonate(world, 640, 640);
  for (let i = 0; i < 32; i += 1) stepWorld(world, STEP);
  return { screen: SCREEN_PLAY, best: world.score };
}

/** A plank bridge over the chasm with the cart sitting on it. */
function stageVehicle(world) {
  resetWorld(world, 'gap');
  buildPlankDeck(world, 500, 790, 656);
  buildCart(world, 645, 656);
  for (let i = 0; i < 150; i += 1) stepWorld(world, STEP);
  return { screen: SCREEN_PLAY, best: world.score };
}

/**
 * Set `world` to the named scene (title, tower, collapse or vehicle; any other
 * name is title) and return the screen to draw over it and the best score.
 */
export function stageShot(name, world) {
  if (name === 'tower') return stageTower(world);
  if (name === 'collapse') return stageCollapse(world);
  if (name === 'vehicle') return stageVehicle(world);
  return stageTitle(world);
}
