// Renderer: faceted heightfield archipelago at blue hour, lit props,
// glowing rings, runway lights, detailed seaplane, cockpit frame.
// Canvas 2D painter's algorithm; no assets, no network.
import { terrainHeight, surfaceColor, ISLANDS, THERMALS } from './world.js';
import { project } from './projection.js';
import { PALETTE, WORLD } from './config.js';
import { clamp, fbm } from './random.js';

export function drawSky(ctx, w, h, cam, t, storm = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, storm > 0.5 ? '#0d152e' : PALETTE.skyTop);
  g.addColorStop(0.42, PALETTE.skyMid);
  g.addColorStop(0.62, PALETTE.skyLow);
  g.addColorStop(0.72, PALETTE.horizon);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Stars fading into dawn + a low sun disc with halo.
  ctx.fillStyle = 'rgba(255,244,214,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = ((i * 197.3) % w), y = ((i * 89.7) % (h * 0.34));
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  const sunX = w * 0.72 - Math.sin(cam.roll) * 60, sunY = cam.horizon - h * 0.05;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.34);
  halo.addColorStop(0, 'rgba(255,190,110,0.95)');
  halo.addColorStop(0.18, 'rgba(255,140,70,0.45)');
  halo.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.038, 0, Math.PI * 2); ctx.fill();
  // Layered cloud banks, warm-lit undersides.
  for (let layer = 0; layer < 3; layer++) {
    const baseY = h * (0.1 + layer * 0.13);
    for (let i = 0; i < 9; i++) {
      const cx = ((i * 331 + layer * 170 + t * (4 + layer * 3)) % (w + 420)) - 210;
      const cy = baseY + Math.sin(i * 2.1 + layer) * 16;
      const cw = 110 + ((i * 67 + layer * 41) % 120);
      ctx.fillStyle = storm > 0.5 ? 'rgba(38,44,70,0.88)' : `rgba(${58 + layer * 22},${52 + layer * 14},${92 + layer * 8},0.82)`;
      blob(ctx, cx, cy, cw, cw * 0.42);
      ctx.fillStyle = 'rgba(242,140,84,0.5)';
      blob(ctx, cx, cy + cw * 0.14, cw * 0.92, cw * 0.2);
    }
  }
}
function blob(ctx, x, y, w, h) {
  // Puff cluster, not a pancake: overlapping circles of varied size.
  ctx.beginPath();
  const puffs = [[-0.36, 0.12, 0.3], [-0.16, -0.14, 0.42], [0.06, -0.24, 0.5], [0.28, -0.1, 0.4], [0.42, 0.14, 0.28], [0, 0.16, 0.46]];
  for (const [ox, oy, r] of puffs) {
    ctx.moveTo(x + ox * w + r * h, y + oy * h);
    ctx.arc(x + ox * w, y + oy * h, r * h * 1.55, 0, Math.PI * 2);
  }
  ctx.fill();
}

const STEP = 100, RANGE = 2700;
export function drawTerrain(ctx, cam, a, t) {
  const quads = [];
  const gx = Math.round(a.x / STEP) * STEP, gz = Math.round(a.z / STEP) * STEP;
  const cache = new Map();
  const corner = (x, z) => {
    const key = x + ',' + z;
    if (!cache.has(key)) {
      const hgt = terrainHeight(x, z);
      cache.set(key, { h: hgt, p: project(cam, x, Math.max(hgt, 0), z) });
    }
    return cache.get(key);
  };
  for (let x = gx - RANGE; x < gx + RANGE; x += STEP) {
    for (let z = gz - RANGE; z < gz + RANGE; z += STEP) {
      const dx = x + STEP / 2 - a.x, dz = z + STEP / 2 - a.z;
      if (dx * dx + dz * dz > RANGE * RANGE) continue;
      const c = [corner(x, z), corner(x + STEP, z), corner(x + STEP, z + STEP), corner(x, z + STEP)];
      if (c.some(v => !v.p)) continue;
      const depth = (c[0].p.depth + c[2].p.depth) / 2;
      const hAvg = (c[0].h + c[1].h + c[2].h + c[3].h) / 4;
      const slope = Math.max(...c.map(v => v.h)) - Math.min(...c.map(v => v.h));
      quads.push({ c, depth, hAvg, slope, x, z });
    }
  }
  quads.sort((p, q) => q.depth - p.depth);
  for (const q of quads) {
    // Each quad is two triangles shaded from a CONTINUOUS height ramp +
    // directional slope light + fine fbm grain + distance haze, so the
    // heightfield reads as sculpted land, never a green checkerboard.
    const tris = [[q.c[0], q.c[1], q.c[2]], [q.c[0], q.c[2], q.c[3]]];
    tris.forEach((tri, ti) => {
      ctx.beginPath();
      tri.forEach((v, i) => i ? ctx.lineTo(v.p.x, v.p.y) : ctx.moveTo(v.p.x, v.p.y));
      ctx.closePath();
      const hT = (tri[0].h + tri[1].h + tri[2].h) / 3;
      if (hT < 1.5) {
        const shimmer = fbm(q.x / 300 + t * 0.02, q.z / 300, 2, 5);
        ctx.fillStyle = hT > -6 ? '#1a7d8f' : shimmer > 0.58 ? '#155e7d' : '#124f6e';
      } else {
        const gx = (q.c[1].h + q.c[2].h - q.c[0].h - q.c[3].h) / (2 * STEP);
        const gz = (q.c[2].h + q.c[3].h - q.c[0].h - q.c[1].h) / (2 * STEP);
        const sun = clamp(0.94 + (gx * 0.5 - gz * 0.32), 0.58, 1.26); // same light both tris: no diagonal seam
        const grain = 0.78 + fbm(q.x / 150, q.z / 150, 3, 9) * 0.44;
        const haze = clamp((q.depth - 1500) / 2200, 0, 0.42);
        ctx.fillStyle = landColor(hT, sun * grain, haze);
      }
      ctx.fill();
    });
    if (q.hAvg >= 1.5 && q.hAvg < 12) { // foam edge
      ctx.beginPath();
      q.c.forEach((v, i) => i ? ctx.lineTo(v.p.x, v.p.y) : ctx.moveTo(v.p.x, v.p.y));
      ctx.closePath();
      ctx.strokeStyle = 'rgba(191,232,226,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  drawLava(ctx, cam, t);
  drawRunway(ctx, cam, t);
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) * k, 0, 255), g = clamp(((n >> 8) & 255) * k, 0, 255), b = clamp((n & 255) * k, 0, 255);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
// Continuous land ramp: sand -> meadow -> forest -> high pasture -> ash,
// interpolated per triangle (no discrete bands), lit by slope, hazed far.
const LAND_RAMP = [[2, 216, 182, 116], [26, 84, 138, 66], [90, 52, 116, 62], [190, 38, 92, 56], [330, 54, 84, 56], [470, 79, 64, 72], [620, 96, 74, 84]];
function landColor(h, light, haze) {
  let i = 0;
  while (i < LAND_RAMP.length - 2 && h > LAND_RAMP[i + 1][0]) i++;
  const a = LAND_RAMP[i], b = LAND_RAMP[i + 1];
  const k = clamp((h - a[0]) / Math.max(1, b[0] - a[0]), 0, 1);
  const ch = j => {
    const v = (a[j] + (b[j] - a[j]) * k) * light;
    return clamp(v + (86 - v) * haze, 0, 255) | 0;
  };
  return `rgb(${ch(1)},${ch(2)},${ch(3)})`;
}
function poly(ctx, cam, pts, fill) {
  const ps = pts.map(p => project(cam, p[0], p[1], p[2]));
  if (ps.some(p => !p)) return null;
  ctx.beginPath();
  ps.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  return ps;
}
function drawLava(ctx, cam, t) {
  // Caldera glow + two lava rivers down Mount Ember.
  const top = project(cam, 900, 690, -2600);
  if (top) {
    const r = Math.max(8, top.scale * 130);
    const g = ctx.createRadialGradient(top.x, top.y, 2, top.x, top.y, r * 2.4);
    g.addColorStop(0, 'rgba(255,170,70,0.95)'); g.addColorStop(0.4, 'rgba(255,90,30,0.55)'); g.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(top.x, top.y, r * 2.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const side of [-1, 1]) {
    // Tapered, broken lava river: wide glow at the caldera thinning to a
    // cooling thread downhill — never a straight laser beam.
    let prev = null;
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      const x = 900 + side * (120 + k * 780) + Math.sin(k * 11 + side * 2) * 130;
      const z = -2600 + k * 1050 + Math.cos(k * 7 + side) * 60;
      const p = project(cam, x, terrainHeight(x, z) + 6, z);
      if (!p) { prev = null; continue; }
      if (prev) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,90,30,0.20)';
        ctx.lineWidth = clamp(p.scale * 46, 3, 15) * (1 - k * 0.7);
        ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.strokeStyle = i % 3 === 2 ? 'rgba(70,38,34,0.85)' : `rgba(255,${120 + Math.sin(t * 3 + side + k * 6) * 34 | 0},40,${0.88 - k * 0.4})`;
        ctx.lineWidth = clamp(p.scale * 15, 1.2, 5) * (1 - k * 0.72);
        ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      prev = p;
    }
    ctx.lineCap = 'butt';
  }
  // Smoke plume.
  for (let i = 0; i < 12; i++) {
    const p = project(cam, 900 + i * 46 + Math.sin(t * 0.6 + i) * 30, 730 + i * 42, -2600 - i * 18);
    if (!p) continue;
    ctx.fillStyle = `rgba(70,64,84,${0.34 - i * 0.02})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, p.scale * (60 + i * 22)), 0, Math.PI * 2); ctx.fill();
  }
}
function drawRunway(ctx, cam, t) {
  const rw = WORLD.runway;
  poly(ctx, cam, [[-rw.width, 15, -rw.length / 2], [rw.width, 15, -rw.length / 2], [rw.width, 15, rw.length / 2], [-rw.width, 15, rw.length / 2]], '#2b3242');
  poly(ctx, cam, [[-rw.width - 16, 14.5, -rw.length / 2 - 30], [rw.width + 16, 14.5, -rw.length / 2 - 30], [rw.width + 16, 14.5, rw.length / 2 + 30], [-rw.width - 16, 14.5, rw.length / 2 + 30]], 'rgba(217,164,65,0.25)');
  for (let i = -5; i <= 5; i++) { // centreline dashes
    poly(ctx, cam, [[-5, 16, i * 82], [5, 16, i * 82], [5, 16, i * 82 + 42], [-5, 16, i * 82 + 42]], '#f4ead2');
  }
  for (let i = 0; i <= 12; i++) { // edge lights, chasing
    const z = -rw.length / 2 + i * (rw.length / 12);
    for (const side of [-1, 1]) {
      const p = project(cam, side * (rw.width + 12), 20, z);
      if (!p) continue;
      const on = Math.sin(t * 5 - i * 0.9) > -0.2;
      ctx.fillStyle = on ? '#ffd166' : '#8a6a2a';
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 7, 1.6, 7), 0, Math.PI * 2); ctx.fill();
    }
  }
  const num = project(cam, 0, 17, 330);
  if (num && num.depth < 1600) {
    ctx.fillStyle = 'rgba(244,234,210,0.92)';
    ctx.font = `800 ${clamp(num.scale * 64, 10, 54)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.fillText('09', num.x, num.y);
  }
}

export function drawProps(ctx, cam, props, a, t) {
  const visible = [];
  for (const p of props) {
    const dx = p.x - a.x, dz = p.z - a.z;
    if (dx * dx + dz * dz > 3000 * 3000) continue;
    const pr = project(cam, p.x, p.h, p.z);
    if (pr) visible.push({ p, pr });
  }
  visible.sort((m, n) => n.pr.depth - m.pr.depth);
  for (const { p, pr } of visible) drawProp(ctx, p, pr, t);
}
function drawProp(ctx, p, pr, t) {
  const s = pr.scale * p.s;
  if (s < 0.04) return;
  const x = pr.x, y = pr.y;
  ctx.save(); ctx.translate(x, y);
  if (p.kind === 'palm' || p.kind === 'pine') {
    ctx.strokeStyle = '#4a3423'; ctx.lineWidth = Math.max(1, s * 5);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 6, -s * 46); ctx.stroke();
    ctx.fillStyle = p.kind === 'palm' ? '#2e7d4f' : '#1e4d33';
    for (let i = 0; i < (p.kind === 'palm' ? 6 : 3); i++) {
      const a = (i / 6) * Math.PI * 2 + p.rot;
      ctx.beginPath();
      ctx.ellipse(s * 6 + Math.cos(a) * s * 22, -s * 50 + Math.sin(a) * s * 7 - (p.kind === 'pine' ? i * s * 16 : 0), s * 24, s * 7, a * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.kind === 'house') {
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-s * 26, -s * 30, s * 52, s * 30);
    ctx.fillStyle = '#b5502e';
    ctx.beginPath(); ctx.moveTo(-s * 32, -s * 30); ctx.lineTo(0, -s * 54); ctx.lineTo(s * 32, -s * 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-s * 16, -s * 22, s * 11, s * 11); ctx.fillRect(s * 6, -s * 22, s * 11, s * 11);
  } else if (p.kind === 'lantern' || p.kind === 'buoy') {
    ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = Math.max(1, s * 4);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 34); ctx.stroke();
    const glow = ctx.createRadialGradient(0, -s * 40, 1, 0, -s * 40, s * 34);
    glow.addColorStop(0, 'rgba(255,209,102,0.95)'); glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -s * 40, s * 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe6a8'; ctx.beginPath(); ctx.arc(0, -s * 40, Math.max(1.4, s * 6), 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#c33f2e' : '#f4ead2'; ctx.fillRect(-s * 15 + i * s * 1.6, -s * (i + 1) * 34, s * (30 - i * 3.2), s * 34); }
    ctx.fillStyle = '#22304a'; ctx.fillRect(-s * 13, -s * 196, s * 26, s * 20);
    const beam = t * 0.7 + p.rot;
    ctx.fillStyle = 'rgba(255,230,160,0.28)';
    ctx.beginPath(); ctx.moveTo(0, -s * 186);
    ctx.lineTo(Math.cos(beam) * s * 460, -s * 186 + Math.sin(beam) * s * 90);
    ctx.lineTo(Math.cos(beam) * s * 460, -s * 140 + Math.sin(beam) * s * 90);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe6a8'; ctx.beginPath(); ctx.arc(0, -s * 186, Math.max(2, s * 9), 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'turbine') {
    ctx.strokeStyle = '#dfe9ee'; ctx.lineWidth = Math.max(1.2, s * 6);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 130); ctx.stroke();
    ctx.lineWidth = Math.max(1, s * 5);
    for (let i = 0; i < 3; i++) {
      const a = t * 1.6 + p.rot + i * 2.09;
      ctx.beginPath(); ctx.moveTo(0, -s * 130);
      ctx.lineTo(Math.cos(a) * s * 62, -s * 130 + Math.sin(a) * s * 62); ctx.stroke();
    }
    ctx.fillStyle = '#ff5d5d'; ctx.beginPath(); ctx.arc(0, -s * 138, Math.max(1.4, s * 5), 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'hangar' || p.kind === 'tower') {
    ctx.fillStyle = '#31435c'; ctx.fillRect(-s * 60, -s * 52, s * 120, s * 52);
    ctx.fillStyle = '#c65b33';
    ctx.beginPath(); ctx.moveTo(-s * 66, -s * 52); ctx.lineTo(0, -s * 86); ctx.lineTo(s * 66, -s * 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 4; i++) ctx.fillRect(-s * 44 + i * s * 26, -s * 36, s * 14, s * 16);
    if (p.kind === 'tower') { ctx.fillStyle = '#7bf1ff'; ctx.fillRect(-s * 18, -s * 112, s * 36, s * 24); }
  } else if (p.kind === 'boat') {
    ctx.fillStyle = '#7a3b26';
    ctx.beginPath(); ctx.moveTo(-s * 42, 0); ctx.lineTo(s * 42, 0); ctx.lineTo(s * 28, s * 16); ctx.lineTo(-s * 28, s * 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = Math.max(1, s * 3);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 62); ctx.stroke();
    ctx.fillStyle = 'rgba(244,234,210,0.94)';
    ctx.beginPath(); ctx.moveTo(0, -s * 62); ctx.lineTo(s * 34, -s * 6); ctx.lineTo(0, -s * 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(s * 20, -s * 10, Math.max(1.2, s * 4), 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'bird') {
    const flap = Math.sin(t * 7 + p.rot * 9) * s * 10;
    ctx.strokeStyle = 'rgba(20,26,44,0.75)'; ctx.lineWidth = Math.max(1, s * 2.2);
    ctx.beginPath();
    ctx.moveTo(-s * 13, -flap * 0.6); ctx.quadraticCurveTo(-s * 4, s * 4, 0, 0);
    ctx.quadraticCurveTo(s * 4, s * 4, s * 13, -flap * 0.6); ctx.stroke();
  } else { // rock
    ctx.fillStyle = '#5b4a52';
    ctx.beginPath(); ctx.moveTo(-s * 30, 0); ctx.lineTo(-s * 12, -s * 34); ctx.lineTo(s * 16, -s * 44); ctx.lineTo(s * 32, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.moveTo(-s * 12, -s * 34); ctx.lineTo(s * 16, -s * 44); ctx.lineTo(s * 8, -s * 18); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawObjectives(ctx, cam, run, t, hideLabels = false) {
  run.objectives.forEach((obj, i) => {
    const p = project(cam, obj.x, obj.y, obj.z);
    if (!p) return;
    const active = i === run.objectiveIndex;
    const done = i < run.objectiveIndex;
    if (obj.kind === 'ring') {
      const r = clamp(p.scale * 95, 12, 260);
      ctx.lineWidth = clamp(r * 0.09, 3, 16);
      ctx.strokeStyle = done ? 'rgba(123,228,149,0.35)' : active ? PALETTE.ringNext : 'rgba(255,209,102,0.75)';
      ctx.shadowColor = active ? '#7bf1ff' : '#ffb347'; ctx.shadowBlur = active ? 26 : 10;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
      for (let k = 0; k < 8; k++) { // lanterns on the ring
        const a = (k / 8) * Math.PI * 2 + t * 0.4;
        ctx.fillStyle = active ? '#dffaff' : '#ffe6a8';
        ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, clamp(r * 0.055, 2, 8), 0, Math.PI * 2); ctx.fill();
      }
      if (!hideLabels) label(ctx, p.x, p.y - r - 14, obj.label, active);
    } else {
      const r = clamp(p.scale * 120, 16, 200);
      ctx.strokeStyle = active ? '#7bf1ff' : 'rgba(255,209,102,0.8)';
      ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - r * 0.9 - Math.sin(t * 4) * 6);
      ctx.lineTo(p.x - 13, p.y - r * 0.9 - 26); ctx.lineTo(p.x + 13, p.y - r * 0.9 - 26); ctx.closePath(); ctx.fill();
      if (!hideLabels) label(ctx, p.x, p.y - r - 34, obj.label, active);
    }
  });
  for (const drop of run.drops || []) {
    const p = project(cam, drop.x, drop.y, drop.z);
    if (!p) continue;
    ctx.fillStyle = '#c98a4b';
    const s = clamp(p.scale * 26, 4, 30);
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    ctx.strokeStyle = '#ffe6a8'; ctx.beginPath(); ctx.arc(p.x, p.y - s, s * 0.9, Math.PI, 0); ctx.stroke();
  }
}
// Thermal columns: rising ember spiral rings the pilot can hunt for lift.
export function drawThermals(ctx, cam, t, hideLabels = false) {
  for (const th of THERMALS) {
    const base = project(cam, th.x, terrainHeight(th.x, th.z) + 30, th.z);
    if (!base || base.depth > 3400) continue;
    for (let i = 0; i < 5; i++) {
      const k = ((t * 0.14 + i / 5) % 1);
      const p = project(cam, th.x, terrainHeight(th.x, th.z) + 40 + k * 620, th.z);
      if (!p) continue;
      const r = clamp(p.scale * th.r * (0.35 + k * 0.5), 6, 300);
      ctx.strokeStyle = `rgba(255,${170 + k * 60 | 0},80,${0.26 * (1 - k)})`;
      ctx.lineWidth = clamp(r * 0.05, 1.6, 6);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (!hideLabels && base.depth < 2200) label(ctx, base.x, base.y - clamp(base.scale * 340, 30, 190), '♨ THERMAL', false);
  }
}
function label(ctx, x, y, text, active) {
  ctx.font = `800 ${active ? 21 : 16}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,14,28,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = active ? '#dffaff' : '#ffe6a8'; ctx.fillText(text, x, y);
}

// Detailed chase-view seaplane: shaded fuselage, ember livery, floats,
// spinning prop disc, nav lights, control-surface deflection.
export function drawPlane(ctx, w, h, a, t, big = false) {
  const cx = w / 2, cy = h * (big ? 0.415 : 0.56);
  const s = Math.min(w, h) / 800 * (big ? 1.42 : 1);
  // Dynamic 3/4 banking pose, never a symmetric toy: the near wing reads
  // longer and lower, the far wing foreshortened, the whole airframe sheared
  // into the turn, floats staggered, canopy and tail offset toward the bank.
  const bank = Math.max(-1, Math.min(1, a.roll * 2.2));
  const near = bank < 0 ? 1 : -1; // side dipping toward the viewer
  const wingNear = 1 + 0.13 * Math.abs(bank);
  const wingFar = 1 - 0.16 * Math.abs(bank);
  const tipX = side => side * 338 * (side === near ? wingNear : wingFar);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(a.roll * 0.85);
  ctx.transform(1, 0, -bank * 0.16, 1, 0, 0); ctx.scale(s, s);
  if (big && a.speed > 55) {
    // Speed streaks + ember stream rushing past the airframe.
    for (let i = 0; i < 26; i++) {
      const seed = Math.sin(i * 127.1) * 43758.5;
      const frac = seed - Math.floor(seed);
      const sx = -540 + frac * 1080;
      const sy = -210 + ((i * 83) % 330);
      const len = 44 + frac * 96;
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(255,170,90,0.34)' : 'rgba(220,240,255,0.2)';
      ctx.lineWidth = i % 4 === 0 ? 3 : 2.2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + len * (bank < 0 ? 1 : -1) * 0.24, sy + len); ctx.stroke();
    }
    for (let i = 0; i < 22; i++) {
      const frac = ((i * 0.618) + t * 0.35) % 1;
      const ex = -tipX(-near) * 0.4 + (i % 5 - 2) * 46 + frac * 120 * -near;
      const ey = 40 + frac * 260;
      ctx.fillStyle = `rgba(255,${140 + (i % 4) * 26},60,${0.75 * (1 - frac)})`;
      ctx.beginPath(); ctx.arc(ex, ey, 3.6 - frac * 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 128, 190, 22, 0, 0, Math.PI * 2); ctx.fill();
  // Tail
  const tailOff = -bank * 22;
  ctx.fillStyle = '#0f5f6e';
  ctx.beginPath(); ctx.moveTo(-16 + tailOff, -34); ctx.lineTo(tailOff, -124); ctx.lineTo(22 + tailOff, -124); ctx.lineTo(18 + tailOff, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a33';
  ctx.beginPath(); ctx.moveTo(-4 + tailOff, -124); ctx.lineTo(22 + tailOff, -124); ctx.lineTo(21 + tailOff, -90); ctx.lineTo(-2 + tailOff, -90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#146b7a';
  ctx.beginPath();
  ctx.moveTo(tailOff - 118 * (near < 0 ? wingNear : wingFar), -22 + a.pitch * 30);
  ctx.lineTo(tailOff + 118 * (near > 0 ? wingNear : wingFar), -22 + a.pitch * 30);
  ctx.lineTo(tailOff + 88, 4); ctx.lineTo(tailOff - 88, 4); ctx.closePath(); ctx.fill();
  // Main wing with ember tips + ailerons
  const wingGrad = ctx.createLinearGradient(-330, 0, 330, 0);
  wingGrad.addColorStop(0, '#ff7a33'); wingGrad.addColorStop(0.16, '#17808f');
  wingGrad.addColorStop(0.5, '#1d9db0'); wingGrad.addColorStop(0.84, '#17808f'); wingGrad.addColorStop(1, '#ff7a33');
  const tipL = tipX(-1), tipR = tipX(1);
  const flex = 14 + Math.abs(bank) * 22; // wing bends up under load
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(tipL, -2 - a.roll * 30);
  ctx.quadraticCurveTo(tipL * 0.45, -34 - flex, -52, -36);
  ctx.lineTo(52, -36);
  ctx.quadraticCurveTo(tipR * 0.45, -34 - flex, tipR, -2 + a.roll * 30);
  ctx.lineTo(tipR * 0.94, 26 + a.roll * 30);
  ctx.quadraticCurveTo(tipR * 0.45, 6 - flex * 0.5, 46, 2);
  ctx.lineTo(-46, 2);
  ctx.quadraticCurveTo(tipL * 0.45, 6 - flex * 0.5, tipL * 0.94, 26 - a.roll * 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,168,0.65)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tipL * 0.94, 18 - a.roll * 30); ctx.quadraticCurveTo(tipL * 0.45, -2 - flex * 0.6, -60, -6);
  ctx.moveTo(tipR * 0.94, 18 + a.roll * 30); ctx.quadraticCurveTo(tipR * 0.45, -2 - flex * 0.6, 60, -6);
  ctx.stroke();
  // Ailerons deflected against the bank — control surfaces working.
  for (const side of [-1, 1]) {
    const ax0 = side * 210, ax1 = tipX(side) * 0.92;
    const drop = (side === near ? 13 : -9) * Math.abs(bank);
    ctx.fillStyle = side === near ? '#0f5f6e' : '#1d9db0';
    ctx.beginPath();
    ctx.moveTo(ax0, 8 - flex * 0.35); ctx.lineTo(ax1, 20 + side * a.roll * 30);
    ctx.lineTo(ax1, 20 + side * a.roll * 30 + drop); ctx.lineTo(ax0, 8 - flex * 0.35 + drop);
    ctx.closePath(); ctx.fill();
  }
  // Fuselage
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#0d4d5c'); body.addColorStop(0.42, '#22a7b8'); body.addColorStop(0.72, '#17808f'); body.addColorStop(1, '#0a3d4a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30, -96); ctx.quadraticCurveTo(0, -116, 30, -96);
  ctx.quadraticCurveTo(50, -20, 42, 66); ctx.quadraticCurveTo(30, 118, 0, 124);
  ctx.quadraticCurveTo(-30, 118, -42, 66); ctx.quadraticCurveTo(-50, -20, -30, -96);
  ctx.fill();
  ctx.fillStyle = '#ff7a33'; ctx.fillRect(-43, 30, 86, 17);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-43, 47, 86, 6);
  // Canopy glass with sky reflection
  const glass = ctx.createLinearGradient(0, -104, 0, -30);
  glass.addColorStop(0, '#bfeaff'); glass.addColorStop(0.55, '#2c6f9e'); glass.addColorStop(1, '#123a5e');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(-bank * 9, -66, 27, 40, -bank * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-10 - bank * 9, -84, 8, 20, -0.35, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(-bank * 9, -66, 27, 40, -bank * 0.12, 0, Math.PI * 2); ctx.stroke();
  // Spinning three-blade prop at the nose: translucent blur disc, blade
  // ghosts at propAngle, brass spinner — the engine is visibly working.
  ctx.save(); ctx.translate(0, 126);
  ctx.fillStyle = 'rgba(215,238,250,0.10)';
  ctx.beginPath(); ctx.ellipse(0, 0, 124, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,255,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 124, 27, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const ang = (a.propAngle || 0) + i * 2.094;
    const bx = Math.cos(ang) * 120, by = Math.sin(ang) * 26;
    ctx.strokeStyle = 'rgba(24,32,44,0.82)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(bx * 0.86, by * 0.86); ctx.lineTo(bx, by); ctx.stroke();
  }
  const spin = ctx.createRadialGradient(-3, -3, 1, 0, 0, 13);
  spin.addColorStop(0, '#ffe6a8'); spin.addColorStop(1, '#b97e26');
  ctx.fillStyle = spin;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Sunset rim light along the fuselage crown + wing leading edges.
  ctx.strokeStyle = 'rgba(255,180,110,0.75)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-30, -96); ctx.quadraticCurveTo(0, -116, 30, -96); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tipL, -2 - a.roll * 30);
  ctx.quadraticCurveTo(tipL * 0.45, -34 - flex, -52, -36);
  ctx.moveTo(52, -36);
  ctx.quadraticCurveTo(tipR * 0.45, -34 - flex, tipR, -2 + a.roll * 30);
  ctx.stroke();
  // Struts + floats (seaplane) / gear
  ctx.strokeStyle = '#0a3d4a'; ctx.lineWidth = 7;
  for (const side of [-1, 1]) {
    const nearSide = side === near;
    const fScale = nearSide ? 1 + 0.22 * Math.abs(bank) : 1 - 0.18 * Math.abs(bank);
    const fx = side * 96 * (nearSide ? 1.06 : 0.92);
    const fy = 112 + (nearSide ? 16 * Math.abs(bank) : -14 * Math.abs(bank));
    ctx.beginPath(); ctx.moveTo(side * 30, 52); ctx.lineTo(fx, fy - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 120, 6); ctx.lineTo(fx, fy - 12); ctx.stroke();
    const fg = ctx.createLinearGradient(fx - 36, 0, fx + 36, 0);
    fg.addColorStop(0, '#ff8a3d'); fg.addColorStop(1, '#c6531f');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(fx, fy, 36 * fScale, 16 * fScale, side * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(fx - side * 8, fy - 8 * fScale, 21 * fScale, 5, side * 0.1, 0, Math.PI * 2); ctx.fill();
  }
  // Nav lights + strobe
  const strobe = Math.sin(t * 6) > 0.86;
  for (const [x, color] of [[tipL, '#ff5d5d'], [tipR, '#7be495']]) {
    ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = strobe ? 26 : 12;
    ctx.beginPath(); ctx.arc(x, -2 + (x < 0 ? -a.roll * 30 : a.roll * 30), 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
  // Juice: wingtip contrails + exhaust shimmer at speed, mail sack strapped
  // aft, panel lines and registration so the airframe reads as THIS plane.
  if (a.speed > 62) {
    for (const side of [-1, 1]) {
      const tx = tipX(side);
      const grad = ctx.createLinearGradient(tx, 0, tx, 210);
      grad.addColorStop(0, 'rgba(255,180,110,0.55)'); grad.addColorStop(1, 'rgba(255,140,70,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(tx - side * 8, 2 + side * a.roll * 30);
      ctx.quadraticCurveTo(tx + side * 22, 96, tx - side * 52 - bank * 60, 214);
      ctx.quadraticCurveTo(tx - side * 18, 100, tx - side * 20, 18 + side * a.roll * 30);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(8,40,50,0.42)'; ctx.lineWidth = 2;
  for (const px of [-230, -150, 150, 230]) {
    const side = Math.sign(px);
    const topY = -26 - flex * 0.55 + Math.abs(px) * 0.045 + side * a.roll * 18;
    ctx.beginPath(); ctx.moveTo(px, topY); ctx.lineTo(px + side * 7, topY + 30); ctx.stroke();
  }
  ctx.font = '800 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(244,234,210,0.92)';
  ctx.fillText('EMBER-9', tipL * 0.58, 2); ctx.fillText('MAIL', tipR * 0.58, 2);
  // Mail sack lashed behind the canopy, envelope flap visible.
  ctx.save(); ctx.translate(38, 74); ctx.rotate(0.1);
  const sackG = ctx.createLinearGradient(-26, 0, 26, 0);
  sackG.addColorStop(0, '#a86a33'); sackG.addColorStop(0.5, '#e0a458'); sackG.addColorStop(1, '#8a5426');
  ctx.fillStyle = sackG;
  ctx.beginPath(); ctx.ellipse(0, 0, 27, 32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6e421c'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = '#f4ead2'; ctx.fillRect(-17, -12, 34, 22);
  ctx.strokeStyle = '#c6531f'; ctx.lineWidth = 2; ctx.strokeRect(-17, -12, 34, 22);
  ctx.beginPath(); ctx.moveTo(-17, -12); ctx.lineTo(0, 2); ctx.lineTo(17, -12); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function drawCockpitFrame(ctx, w, h, a, t) {
  // Windshield pillars, glareshield, nose + prop blur ahead.
  ctx.fillStyle = '#101826';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.085, 0); ctx.lineTo(w * 0.155, h * 0.62); ctx.lineTo(0, h * 0.78); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.915, 0); ctx.lineTo(w * 0.845, h * 0.62); ctx.lineTo(w, h * 0.78); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.045);
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w * 0.085, 0); ctx.lineTo(w * 0.155, h * 0.62); ctx.moveTo(w * 0.915, 0); ctx.lineTo(w * 0.845, h * 0.62); ctx.stroke();
  // Nose + spinning prop disc
  const nx = w / 2, ny = h * 0.66;
  ctx.fillStyle = 'rgba(220,235,245,0.07)';
  ctx.beginPath(); ctx.ellipse(nx, ny - h * 0.06, w * 0.11, h * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,255,0.35)'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const ang = a.propAngle + i * 2.09;
    ctx.beginPath(); ctx.moveTo(nx, ny - h * 0.06);
    ctx.lineTo(nx + Math.cos(ang) * w * 0.105, ny - h * 0.06 + Math.sin(ang) * h * 0.145); ctx.stroke();
  }
  const nose = ctx.createLinearGradient(nx - w * 0.09, 0, nx + w * 0.09, 0);
  nose.addColorStop(0, '#0d4d5c'); nose.addColorStop(0.5, '#22a7b8'); nose.addColorStop(1, '#0a3d4a');
  ctx.fillStyle = nose;
  ctx.beginPath(); ctx.moveTo(nx - w * 0.085, h * 0.78); ctx.quadraticCurveTo(nx, h * 0.52, nx + w * 0.085, h * 0.78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a33'; ctx.fillRect(nx - w * 0.055, h * 0.7, w * 0.11, h * 0.018);
}
export { ISLANDS };
