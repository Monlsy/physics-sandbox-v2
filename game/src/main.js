// Boot and the one loop for Tumbleworks: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the renderer paints what is there.
//
// ?seed=N fixes the random pattern. ?shot=title|tower|collapse|vehicle (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP, TOOL_DEFS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, detonate, eraseAt, grabAt, moveGrabbed, placePart, pinAt, releaseGrabbed, resetWorld, stepWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const scoreEl = document.getElementById('score');
const challengeEl = document.getElementById('challenge-name');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  window.__world = world;
  // The toolbar is static HTML: point it at the staged challenge so the shot
  // shows the right challenge active, and the score the scene earned.
  const def = { star: 'Reach the Star', gap: 'Cross the Gap', tower: 'Knock the Tower' }[world.challenge];
  challengeEl.textContent = def;
  for (const btn of document.querySelectorAll('[data-challenge]')) {
    btn.classList.toggle('active', btn.dataset.challenge === world.challenge);
  }
  scoreEl.textContent = `Score ${world.score} · Best ${Math.max(readBest(), world.score)}`;
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let shownScore = -1;
  let shownChallenge = '';
  let helpOpen = false;
  const helpPanel = document.getElementById('help');

  function syncHud() {
    if (world.score !== shownScore) {
      shownScore = world.score;
      scoreEl.textContent = `Score ${world.score} · Best ${Math.max(best, world.score)}`;
    }
    if (world.challenge !== shownChallenge) {
      shownChallenge = world.challenge;
      const def = { star: 'Reach the Star', gap: 'Cross the Gap', tower: 'Knock the Tower' }[world.challenge];
      challengeEl.textContent = def;
      for (const btn of document.querySelectorAll('[data-challenge]')) {
        btn.classList.toggle('active', btn.dataset.challenge === world.challenge);
      }
    }
  }

  function setTool(id) {
    input.setTool(id);
    for (const btn of document.querySelectorAll('[data-tool]')) {
      btn.classList.toggle('active', btn.dataset.tool === id);
    }
    const def = TOOL_DEFS.find((t) => t.id === id);
    status.textContent = def ? `${def.label}. ${def.hint}.` : '';
  }

  function toggleHelp() {
    helpOpen = !helpOpen;
    helpPanel.hidden = !helpOpen;
  }

  function toggleMute() {
    const muted = audio.toggleMute();
    document.getElementById('muteBtn').textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  function clearAll() {
    resetWorld(world, world.challenge);
    status.textContent = 'Cleared. Build something new.';
  }

  function switchChallenge(id) {
    resetWorld(world, id);
    syncHud();
    status.textContent = `Challenge: ${id}.`;
  }

  const input = createInput(canvas, {
    audio: () => audio.ensure(),
    place: (tool, x1, y1, x2, y2) => {
      if (placePart(world, tool, x1, y1, x2, y2)) audio.tick();
    },
    preview: (tool, x1, y1, x2, y2) => {
      world.preview = tool ? { x1, y1, x2, y2 } : null;
    },
    hover: () => {},
    pin: (x, y) => {
      if (pinAt(world, x, y)) audio.tick();
    },
    bomb: (x, y) => detonate(world, x, y),
    erase: (x, y) => eraseAt(world, x, y, 30),
    grab: (x, y) => grabAt(world, x, y),
    drag: (x, y) => moveGrabbed(world, x, y),
    drop: () => releaseGrabbed(world),
    setTool,
    reset: clearAll,
    mute: toggleMute,
    clear: clearAll,
    help: toggleHelp,
  });

  for (const btn of document.querySelectorAll('[data-tool]')) {
    btn.addEventListener('click', () => {
      audio.ensure();
      setTool(btn.dataset.tool);
    });
  }
  for (const btn of document.querySelectorAll('[data-challenge]')) {
    btn.addEventListener('click', () => {
      audio.ensure();
      switchChallenge(btn.dataset.challenge);
    });
  }
  document.getElementById('clearBtn').addEventListener('click', () => {
    audio.ensure();
    clearAll();
  });
  document.getElementById('muteBtn').addEventListener('click', toggleMute);
  document.getElementById('helpBtn').addEventListener('click', toggleHelp);

  let accumulator = 0;
  let last = performance.now();

  function drainEvents() {
    for (const event of world.events) {
      if (event === 'boom') audio.boom();
      else if (event === 'win') audio.chime();
      else if (event === 'creak') audio.creak();
      else if (event === 'thump') audio.thump(0.7);
      else if (event === 'pin') audio.tick();
    }
    world.events.length = 0;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      stepWorld(world, STEP);
      accumulator -= STEP;
    }
    drainEvents();
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
    syncHud();
    renderer.draw(world, SCREEN_PLAY);
  }

  setTool('beam');
  syncHud();
  status.textContent = 'Tumbleworks. Pick a tool and build — reach the star, cross the gap, or knock the tower down.';
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
