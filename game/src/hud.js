// HUD + title/refit/debrief screens. Skin: brass-riveted navy instrument
// panels, serif display type, amber/cyan lit readouts — per-game skin.
import { PALETTE, SORTIES, REFITS, FEATS, PITCH, GAME_TITLE, STORM_FRONTS } from './config.js';
import { headingDeg, speedKnots, altitudeFt } from './aircraft.js';
import { currentObjective, stageLabel } from './missions.js';
import { ISLANDS, terrainHeight } from './world.js';
import { clamp } from './random.js';
import { HELP_LINES } from './input.js';

export function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(18,26,42,${alpha})`;
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(217,164,65,0.4)'; ctx.lineWidth = 1;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 9); ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  for (const [rx, ry] of [[x + 11, y + 11], [x + w - 11, y + 11], [x + 11, y + h - 11], [x + w - 11, y + h - 11]]) {
    ctx.beginPath(); ctx.arc(rx, ry, 3, 0, Math.PI * 2); ctx.fill();
  }
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, str, x, y, size, color = PALETTE.ink, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function shadowText(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `800 ${size}px Georgia, serif`; ctx.textAlign = align;
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,12,26,0.88)';
  ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function gauge(ctx, x, y, r, label, value, frac, color = '#7bf1ff') {
  ctx.fillStyle = '#0c1424'; ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const ang = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? PALETTE.bad : '#cfe3ee'; ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * r * 0.78, y + Math.sin(ang) * r * 0.78);
    ctx.lineTo(x + Math.cos(ang) * r * 0.92, y + Math.sin(ang) * r * 0.92);
    ctx.stroke();
  }
  const ang = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * r * 0.22, y - Math.sin(ang) * r * 0.22);
  ctx.lineTo(x + Math.cos(ang) * r * 0.86, y + Math.sin(ang) * r * 0.86); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(x, y, r * 0.12, 0, Math.PI * 2); ctx.fill();
  // Backed value/label pills: needle never strikes through the readout.
  ctx.fillStyle = 'rgba(8,14,26,0.88)';
  roundRect(ctx, x - r * 0.52, y - r * 0.62, r * 1.04, r * 0.46, r * 0.12); ctx.fill();
  roundRect(ctx, x - r * 0.42, y + r * 0.3, r * 0.84, r * 0.38, r * 0.12); ctx.fill();
  text(ctx, label, x, y + r * 0.58, Math.max(10, r * 0.27), PALETTE.dim, 'center', 800);
  text(ctx, value, x, y - r * 0.28, Math.max(13, r * 0.4), '#ffffff', 'center', 800);
}

export function drawHud(ctx, w, h, a, run, campaign, view, t) {
  const obj = currentObjective(run);
  // Top mission banner — counted content readable at a glance.
  panel(ctx, w / 2 - 330, 14, 660, 74);
  text(ctx, `SORTIE ${run.sortie.id}/9 · ${run.sortie.name.toUpperCase()}`, w / 2, 44, 25, '#ffd166', 'center', 800);
  text(ctx, `${stageLabel(run)} — ${run.sortie.stages[run.stageIndex]?.label || 'Complete'}`, w / 2, 72, 19, PALETTE.ink, 'center');
  // Score / combo / scrip / feats, top-left.
  panel(ctx, 16, 14, 266, 118);
  text(ctx, `SCORE ${run.score}`, 34, 48, 26, '#ffffff', 'left', 800);
  text(ctx, `COMBO x${Math.max(1, run.combo)} · ${Math.floor(run.elapsed)}s/par ${run.ghostPar}s`, 34, 78, 17, run.combo >= 3 ? '#ffb347' : PALETTE.dim);
  text(ctx, `SCRIP ${campaign.scrip} · FEATS ${campaign.feats.length}/24`, 34, 106, 17, PALETTE.dim);
  // Big ALT / SPEED / HDG readouts, top-right above minimap.
  panel(ctx, w - 386, 14, 370, 76);
  text(ctx, `ALT ${altitudeFt(a)} FT`, w - 366, 48, 25, '#7bf1ff', 'left', 800);
  text(ctx, `SPD ${speedKnots(a)} KT`, w - 366, 78, 25, '#7bf1ff', 'left', 800);
  text(ctx, `HDG ${String(headingDeg(a)).padStart(3, '0')}°`, w - 36, 48, 25, '#ffd166', 'right', 800);
  text(ctx, a.weather?.front ? `⚠ ${a.weather.front}` : `WIND ${Math.round(a.weather?.windSpeed || 0)}`, w - 36, 78, 19, a.weather?.front ? PALETTE.warn : PALETTE.dim, 'right', 800);
  drawMinimap(ctx, w - 386, 102, 370, 218, a, run);
  // Objective arrow + distance.
  if (obj) {
    const d = Math.round(Math.hypot(a.x - obj.x, a.z - obj.z));
    const oy = view === 'cockpit' ? h * 0.76 - 66 : h - 196;
    const ox = view === 'cockpit' ? w / 2 - 230 : w / 2 - 180;
    panel(ctx, ox, oy, 460, 52);
    const hint = obj.kind === 'drop' ? ' · X inside the ring' : obj.kind === 'climb' ? ' · climb over the gate' : '';
    text(ctx, `➤ ${obj.label} · ${d} m${hint}`, ox + 230, oy + 34, 22, '#dffaff', 'center', 800);
  }
  // Damage surfaces + fuel, bottom-right (chase view; cockpit has gauges).
  if (view !== 'cockpit') {
  panel(ctx, w - 292, h - 212, 276, 196);
  text(ctx, 'AIRFRAME', w - 272, h - 180, 18, '#ffd166', 'left', 800);
  Object.entries(a.damage).forEach(([name, v], i) => {
    const y = h - 154 + i * 28;
    text(ctx, name.toUpperCase(), w - 272, y + 5, 15, PALETTE.dim);
    ctx.fillStyle = '#0c1424'; roundRect(ctx, w - 196, y - 8, 150, 14, 6); ctx.fill();
    ctx.fillStyle = v > 60 ? PALETTE.bad : v > 28 ? PALETTE.warn : PALETTE.good;
    roundRect(ctx, w - 196, y - 8, 150 * clamp(1 - v / 100, 0, 1), 14, 6); ctx.fill();
  });
  text(ctx, `FUEL ${Math.round(a.fuel)}%`, w - 272, h - 28, 18, a.fuel < 22 ? PALETTE.bad : PALETTE.ink, 'left', 800);
  }
  // Warnings.
  if (a.thermal && a.thermal.lift > 1.2) shadowText(ctx, `♨ THERMAL +${a.thermal.lift.toFixed(1)} m/s — FREE CLIMB`, w / 2, h * 0.24, 30, '#ffb347');
  if (a.stall) shadowText(ctx, '⚠ STALL — NOSE DOWN', w / 2, h * 0.24, 40, PALETTE.bad);
  else if (a.fuel < 18) shadowText(ctx, '⚠ LOW FUEL', w / 2, h * 0.24, 34, PALETTE.warn);
  else if (a.weather?.rain > 0.45) shadowText(ctx, `STORM FRONT — ${a.weather.front || 'SQUALL'}`, w / 2, h * 0.24, 30, '#bfe8ff');
  if (view === 'chase') drawGaugeCluster(ctx, 16, h - 196, a);
}

export function drawGaugeCluster(ctx, x, y, a) {
  panel(ctx, x, y, 430, 180);
  const r = 52, cy = y + 86;
  gauge(ctx, x + 72, cy, r, 'KT', String(speedKnots(a)), speedKnots(a) / 170);
  gauge(ctx, x + 196, cy, r, 'ALT FT', String(altitudeFt(a)), altitudeFt(a) / 1400, '#ffd166');
  gauge(ctx, x + 320, cy, r, 'HDG', `${String(headingDeg(a)).padStart(3, '0')}°`, (headingDeg(a) / 360 + 0.5) % 1, '#7be495');
  text(ctx, `V/S ${Math.round(a.vy * 197)} · RPM ${Math.round(600 + a.throttle * 1900)} · ${a.gearDown ? 'GEAR ▼' : 'GEAR ▲'}${a.flaps ? ' · FLAPS' : ''}`, x + 215, y + 164, 17, PALETTE.dim, 'center', 800);
}
export function drawCockpitPanel(ctx, w, h, a) {
  const y = h * 0.76;
  ctx.fillStyle = '#141e30'; ctx.fillRect(0, y, w, h - y);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  const r = Math.min(64, h * 0.085), cy = y + (h - y) / 2 + 6;
  const gauges = [
    ['KT', String(speedKnots(a)), speedKnots(a) / 170, '#7bf1ff'],
    ['ALT', String(altitudeFt(a)), altitudeFt(a) / 1400, '#ffd166'],
    ['HDG', `${String(headingDeg(a)).padStart(3, '0')}°`, (headingDeg(a) / 360 + 0.5) % 1, '#7be495'],
    ['V/S', String(Math.round(a.vy * 197)), clamp(0.5 + a.vy / 40, 0, 1), '#ffb347'],
    ['FUEL', `${Math.round(a.fuel)}%`, a.fuel / 100, a.fuel < 22 ? PALETTE.bad : '#7bf1ff'],
    ['RPM', String(Math.round(600 + a.throttle * 1900)), a.throttle, '#ff9d7a'],
  ];
  gauges.forEach((g, i) => gauge(ctx, w * (0.14 + i * 0.144), cy, r, g[0], g[1], g[2], g[3]));
  text(ctx, 'EMBER ISLES AIR MAIL · 6-GAUGE PANEL LIT', w / 2, y + 24, 16, PALETTE.brass, 'center', 800);
}

export function drawMinimap(ctx, x, y, w, h, a, run) {
  panel(ctx, x, y, w, h, 0.9);
  text(ctx, 'ARCHIPELAGO CHART', x + w / 2, y + 26, 16, '#ffd166', 'center', 800);
  const map = (wx, wz) => [x + w / 2 + wx / 38, y + h / 2 + 14 + wz / 38];
  ctx.fillStyle = '#0e3a56'; roundRect(ctx, x + 14, y + 36, w - 28, h - 50, 10); ctx.fill();
  ctx.save(); roundRect(ctx, x + 14, y + 36, w - 28, h - 50, 10); ctx.clip();
  ISLANDS.forEach((isl, ii) => {
    const [ix, iy] = map(isl.x, isl.z);
    const rr = isl.r / 38;
    ctx.fillStyle = isl.volcano ? '#8a4a3a' : '#2c633e';
    ctx.strokeStyle = '#e8c98a'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = 0; k <= 14; k++) {
      const ang = (k / 14) * Math.PI * 2;
      const wob = 0.72 + 0.28 * Math.abs(Math.sin(ang * 2.3 + ii * 1.7));
      const px = ix + Math.cos(ang) * rr * wob, py = iy + Math.sin(ang) * rr * wob * 0.82;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (isl.volcano) { ctx.fillStyle = '#ff6a26'; ctx.beginPath(); ctx.arc(ix, iy, 5, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'MT EMBER', ix, iy - rr * 0.62, 11, '#ffb347', 'center', 800); }
  });
  // Dashed mail route: plane -> active objective.
  const act = run.objectives[run.objectiveIndex];
  if (act) {
    const [ax, ay] = map(a.x, a.z), [ox2, oy2] = map(act.x, act.z);
    ctx.strokeStyle = 'rgba(123,241,255,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ox2, oy2); ctx.stroke(); ctx.setLineDash([]);
  }
  const [rx, ry] = map(0, 0);
  ctx.fillStyle = '#f4ead2'; ctx.fillRect(rx - 3, ry - 12, 6, 24);
  run.objectives.forEach((obj, i) => {
    const [ox, oy] = map(obj.x, obj.z);
    ctx.fillStyle = i === run.objectiveIndex ? '#7bf1ff' : i < run.objectiveIndex ? '#7be495' : '#ffd166';
    ctx.beginPath(); ctx.arc(ox, oy, i === run.objectiveIndex ? 7 : 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0c1424'; ctx.lineWidth = 2; ctx.stroke();
  });
  const [px, py] = map(a.x, a.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(a.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  // Labels stay inside the chart plate with backing — never clipped by
  // the panel border or struck through by island shapes.
  ctx.fillStyle = 'rgba(8,14,26,0.82)';
  roundRect(ctx, rx - 62, ry - 9, 52, 18, 5); ctx.fill();
  roundRect(ctx, x + w - 118, y + h - 42, 92, 20, 5); ctx.fill();
  text(ctx, 'RWY 09', rx - 16, ry + 4, 11, '#f4ead2', 'right', 800);
  text(ctx, terrainHeight(a.x, a.z) > 1.5 ? 'OVER LAND' : 'OVER SEA', x + w - 34, y + h - 28, 13, PALETTE.dim, 'right', 800);
}

export function drawTitle(ctx, w, h, campaign, selected, t) {
  ctx.fillStyle = 'rgba(8,12,26,0.34)'; ctx.fillRect(0, 0, w, h);
  shadowText(ctx, GAME_TITLE, w / 2, 92, 58, '#ffd166');
  shadowText(ctx, PITCH, w / 2, 132, 25, '#dffaff');
  shadowText(ctx, 'Fly the storm mail: rings, drops, rescues and graded landings over a volcanic archipelago.', w / 2, 166, 21, PALETTE.ink);
  const x = w / 2 - 470, y = 196;
  panel(ctx, x, y, 940, 452, 0.92);
  text(ctx, 'CAMPAIGN — 9 SORTIES · 18 STAGES', x + 34, y + 42, 24, '#ffd166', 'left', 800);
  text(ctx, `Scrip ${campaign.scrip} · Feats ${campaign.feats.length}/24 · Refits ${campaign.refits.length}/12`, x + 906, y + 42, 20, PALETTE.dim, 'right', 800);
  SORTIES.forEach((s, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = x + 34 + col * 304, cy = y + 66 + row * 104;
    const locked = s.id > campaign.unlocked;
    const sel = s.id === selected;
    ctx.fillStyle = sel ? 'rgba(255,122,51,0.3)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = sel ? '#ffb347' : 'rgba(217,164,65,0.45)'; ctx.lineWidth = sel ? 3 : 1.4;
    roundRect(ctx, cx, cy, 288, 92, 10); ctx.fill(); ctx.stroke();
    text(ctx, `${s.id}. ${s.name}`, cx + 14, cy + 30, 19, locked ? '#6b7c8c' : '#ffffff', 'left', 800);
    text(ctx, locked ? '🔒 Locked' : s.brief, cx + 14, cy + 56, 15, locked ? '#6b7c8c' : PALETTE.dim);
    text(ctx, `${s.stages[0].label} → ${s.stages[1].label.split(',')[0]}`, cx + 14, cy + 79, 12.5, locked ? '#55636f' : '#9fd8e8');
    if (campaign.best[s.id]) text(ctx, `★ ${campaign.best[s.id]}`, cx + 274, cy + 30, 16, '#ffd166', 'right', 800);
  });
  text(ctx, 'ENTER — FLY      C — CAMPAIGN CHART      B — REFIT HANGAR (12)', w / 2, y + 424, 23, '#7bf1ff', 'center', 800);
  HELP_LINES.forEach((line, i) => shadowText(ctx, line, w / 2, h - 74 + i * 26, 19, PALETTE.ink));
}

export function drawRefits(ctx, w, h, campaign, cursor) {
  ctx.fillStyle = 'rgba(8,12,26,0.55)'; ctx.fillRect(0, 0, w, h);
  shadowText(ctx, 'REFIT HANGAR — 12 REFITS', w / 2, 84, 46, '#ffd166');
  shadowText(ctx, `Mail scrip: ${campaign.scrip} · ↑/↓ choose · Enter buy · B/Esc back`, w / 2, 124, 22, '#dffaff');
  const x = w / 2 - 470, y = 152;
  panel(ctx, x, y, 940, 520, 0.94);
  REFITS.forEach((r, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = x + 30 + col * 304, cy = y + 28 + row * 118;
    const owned = campaign.refits.includes(r.id);
    const sel = i === cursor;
    ctx.fillStyle = sel ? 'rgba(255,122,51,0.32)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = sel ? '#ffb347' : 'rgba(217,164,65,0.45)'; ctx.lineWidth = sel ? 3 : 1.4;
    roundRect(ctx, cx, cy, 288, 104, 10); ctx.fill(); ctx.stroke();
    text(ctx, r.name, cx + 14, cy + 32, 19, owned ? '#7be495' : '#ffffff', 'left', 800);
    text(ctx, r.desc, cx + 14, cy + 60, 16, PALETTE.dim);
    text(ctx, owned ? '✓ FITTED' : `${r.cost} scrip`, cx + 14, cy + 88, 18, owned ? '#7be495' : '#ffd166', 'left', 800);
  });
}

// Dense results screen after every sortie: stars, score, time vs par,
// cargo, fuel bonus, scrip, new feats, and the next actions.
export function drawResults(ctx, w, h, run, campaign) {
  ctx.fillStyle = 'rgba(8,12,26,0.97)'; ctx.fillRect(0, 0, w, h);
  const k = Math.min(w / 1280, h / 800);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.translate(-640, -400);
  const x = 190, y = 66, pw = 900, ph = 668;
  const r = run.result || {};
  const stars = run.done ? (r.stars ?? 1) : 0;
  // The debrief is a stamped AIR-MAIL MANIFEST, not a score panel: cream
  // paper, red/blue airmail border, postage stamp, circular postmark with
  // wavy cancellation lines, wax-seal stars, dotted-leader ledger rows.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#f4e7c8'; roundRect(ctx, x, y, pw, ph, 10); ctx.fill();
  ctx.restore();
  ctx.save(); roundRect(ctx, x, y, pw, ph, 10); ctx.clip();
  // Airmail border: diagonal red/blue stripes around the paper edge.
  for (let i = -ph; i < pw + ph; i += 44) {
    ctx.fillStyle = (Math.floor(i / 44) % 2 === 0) ? '#b83a2e' : '#274a7c';
    ctx.beginPath();
    ctx.moveTo(x + i, y); ctx.lineTo(x + i + 22, y); ctx.lineTo(x + i + 22 - ph, y + ph); ctx.lineTo(x + i - ph, y + ph);
    ctx.closePath(); ctx.fill();
  }
  const paper = ctx.createLinearGradient(0, y, 0, y + ph);
  paper.addColorStop(0, '#f7ecd2'); paper.addColorStop(1, '#eeddb4');
  ctx.fillStyle = paper; roundRect(ctx, x + 16, y + 16, pw - 32, ph - 32, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,40,0.5)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x + 24, y + 24, pw - 48, ph - 48, 5); ctx.stroke();
  // Faint route map printed on the paper: dashed legs between isles.
  ctx.strokeStyle = 'rgba(39,74,124,0.055)'; ctx.lineWidth = 2.4; ctx.setLineDash([7, 8]);
  ctx.beginPath();
  const routePts = [[300, 560], [430, 470], [560, 520], [690, 420], [820, 470], [950, 380]];
  routePts.forEach(([rx, ry], i) => { i ? ctx.quadraticCurveTo(routePts[i - 1][0] + 60, routePts[i - 1][1] - 46, rx, ry) : ctx.moveTo(rx, ry); });
  ctx.stroke(); ctx.setLineDash([]);
  for (const [rx, ry] of routePts) {
    ctx.fillStyle = 'rgba(184,58,46,0.22)';
    ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  const ink = '#2c2416', inkDim = '#6b5a38';
  text(ctx, '—  E M B E R   I S L E S   A I R - M A I L   M A N I F E S T  —', 640, y + 58, 19, inkDim, 'center', 800);
  text(ctx, run.done ? 'SORTIE COMPLETE' : 'SORTIE FAILED', 640, y + 110, 47, run.done ? '#1e6b3a' : '#b83a2e', 'center', 800);
  text(ctx, `Sortie ${run.sortie.id}/9 · ${run.sortie.name}`, 640, y + 142, 24, inkDim, 'center', 800);
  text(ctx, run.sortie.brief, 640, y + 168, 20, inkDim, 'center');

  // Postage stamp, top-left: perforated edge, seaplane over the caldera,
  // denomination = cargo accuracy.
  ctx.save(); ctx.translate(x + 104, y + 118); ctx.rotate(-0.055);
  ctx.fillStyle = '#fdf8ea'; ctx.fillRect(-66, -54, 132, 108);
  ctx.strokeStyle = 'rgba(107,90,56,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.strokeRect(-66, -54, 132, 108); ctx.setLineDash([]);
  const stampSky = ctx.createLinearGradient(0, -46, 0, 46);
  stampSky.addColorStop(0, '#27406e'); stampSky.addColorStop(0.65, '#c65b33'); stampSky.addColorStop(1, '#f2a65a');
  ctx.fillStyle = stampSky; ctx.fillRect(-57, -45, 114, 90);
  ctx.fillStyle = '#ff6a26'; ctx.beginPath(); ctx.moveTo(-57, 45); ctx.lineTo(-6, 6); ctx.lineTo(30, 45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(12, 8, 6, 0, Math.PI * 2); ctx.fill();
  // Stamp seaplane silhouette, banking.
  ctx.save(); ctx.translate(2, -14); ctx.rotate(-0.22); ctx.fillStyle = '#0d3a46';
  ctx.beginPath(); ctx.ellipse(0, 0, 32, 6.5, 0, 0, Math.PI * 2); ctx.fill(); // fuselage
  ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(14, -22); ctx.lineTo(21, -21); ctx.lineTo(12, -2); ctx.closePath(); ctx.fill(); // wing up
  ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(12, 15); ctx.lineTo(18, 14); ctx.lineTo(10, 3); ctx.closePath(); ctx.fill(); // wing down
  ctx.beginPath(); ctx.moveTo(-29, -1); ctx.lineTo(-42, -14); ctx.lineTo(-35, 1); ctx.lineTo(-42, 8); ctx.lineTo(-30, 4); ctx.closePath(); ctx.fill(); // tail
  ctx.beginPath(); ctx.ellipse(2, 13, 17, 3.6, 0, 0, Math.PI * 2); ctx.fill(); // float
  ctx.fillRect(-2, 4, 3, 7); ctx.fillRect(10, 4, 3, 7);
  ctx.restore();
  text(ctx, 'EMBER ISLES', 0, -30, 12.5, '#fdf8ea', 'center', 800);
  text(ctx, r.cargoAccuracy != null ? `${r.cargoAccuracy}` : '—', 40, 40, 26, '#fdf8ea', 'center', 800);
  text(ctx, 'AIR MAIL', -32, 40, 11.5, '#fdf8ea', 'center', 800);
  ctx.restore();

  // Circular postmark, top-right, with wavy cancellation lines running left.
  ctx.save(); ctx.translate(x + pw - 104, y + 126); ctx.rotate(0.16);
  ctx.strokeStyle = 'rgba(39,58,92,0.82)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 0, 64, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'EMBER ISLES', 0, -24, 15, 'rgba(39,58,92,0.9)', 'center', 800);
  text(ctx, run.done ? 'DELIVERED' : 'RETURNED', 0, 2, 19, 'rgba(39,58,92,0.95)', 'center', 800);
  text(ctx, `SORTIE ${run.sortie.id} / 9`, 0, 26, 14, 'rgba(39,58,92,0.9)', 'center', 800);
  ctx.strokeStyle = 'rgba(39,58,92,0.55)'; ctx.lineWidth = 3;
  for (let li = 0; li < 4; li++) {
    ctx.beginPath();
    for (let px = -118; px <= -58; px += 6) {
      const py = -30 + li * 20 + Math.sin((px + 118) / 13) * 5;
      px === -118 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Wax-seal stars.
  for (let i = 0; i < 3; i++) {
    const sx = 640 + (i - 1) * 104, sy = y + 216;
    const seal = ctx.createRadialGradient(sx - 10, sy - 12, 6, sx, sy, 42);
    if (i < stars) { seal.addColorStop(0, '#d9533a'); seal.addColorStop(1, '#8f2718'); }
    else { seal.addColorStop(0, '#cbbd9c'); seal.addColorStop(1, '#a08c62'); }
    ctx.fillStyle = seal;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.35) {
      const rr = 40 + Math.sin(a * 7 + i * 2.1) * 3.2;
      const px = sx + Math.cos(a) * rr, py = sy + Math.sin(a) * rr;
      a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.font = '800 46px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = i < stars ? '#ffe6a8' : 'rgba(244,234,210,0.75)';
    ctx.fillText('★', sx, sy + 17);
  }
  text(ctx, run.done ? 'Mail delivered before the ash closed the runway.' : 'The mail did not get through this time.',
    640, y + 292, 23, ink, 'center', 800);

  const elapsed = r.elapsed ?? Math.floor(run.elapsed);
  const par = r.par ?? run.ghostPar;
  const delta = par - elapsed;
  const cargo = r.cargoAccuracy != null
    ? `${r.cargoDelivered} delivered · ${r.cargoAccuracy}% avg${r.missedDrops ? ` · ${r.missedDrops} missed` : ' · no misses'}`
    : '—';
  const rows = [
    ['Score · best combo', `${r.score ?? run.score}  ·  combo x${r.bestCombo ?? Math.max(1, run.bestCombo)}`],
    ['Time vs ghost par', `${elapsed}s / par ${par}s · ${delta >= 0 ? `${delta}s under` : `${-delta}s over`}`],
    ['Cargo manifest', cargo],
    ['Fuel bonus · mail scrip', `${r.fuelBonus ? `+${r.fuelBonus} (${r.fuelLeft}% left)` : '—'}  ·  ${run.scripEarned ? `+${run.scripEarned} scrip` : ''} balance ${campaign.scrip}`],
    ['Landing', run.landing ? `${run.landing.grade} (+${200 + run.landing.score})` : '—  (drop sortie, no landing)'],
    ['New feats stamped', (r.newFeats?.length ? r.newFeats.join(' · ') : 'none') + `  (${campaign.feats.length}/24)`],
  ];
  rows.forEach((row, i) => {
    const ry = y + 340 + i * 44;
    text(ctx, row[0], x + 64, ry, 23, inkDim);
    text(ctx, row[1], x + pw - 64, ry, 23, ink, 'right', 800);
    ctx.font = '700 23px Georgia, serif';
    const lw = ctx.measureText(row[0]).width, vw = ctx.measureText(row[1]).width;
    ctx.strokeStyle = 'rgba(107,90,56,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([2, 6]);
    ctx.beginPath(); ctx.moveTo(x + 76 + lw, ry - 6); ctx.lineTo(x + pw - 76 - vw, ry - 6); ctx.stroke();
    ctx.setLineDash([]);
  });
  // Action buttons: continue / upgrade / chart.
  const buttons = [['ENTER', '▶ NEXT SORTIE'], ['B', '⬆ UPGRADE REFITS'], ['C', 'AIR-MAIL CHART']];
  buttons.forEach((b, i) => {
    const bx = x + 44 + i * 276, by = y + ph - 80;
    ctx.fillStyle = i === 0 ? '#b83a2e' : '#22304a';
    ctx.strokeStyle = i === 0 ? '#8f2718' : '#101a2c'; ctx.lineWidth = 2;
    roundRect(ctx, bx, by, 260, 54, 10); ctx.fill(); ctx.stroke();
    text(ctx, `${b[0]} — ${b[1]}`, bx + 130, by + 35, 19, '#fdf8ea', 'center', 800);
  });
  ctx.restore();
}
export const drawDebrief = drawResults;

// Campaign chart: named archipelago, 9 sortie markers with lock/done/stars,
// storm fronts, plus the hangar ledger (12 refits) and feats. Key C.
const SORTIE_MARKERS = [
  [0, 400], [-2600, -1200], [900, -2600], [-2450, 820], [-1800, 2520],
  [2800, -600], [-600, -3800], [3600, -3000], [1850, -1400],
];
// Per-sortie label-plate centres [dx, dy] from the node — hand-placed so
// no plate sits on a neighbour node, the route, or the chart edge.
const MARKER_LABEL = [
  [0, -64], [0, -62], [-116, 4], [-58, 52], [120, 2],
  [0, 60], [0, -62], [-38, -62], [40, -58],
];
const MAP_SHORT = { 'First Light Mail': 'First Light', 'Squall Line Rescue': 'Squall Rescue' };
export function drawCampaignMap(ctx, w, h, campaign, selected) {
  ctx.fillStyle = 'rgba(8,12,26,0.97)'; ctx.fillRect(0, 0, w, h);
  const k = Math.min(w / 1280, h / 800);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.translate(-640, -400);
  shadowText(ctx, 'EMBER ISLES AIR-MAIL CHART', 640, 56, 44, '#ffd166');
  shadowText(ctx, '9 sorties · 18 stages · 3 storm fronts · 12 refits · 24 feats', 640, 90, 22, '#dffaff');
  // Chart panel (left).
  const cx = 32, cy = 110, cw = 800, ch = 640;
  panel(ctx, cx, cy, cw, ch, 0.95);
  const sea = { x: cx + 22, y: cy + 22, w: cw - 44, h: ch - 44 };
  const seaGrad = ctx.createLinearGradient(0, sea.y, 0, sea.y + sea.h);
  seaGrad.addColorStop(0, '#0d3350'); seaGrad.addColorStop(1, '#155e7d');
  ctx.fillStyle = seaGrad; roundRect(ctx, sea.x, sea.y, sea.w, sea.h, 12); ctx.fill();
  const mapX = wx => sea.x + (wx + 4500) / 9100 * sea.w;
  const mapY = wz => sea.y + (wz + 5000) / 8900 * sea.h;
  ctx.save(); roundRect(ctx, sea.x, sea.y, sea.w, sea.h, 12); ctx.clip();
  // Lat/long graticule with degree ticks — an aviation chart, not a grid
  // of towers: faint meridians, soundings, compass rose in open sea.
  ctx.strokeStyle = 'rgba(191,232,255,0.13)'; ctx.lineWidth = 1.4;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath(); ctx.moveTo(sea.x + sea.w * i / 8, sea.y); ctx.lineTo(sea.x + sea.w * i / 8, sea.y + sea.h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sea.x, sea.y + sea.h * i / 8); ctx.lineTo(sea.x + sea.w, sea.y + sea.h * i / 8); ctx.stroke();
  }
  ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(191,232,255,0.5)';
  for (let i = 1; i < 8; i++) ctx.fillText(`${158 + i}°E`, sea.x + sea.w * i / 8, sea.y + 18);
  for (let i = 1; i < 8; i++) ctx.fillText(`${i}°S`, sea.x + 22, sea.y + sea.h * i / 8 - 5);
  // Depth soundings scattered in open water.
  ctx.font = 'italic 700 14px Georgia, serif'; ctx.fillStyle = 'rgba(191,232,255,0.34)';
  for (const [sx, sy, sv] of [[150, 240, '412'], [660, 180, '980'], [120, 470, '260'], [700, 560, '640'], [250, 660, '188']]) {
    ctx.fillText(sv, sx, sy);
  }
  // Storm fronts: spiral weather cells with name plates.
  for (const f of STORM_FRONTS) {
    const fx = mapX(f.x), fy = mapY(f.z), fr = f.r / 9100 * sea.w;
    ctx.strokeStyle = 'rgba(191,232,255,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([9, 8]);
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(191,232,255,0.3)'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.25) {
      const rr = fr * 0.14 + (fr * 0.72) * a / (Math.PI * 5);
      const px = fx + Math.cos(a + 1.2) * rr, py = fy + Math.sin(a + 1.2) * rr * 0.86;
      a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // Islands: irregular coast polygons (deterministic jitter), named.
  ISLANDS.forEach((isl, ii) => {
    const ix = mapX(isl.x), iy = mapY(isl.z), ir = isl.r / 9100 * sea.w * 0.58;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 14) {
      const jitter = 0.87 + 0.19 * Math.abs(Math.sin(ii * 7.3 + a * 3.1));
      const px = ix + Math.cos(a) * ir * jitter, py = iy + Math.sin(a) * ir * 0.8 * jitter;
      a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = isl.volcano ? 'rgba(122,66,50,0.85)' : 'rgba(38,92,58,0.85)';
    ctx.strokeStyle = '#e8c98a'; ctx.lineWidth = 2.6;
    ctx.fill(); ctx.stroke();
    if (isl.volcano) {
      ctx.fillStyle = '#ff6a26'; ctx.beginPath(); ctx.arc(ix, iy, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(ix, iy, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  });
  // Runway tick on Ember Cay.
  ctx.fillStyle = '#f4ead2'; ctx.fillRect(mapX(0) - 3, mapY(0) - 16, 6, 32);
  // THE MAIL ROUTE: curved flight legs in campaign order, flown legs solid
  // gold, legs ahead dashed, arrowhead on every leg, plane glyph parked at
  // the selected airfield pointing down its next leg.
  const pts = SORTIE_MARKERS.map(([mx, mz]) => [mapX(mx), mapY(mz)]);
  const leg = (i) => {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(46, len * 0.16) * (i % 2 ? -1 : 1);
    return { x0, y0, x1, y1, cxp: mx - dy / len * bend, cyp: my + dx / len * bend };
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const L = leg(i);
    const flown = Boolean(campaign.best[SORTIES[i + 1].id]) || SORTIES[i + 1].id <= campaign.unlocked - 1;
    ctx.strokeStyle = flown ? 'rgba(255,209,102,0.95)' : 'rgba(255,230,168,0.55)';
    ctx.lineWidth = flown ? 4.2 : 3.2;
    ctx.setLineDash(flown ? [] : [10, 8]);
    ctx.beginPath(); ctx.moveTo(L.x0, L.y0); ctx.quadraticCurveTo(L.cxp, L.cyp, L.x1, L.y1); ctx.stroke();
    ctx.setLineDash([]);
    // Arrowhead at 62% along the leg.
    const t = 0.62, mt = 1 - t;
    const ax = mt * mt * L.x0 + 2 * mt * t * L.cxp + t * t * L.x1;
    const ay = mt * mt * L.y0 + 2 * mt * t * L.cyp + t * t * L.y1;
    const ang = Math.atan2(2 * mt * (L.cyp - L.y0) + 2 * t * (L.y1 - L.cyp), 2 * mt * (L.cxp - L.x0) + 2 * t * (L.x1 - L.cxp));
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.fillStyle = flown ? '#ffd166' : 'rgba(255,230,168,0.8)';
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-4, 0); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Compass rose in the open south-east sea.
  ctx.save(); ctx.translate(sea.x + sea.w - 92, sea.y + sea.h - 96);
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, long = i % 2 === 0;
    ctx.fillStyle = i === 0 ? '#ff7a33' : 'rgba(255,230,168,0.75)';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (long ? 52 : 34), Math.sin(a) * (long ? 52 : 34));
    ctx.lineTo(Math.cos(a + 0.16) * 10, Math.sin(a + 0.16) * 10);
    ctx.lineTo(Math.cos(a - 0.16) * 10, Math.sin(a - 0.16) * 10);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, 'N', 0, -60, 20, '#ffb347', 'center', 800);
  ctx.restore();
  // Airfield roundels: number, state badge, stars under the roundel.
  SORTIES.forEach((sortie, i) => {
    const [px, py] = pts[i];
    const locked = sortie.id > campaign.unlocked;
    const done = Boolean(campaign.best[sortie.id]);
    const sel = sortie.id === selected;
    if (sel) {
      ctx.strokeStyle = '#7bf1ff'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(px, py, 46, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(123,241,255,0.4)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(px, py, 54, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = locked ? '#39465a' : done ? '#2e7d4f' : '#c6531f';
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(px, py, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(244,234,210,0.65)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(px, py, 27, 0, Math.PI * 2); ctx.stroke();
    text(ctx, String(sortie.id), px, py + (campaign.stars?.[sortie.id] ? 8 : 13), 36, '#ffffff', 'center', 800);
    ctx.fillStyle = locked ? '#22304a' : done ? '#ffd166' : '#7bf1ff';
    ctx.beginPath(); ctx.arc(px + 27, py - 27, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0c1424'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, locked ? '🔒' : done ? '✓' : '▶', px + 27, py - 20, 15, locked ? '#ffffff' : '#0c1424', 'center', 800);
    const stars = campaign.stars?.[sortie.id] || 0;
    if (stars) {
      ctx.font = '800 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(8,20,36,0.85)';
      ctx.strokeText('★'.repeat(stars), px, py + 26);
      ctx.fillStyle = '#ffd166'; ctx.fillText('★'.repeat(stars), px, py + 26);
    }
  });
  // Plane glyph at the selected airfield, nose down the next leg.
  const selIdx = Math.max(0, SORTIES.findIndex(s2 => s2.id === selected));
  if (selIdx < pts.length - 1) {
    const [px, py] = pts[selIdx];
    const L = leg(selIdx);
    const ang = Math.atan2(L.cyp - py, L.cxp - px);
    ctx.save(); ctx.translate(px + Math.cos(ang) * 58, py + Math.sin(ang) * 58); ctx.rotate(ang);
    ctx.fillStyle = '#fdf8ea'; ctx.strokeStyle = '#0c1424'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(20, 0); ctx.lineTo(2, -4); ctx.lineTo(-6, -20); ctx.lineTo(-12, -20); ctx.lineTo(-10, -4);
    ctx.lineTo(-18, -9); ctx.lineTo(-20, -3); ctx.lineTo(-16, 0); ctx.lineTo(-20, 3); ctx.lineTo(-18, 9);
    ctx.lineTo(-10, 4); ctx.lineTo(-12, 20); ctx.lineTo(-6, 20); ctx.lineTo(2, 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Label plates: big, backed, clamped inside the chart.
  SORTIES.forEach((sortie, i) => {
    const [px, py] = pts[i];
    const locked = sortie.id > campaign.unlocked;
    const label = `${sortie.id}. ${MAP_SHORT[sortie.name] || sortie.name}`;
    ctx.font = '800 24px Georgia, serif';
    const tw = ctx.measureText(label).width;
    const [lx, ly] = MARKER_LABEL[i];
    const plateW = tw + 26, plateH = 36;
    const plateX = Math.max(sea.x + 8, Math.min(sea.x + sea.w - plateW - 8, px + lx - plateW / 2));
    const plateY = Math.max(sea.y + 8, Math.min(sea.y + sea.h - plateH - 8, py + ly - plateH / 2));
    ctx.fillStyle = 'rgba(10,22,40,0.88)';
    ctx.strokeStyle = locked ? 'rgba(159,180,196,0.6)' : 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 1.8;
    roundRect(ctx, plateX, plateY, plateW, plateH, 9); ctx.fill(); ctx.stroke();
    text(ctx, label, plateX + plateW / 2, plateY + 26, 24, locked ? '#a9bccd' : '#ffe6a8', 'center', 800);
  });
  // Legend chip, bottom-left open sea.
  ctx.fillStyle = 'rgba(12,22,40,0.88)'; ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 1.6;
  roundRect(ctx, sea.x + 14, sea.y + sea.h - 44, 478, 32, 9); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(sea.x + 28, sea.y + sea.h - 28); ctx.lineTo(sea.x + 62, sea.y + sea.h - 28); ctx.stroke();
  text(ctx, 'flown', sea.x + 68, sea.y + sea.h - 20, 16, '#ffe6a8', 'left', 800);
  ctx.strokeStyle = 'rgba(255,230,168,0.7)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(sea.x + 128, sea.y + sea.h - 28); ctx.lineTo(sea.x + 162, sea.y + sea.h - 28); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'route ahead', sea.x + 168, sea.y + sea.h - 20, 16, '#ffe6a8', 'left', 800);
  text(ctx, '⚠ Ash · Squall · Typhoon fronts', sea.x + 272, sea.y + sea.h - 20, 16, '#bfe8ff', 'left', 800);
  ctx.restore();
  // Hangar ledger (right): scrip, all 12 refits, feats, selected sortie.
  const hx = 856, hy = 110, hw = 392, hh = 640;
  panel(ctx, hx, hy, hw, hh, 0.95);
  text(ctx, 'HANGAR & FEATS', hx + hw / 2, hy + 40, 25, '#ffd166', 'center', 800);
  text(ctx, `Scrip ${campaign.scrip} · Refits ${campaign.refits.length}/12 · Feats ${campaign.feats.length}/24`,
    hx + hw / 2, hy + 70, 18, '#dffaff', 'center', 800);
  for (const [bi, frac, bl] of [[0, campaign.refits.length / 12, 'REFITS'], [1, campaign.feats.length / 24, 'FEATS']]) {
    const bx2 = hx + 26 + bi * 182, bw2 = 164;
    ctx.fillStyle = '#0c1424'; roundRect(ctx, bx2, hy + 82, bw2, 13, 6); ctx.fill();
    ctx.fillStyle = bi ? '#ffd166' : '#7be495'; roundRect(ctx, bx2, hy + 82, bw2 * frac, 13, 6); ctx.fill();
  }
  REFITS.forEach((r, i) => {
    const ry = hy + 128 + i * 32;
    const owned = campaign.refits.includes(r.id);
    text(ctx, `${owned ? '✓' : '·'} ${r.name}`, hx + 26, ry, 21, owned ? '#7be495' : PALETTE.ink);
    text(ctx, owned ? 'FITTED' : `${r.cost}`, hx + hw - 26, ry, 20, owned ? '#7be495' : '#ffd166', 'right', 800);
  });
  const sel = SORTIES.find(s2 => s2.id === selected) || SORTIES[0];
  const by = hy + hh - 106;
  ctx.fillStyle = 'rgba(255,122,51,0.22)'; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
  roundRect(ctx, hx + 20, by, hw - 40, 62, 10); ctx.fill(); ctx.stroke();
  text(ctx, `${sel.id}. ${sel.name} — ${sel.from}`, hx + hw / 2, by + 27, 19, '#ffe6a8', 'center', 800);
  text(ctx, `${sel.stages[0].label} → ${sel.stages[1].label}`, hx + hw / 2, by + 51, 15, '#dffaff', 'center');
  text(ctx, '1–9 select · ENTER fly · B hangar · C/Esc back', hx + hw / 2, hy + hh - 22, 17, '#7bf1ff', 'center', 800);
  ctx.restore();
}

// Cover poster: big outlined title + one-line hook over a bottom scrim,
// clear of the aircraft and ring. Used by the staged cover shot.
export function drawPoster(ctx, w, h, a = null, run = null) {
  // Live flight chips on the cover: ALT / SPD / HDG + ring combo, readable
  // at thumbnail size — the cover is a climax frame, not a static poster.
  if (a && run) {
    const chips = [
      [`ALT ${altitudeFt(a)} FT`, '#7bf1ff'], [`SPD ${speedKnots(a)} KT`, '#7bf1ff'],
      [`HDG ${String(headingDeg(a)).padStart(3, '0')}°`, '#ffd166'],
      [`RING ${Math.min(run.objectiveIndex + 1, run.objectives.length)}/${run.objectives.length} · COMBO x${Math.max(1, run.combo)}`, '#ffb347'],
    ];
    let cx = 18;
    for (const [label, color] of chips) {
      ctx.font = '800 24px Georgia, serif';
      const cw = ctx.measureText(label).width + 34;
      panel(ctx, cx, 16, cw, 46, 0.82);
      text(ctx, label, cx + cw / 2, 47, 24, color, 'center', 800);
      cx += cw + 12;
    }
    ctx.font = '800 23px Georgia, serif';
    const sw = ctx.measureText('SORTIE 9/9 · EMBER CROWN').width + 36;
    panel(ctx, w - 18 - sw, 16, sw, 46, 0.82);
    text(ctx, 'SORTIE 9/9 · EMBER CROWN', w - 18 - sw / 2, 47, 23, '#ffe6a8', 'center', 800);
  }
  const scrim = ctx.createLinearGradient(0, h * 0.58, 0, h);
  scrim.addColorStop(0, 'rgba(8,12,26,0)');
  scrim.addColorStop(0.42, 'rgba(8,12,26,0.58)');
  scrim.addColorStop(1, 'rgba(8,12,26,0.97)');
  ctx.fillStyle = scrim; ctx.fillRect(0, h * 0.58, w, h * 0.42);
  // Two-line title lockup, auto-fitted to at most 72% of frame width so no
  // glyph can ever touch or cross a frame edge at any render size:
  //   EMBER ISLES        (huge)
  //   — S T O R M   M A I L —   (letterspaced, wing rules + postmark)
  const fit = (str, size, maxW) => {
    ctx.font = `800 ${size}px Georgia, serif`;
    const mw = ctx.measureText(str).width;
    return mw > maxW ? size * maxW / mw : size;
  };
  const line1 = 'EMBER ISLES';
  const size1 = fit(line1, Math.min(104, w / 12.3), w * 0.72);
  ctx.font = `800 ${size1}px Georgia, serif`; ctx.textAlign = 'center';
  ctx.lineWidth = Math.max(7, size1 / 8); ctx.strokeStyle = 'rgba(8,12,26,0.95)';
  const base1 = h - 150;
  ctx.strokeText(line1, w / 2, base1);
  const grad = ctx.createLinearGradient(0, base1 - size1, 0, base1);
  grad.addColorStop(0, '#fff0c4'); grad.addColorStop(0.55, '#ffb347'); grad.addColorStop(1, '#ff7a33');
  ctx.fillStyle = grad; ctx.fillText(line1, w / 2, base1);
  const line2 = 'S T O R M   M A I L';
  const size2 = fit(line2, Math.min(46, w / 27.8), w * 0.58);
  ctx.font = `800 ${size2}px Georgia, serif`;
  const w2 = ctx.measureText(line2).width;
  const base2 = base1 + size2 + 16;
  // Wing rules flanking line 2, with nav-light tips.
  for (const side of [-1, 1]) {
    const x0 = w / 2 + side * (w2 / 2 + 26), x1 = w / 2 + side * (w2 / 2 + 150);
    const rule = ctx.createLinearGradient(x0, 0, x1, 0);
    rule.addColorStop(0, 'rgba(255,209,102,0.95)'); rule.addColorStop(1, 'rgba(255,122,51,0.05)');
    ctx.fillStyle = rule;
    ctx.beginPath();
    ctx.moveTo(x0, base2 - size2 * 0.42); ctx.lineTo(x1, base2 - size2 * 0.30);
    ctx.lineTo(x1, base2 - size2 * 0.18); ctx.lineTo(x0, base2 - size2 * 0.24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = side < 0 ? '#ff5d5d' : '#7be495';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(x0 + side * 4, base2 - size2 * 0.33, 5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,12,26,0.95)';
  ctx.strokeText(line2, w / 2, base2);
  ctx.fillStyle = '#dffaff'; ctx.fillText(line2, w / 2, base2);
  shadowText(ctx, 'Deliver the mail between volcanic isles — before ash and sunset close the runway.',
    w / 2, h - 52, Math.min(27, w / 47), '#dffaff');
  shadowText(ctx, '9 SORTIES · 18 STAGES · 3 STORM FRONTS · 12 REFITS · 24 FEATS',
    w / 2, h - 20, Math.min(20, w / 64), '#7bf1ff');
}
