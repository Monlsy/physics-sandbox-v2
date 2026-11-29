// Mouse and keyboard input for Tumbleworks. The canvas reports pointer events
// in its own 1280x720 coordinates; this module turns them into tool actions and
// hands them to the hooks the game loop wires up. It never touches the world.

import { FIELD, TOOL_DEFS } from './config.js';

/** The tool ids, in shortcut order. */
export const TOOLS = TOOL_DEFS.map((t) => t.id);

export function createInput(canvas, hooks) {
  let tool = 'beam';
  let dragging = false;
  let start = null;

  function pos(event) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - r.left) / r.width) * FIELD.width,
      y: ((event.clientY - r.top) / r.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const p = pos(event);
    dragging = true;
    start = p;
    if (hooks.audio) hooks.audio();
    if (tool === 'box' || tool === 'ball' || tool === 'wheel') hooks.place(tool, p.x, p.y);
    else if (tool === 'pin') hooks.pin(p.x, p.y);
    else if (tool === 'bomb') hooks.bomb(p.x, p.y);
    else if (tool === 'erase') hooks.erase(p.x, p.y);
    else if (tool === 'grab') hooks.grab(p.x, p.y);
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = pos(event);
    hooks.hover(p.x, p.y);
    if (!dragging) return;
    if (tool === 'beam' || tool === 'rope') hooks.preview(tool, start.x, start.y, p.x, p.y);
    else if (tool === 'erase') hooks.erase(p.x, p.y);
    else if (tool === 'grab') hooks.drag(p.x, p.y);
  });

  window.addEventListener('pointerup', (event) => {
    if (!dragging) return;
    dragging = false;
    const p = pos(event);
    if (tool === 'beam' || tool === 'rope') {
      hooks.place(tool, start.x, start.y, p.x, p.y);
      hooks.preview(null);
    } else if (tool === 'grab') {
      hooks.drop();
    }
    start = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const index = TOOL_DEFS.findIndex((t) => t.key === event.key);
    if (index >= 0) {
      hooks.setTool(TOOL_DEFS[index].id);
      return;
    }
    if (event.key === 'r' || event.key === 'R') hooks.reset();
    else if (event.key === 'm' || event.key === 'M') hooks.mute();
    else if (event.key === 'c' || event.key === 'C') hooks.clear();
    else if (event.key === 'h' || event.key === 'H') hooks.help();
  });

  return {
    get tool() {
      return tool;
    },
    setTool(next) {
      tool = next;
      hooks.preview(null);
    },
  };
}
