// The renderer: everything Tumbleworks shows, painted on one canvas.
// Wood gets grain, wheels get spokes and a tyre, ropes hang thin, the star
// glows, and dust and flashes sell the weight of every impact.

import { FIELD, PALETTE } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

const STAR_POINTS = 5;

/** Fixed background stars, placed once so they never twinkle out of place. */
const SKY_STARS = (() => {
  const rnd = createRandom(7);
  const stars = [];
  for (let i = 0; i < 70; i += 1) {
    stars.push({ x: rnd() * FIELD.width, y: rnd() * 300, r: 0.5 + rnd() * 1.4, a: 0.25 + rnd() * 0.55 });
  }
  return stars;
})();

function drawStarPath(ctx, x, y, rOuter, rInner) {
  ctx.beginPath();
  for (let i = 0; i < STAR_POINTS * 2; i += 1) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i / (STAR_POINTS * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function woodStick(ctx, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  // A grain line down the middle, offset to one side.
  ctx.strokeStyle = PALETTE.woodLight;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * 1.5, a.y + ny * 1.5);
  ctx.lineTo(b.x + nx * 1.5, b.y + ny * 1.5);
  ctx.stroke();
}

function ropeStick(ctx, a, b) {
  ctx.strokeStyle = PALETTE.rope;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function metalStick(ctx, a, b) {
  ctx.strokeStyle = PALETTE.metalDark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.metal;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of SKY_STARS) {
      ctx.globalAlpha = s.a;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // A low moon, upper right.
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(1120, 84, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(210, 200, 170, 0.5)';
    ctx.beginPath();
    ctx.arc(1108, 76, 7, 0, Math.PI * 2);
    ctx.arc(1130, 96, 5, 0, Math.PI * 2);
    ctx.fill();
    // Two ridges of far hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, 540 + Math.sin(x * 0.008) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 610);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, 596 + Math.sin(x * 0.011 + 2) * 20);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(world) {
    const y = FIELD.groundY;
    ctx.fillStyle = PALETTE.dirt;
    if (world.challenge === 'gap') {
      ctx.fillRect(0, y, 520, FIELD.height - y);
      ctx.fillRect(760, y, 520, FIELD.height - y);
      // The pit's dark walls and floor.
      ctx.fillStyle = PALETTE.dirtDark;
      ctx.fillRect(520, y, 240, FIELD.height - y);
    } else {
      ctx.fillRect(0, y, FIELD.width, FIELD.height - y);
    }
    // Grass caps on every flat top.
    ctx.fillStyle = PALETTE.grass;
    if (world.challenge === 'gap') {
      ctx.fillRect(0, y, 520, 10);
      ctx.fillRect(760, y, 520, 10);
    } else {
      ctx.fillRect(0, y, FIELD.width, 10);
    }
    ctx.fillStyle = PALETTE.grassLight;
    ctx.fillRect(0, y, FIELD.width, 3);
    if (world.challenge === 'gap') {
      ctx.fillStyle = PALETTE.grassLight;
      ctx.fillRect(0, y, 520, 3);
      ctx.fillRect(760, y, 520, 3);
    }
    // Dirt speckles.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let x = 24; x < FIELD.width; x += 57) {
      const yy = y + 22 + ((x * 37) % 26);
      ctx.fillRect(x, yy, 5, 3);
    }
  }

  function drawLedge(world) {
    if (world.challenge !== 'star') return;
    const ledge = world.ledge;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(ledge.x1 - 6, ledge.y1, ledge.x2 - ledge.x1 + 12, 14);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(ledge.x1 - 6, ledge.y1, ledge.x2 - ledge.x1 + 12, 8);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(ledge.x1 - 6, ledge.y1, ledge.x2 - ledge.x1 + 12, 2);
    // Brackets holding the ledge up.
    ctx.strokeStyle = PALETTE.metalDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ledge.x1 + 20, ledge.y1 + 14);
    ctx.lineTo(ledge.x1 + 46, ledge.y1 + 52);
    ctx.moveTo(ledge.x2 - 20, ledge.y1 + 14);
    ctx.lineTo(ledge.x2 - 46, ledge.y1 + 52);
    ctx.stroke();
  }

  function drawStar(world, time) {
    const s = world.star;
    const pulse = 1 + Math.sin(time * 2.2) * 0.08;
    const glow = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, 64 * pulse);
    glow.addColorStop(0, PALETTE.starGlow);
    glow.addColorStop(1, 'rgba(255, 210, 63, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 64 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.star;
    drawStarPath(ctx, s.x, s.y, 26 * pulse, 11 * pulse);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawParts(world) {
    const engine = world.engine;
    for (const s of engine.sticks) {
      if (s.dead) continue;
      if (s.material === 'rope') ropeStick(ctx, s.a, s.b);
      else if (s.material === 'metal') metalStick(ctx, s.a, s.b);
      else woodStick(ctx, s.a, s.b);
    }
    for (const p of engine.particles) {
      if (p.dead) continue;
      if (p.kind === 'ball') {
        const grad = ctx.createRadialGradient(p.x - 6, p.y - 7, 2, p.x, p.y, p.r);
        grad.addColorStop(0, '#ff8a5c');
        grad.addColorStop(0.55, PALETTE.ball);
        grad.addColorStop(1, PALETTE.ballDark);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.kind === 'wheel') {
        // Rim joints get a tyre ring; the hub gets a metal cap.
        if (p.r >= 7) {
          ctx.fillStyle = '#2b2f36';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#454e59';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r - 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.kind === 'pin') {
        ctx.fillStyle = '#e8e8e8';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c0392b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Wooden joints: a dark bolt head.
        ctx.fillStyle = '#5d3a1a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Wheel hubs on top of their spokes.
    for (const p of engine.particles) {
      if (p.dead || p.kind !== 'wheel' || p.r >= 7) continue;
      ctx.fillStyle = PALETTE.metal;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.metalDark;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDebris(world) {
    for (const d of world.debris) {
      const alpha = 1 - d.age / d.life;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.fillStyle = d.color;
      ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawFlashes(world) {
    for (const f of world.flashes) {
      const t = f.age / f.life;
      const r = f.max * (0.3 + t);
      const grad = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, r);
      grad.addColorStop(0, `rgba(255, 220, 120, ${0.85 * (1 - t)})`);
      grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPreview(world) {
    const pv = world.preview;
    if (!pv) return;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.moveTo(pv.x1, pv.y1);
    ctx.lineTo(pv.x2, pv.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pv.x1, pv.y1, 4, 0, Math.PI * 2);
    ctx.arc(pv.x2, pv.y2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBanner(world) {
    if (!world.banner) return;
    ctx.font = '700 34px system-ui, sans-serif';
    const w = ctx.measureText(world.banner).width + 56;
    const x = (FIELD.width - w) / 2;
    const y = 92;
    ctx.fillStyle = 'rgba(16, 22, 34, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 58, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(world.banner, FIELD.width / 2, y + 30);
  }

  function drawHint(world) {
    const challenge = world.challenge;
    const defs = { star: 'Reach the Star', gap: 'Cross the Gap', tower: 'Knock the Tower' };
    const hints = {
      star: 'Build up to the golden star on the high ledge.',
      gap: 'Bridge the chasm, then roll a wheel to the far side.',
      tower: 'Topple the tower — balls, wheels or a well-placed bomb.',
    };
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(16, 22, 34, 0.72)';
    ctx.beginPath();
    ctx.roundRect(14, FIELD.height - 44, 560, 32, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${defs[challenge]}  —  ${hints[challenge]}`, 26, FIELD.height - 22);
  }

  function drawTitleOverlay(world) {
    ctx.fillStyle = 'rgba(10, 14, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 84px system-ui, sans-serif';
    ctx.fillText('TUMBLEWORKS', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText('A physics sandbox — build it, break it, build it better', FIELD.width / 2, 296);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '500 20px system-ui, sans-serif';
    ctx.fillText('Beam · Box · Ball · Wheel · Rope · Pin · Bomb · Erase · Grab', FIELD.width / 2, 340);
  }

  return {
    draw(world, screen) {
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawSky();
      drawGround(world);
      drawLedge(world);
      if (world.challenge === 'star') drawStar(world, world.time);
      drawParts(world);
      drawDebris(world);
      drawFlashes(world);
      drawPreview(world);
      drawBanner(world);
      drawHint(world);
      if (screen === SCREEN_TITLE) drawTitleOverlay(world);
    },
  };
}
