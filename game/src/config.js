// Tumbleworks tuning: every number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many constraint passes run per step; more passes make stiff structures. */
export const SOLVER_PASSES = 10;

/** Gravity in px/s^2, applied through the verlet step. */
export const GRAVITY = 1500;

export const TOOL_DEFS = [
  { id: 'beam', label: 'Beam', key: '1', hint: 'Drag to lay a wooden beam' },
  { id: 'box', label: 'Box', key: '2', hint: 'Click to drop a wooden crate' },
  { id: 'ball', label: 'Ball', key: '3', hint: 'Click to drop a heavy ball' },
  { id: 'wheel', label: 'Wheel', key: '4', hint: 'Click to drop a rolling wheel' },
  { id: 'rope', label: 'Rope', key: '5', hint: 'Drag to hang a rope' },
  { id: 'pin', label: 'Pin', key: '6', hint: 'Click a joint to nail it down' },
  { id: 'bomb', label: 'Bomb', key: '7', hint: 'Click to detonate' },
  { id: 'erase', label: 'Erase', key: '8', hint: 'Click or drag to remove parts' },
  { id: 'grab', label: 'Grab', key: '9', hint: 'Drag parts around by hand' },
];

export const PALETTE = {
  skyTop: '#27354d',
  skyBottom: '#101827',
  hillFar: '#1c2a3d',
  hillNear: '#223349',
  dirt: '#4a3626',
  dirtDark: '#3a2a1d',
  grass: '#5d8a4a',
  grassLight: '#7fb069',
  wood: '#a4713a',
  woodDark: '#7d5227',
  woodLight: '#c99a5b',
  metal: '#9aa7b5',
  metalDark: '#5f6d7d',
  rope: '#d8c49a',
  ball: '#e4572e',
  ballDark: '#a83a1c',
  star: '#ffd23f',
  starGlow: 'rgba(255, 210, 63, 0.35)',
  panel: 'rgba(16, 22, 34, 0.88)',
  panelEdge: '#3d4c63',
  text: '#f2f5f9',
  muted: '#9fb0c3',
  accent: '#ffb703',
  danger: '#ef476f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'tumbleworks.best';
