// The archipelago: analytic terrain (volcano, islands, canyon, lagoon),
// placed props, runway, storm fronts and per-sortie objective placement.
// Terrain is a height function, so physics, minimap and renderer agree.
import { fbm, mulberry32, clamp, dist2d } from './random.js';
import { STORM_FRONTS, WORLD, OBJ } from './config.js';

export const ISLANDS = [
  { x: 0, z: 400, r: 1500, h: 120, name: 'Ember Cay' },
  { x: 900, z: -2600, r: 1900, h: 780, name: 'Mount Ember', volcano: true },
  { x: -2600, z: -1200, r: 1300, h: 210, name: 'Lantern Cay' },
  { x: 2800, z: -600, r: 1200, h: 260, name: 'Windward Ridge' },
  { x: -1800, z: 2200, r: 1400, h: 190, name: 'Kite Gorge Isle' },
  { x: 2400, z: 2400, r: 1100, h: 150, name: 'Ashford Isle' },
  { x: -600, z: -3800, r: 1000, h: 170, name: 'Far Lantern' },
  { x: 3600, z: -3000, r: 900, h: 140, name: 'Serum Rock' },
];

export function terrainHeight(x, z) {
  let h = -26; // sea floor
  for (const isl of ISLANDS) {
    const d = dist2d(x, z, isl.x, isl.z) / isl.r;
    if (d >= 1.35) continue;
    const cone = Math.pow(Math.max(0, 1 - d), isl.volcano ? 1.35 : 1.8);
    let lift = cone * isl.h;
    if (isl.volcano) {
      const crater = Math.exp(-Math.pow(d / 0.16, 2));
      lift -= crater * 150; // caldera bowl
    }
    const detail = (fbm(x / 520, z / 520, 4, 11) - 0.5) * 90 * Math.min(1, cone * 2.2);
    h = Math.max(h, -14 + lift + detail);
  }
  // Canyon carved through Kite Gorge Isle: a winding low corridor.
  const canyonCenter = -1800 + Math.sin((z - 2200) / 620) * 420;
  const canyonD = Math.abs(x - canyonCenter);
  if (z > 900 && z < 3600 && canyonD < 340) {
    const carve = 1 - canyonD / 340;
    h = Math.min(h, h * (1 - carve * 0.82) + 6 * carve);
  }
  // Flatten the airfield plateau around the runway.
  const rw = WORLD.runway;
  const rd = Math.max(Math.abs(x - rw.x) / 420, Math.abs(z - rw.z) / 760);
  if (rd < 1.6) {
    const t = clamp(1.6 - rd, 0, 1);
    h = h * (1 - t) + 14 * t;
  }
  return h;
}
export const isWater = (x, z) => terrainHeight(x, z) < 1.5;

export function surfaceColor(h, slope, x, z) {
  if (h < 1.5) return null; // sea drawn separately
  if (h < 9) return '#e8c98a'; // sand
  if (h > 520) return slope > 0.55 ? '#4a3a44' : '#6e5560'; // ash rock
  if (h > 330) return '#5b4a52';
  const n = fbm(x / 300, z / 300, 3, 23);
  if (n > 0.62) return '#2c633e';
  if (h > 170) return '#356b45';
  return n > 0.45 ? '#3f7a4a' : '#4c8a52';
}

// Dense placed props: every screenshot quadrant carries several.
export function buildProps(seed = 1) {
  const rng = mulberry32(seed * 7919 + 13);
  const props = [];
  const kinds = ['palm', 'pine', 'house', 'lantern', 'rock'];
  for (const isl of ISLANDS) {
    const n = isl.volcano ? 90 : 130;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * isl.r * 0.92;
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
      const h = terrainHeight(x, z);
      if (h < 4 || h > 480) continue;
      if (Math.abs(x) < 260 && Math.abs(z) < 620) continue; // keep runway clear
      const kind = h > 240 ? (rng() < 0.6 ? 'pine' : 'rock')
        : kinds[Math.floor(rng() * kinds.length)];
      props.push({ kind, x, z, h, s: 0.55 + rng() * 0.55, rot: rng() * Math.PI * 2, lit: rng() < 0.5 });
    }
  }
  // Named landmarks the sorties reference.
  props.push({ kind: 'lighthouse', x: -2450, z: -2050, h: terrainHeight(-2450, -2050), s: 1.6, rot: 0, lit: true });
  props.push({ kind: 'lighthouse', x: 1250, z: 1150, h: terrainHeight(1250, 1150), s: 1.4, rot: 0, lit: true });
  props.push({ kind: 'hangar', x: 400, z: -320, h: 14, s: 1.1, rot: 0, lit: true });
  props.push({ kind: 'tower', x: -430, z: -140, h: 14, s: 0.95, rot: 0, lit: true });
  for (let i = 0; i < 6; i++) { // wind farm on Windward Ridge
    const x = 2450 + i * 190, z = -950 + Math.sin(i * 1.7) * 260;
    props.push({ kind: 'turbine', x, z, h: terrainHeight(x, z), s: 1.5, rot: i, lit: true });
  }
  for (let i = 0; i < 14; i++) { // boats + lantern buoys on the lagoon
    const x = -1600 + rng() * 3400, z = -900 + rng() * 2200;
    if (!isWater(x, z)) continue;
    props.push({ kind: rng() < 0.55 ? 'boat' : 'buoy', x, z, h: 0, s: 0.9 + rng(), rot: rng() * 6.28, lit: true });
  }
  for (let i = 0; i < 26; i++) { // birds circling the caldera
    const a = (i / 26) * Math.PI * 2;
    props.push({ kind: 'bird', x: 900 + Math.cos(a) * (520 + (i % 5) * 90), z: -2600 + Math.sin(a) * 620, h: 640 + (i % 7) * 26, s: 1, rot: a, lit: false });
  }
  return props;
}

// Objective placement per sortie stage: a readable route over landmarks.
const ROUTES = [
  [[-700, -500, 240], [300, -1100, 300], [1200, -900, 260], [700, 100, 200]],
  [[-1500, -700, 180], [-2300, -1300, 170], [-2900, -700, 190]],
  [[500, -1700, 520], [900, -2600, 760]],
  [[-1700, -300, 150], [-2500, 500, 140]],
  [[-1800, 1200, 150], [-1500, 1900, 140], [-2100, 2600, 150], [-1600, 3300, 170], [-2300, 2700, 160], [-1800, 1800, 150]],
  [[2450, -950, 420], [2830, -800, 430], [3210, -1000, 420], [3400, -600, 400]],
  [[-1200, -1600, 260], [-2450, -2050, 300], [-1600, -2600, 280], [-500, -2100, 240], [300, -1200, 220]],
  [[2900, -2400, 260], [3600, -3000, 240], [2700, -3300, 300]],
  [[-600, -800, 300], [400, -1800, 560], [900, -2600, 800], [1500, -1900, 520], [2200, -700, 380], [1400, 500, 300], [500, 900, 240]],
];
export function stageObjectives(sortie, stageIndex) {
  const stage = sortie.stages[stageIndex];
  const route = ROUTES[(sortie.id - 1) % ROUTES.length];
  if (stage.kind === OBJ.LAND) {
    return [{ kind: OBJ.LAND, x: WORLD.runway.x, z: WORLD.runway.z, y: 16, r: 260, label: 'Runway 09' }];
  }
  if (stage.kind === OBJ.CLIMB) {
    return [{ kind: OBJ.CLIMB, x: route[0][0], z: route[0][1], y: 820, r: 700, label: 'Climb to 820 m' }];
  }
  const count = stage.count || route.length;
  const out = [];
  for (let i = 0; i < count; i++) {
    const p = route[(i + stageIndex * 2) % route.length];
    const jitter = ((sortie.id * 37 + i * 61) % 160) - 80;
    out.push({
      kind: stage.kind, x: p[0] + jitter, z: p[1] + jitter * 0.6, y: p[2],
      r: stage.kind === OBJ.RING ? 95 : 240,
      label: `${stage.kind === OBJ.RING ? 'Ring' : stage.kind === OBJ.DROP ? 'Drop zone' : stage.kind === OBJ.PHOTO ? 'Turbine' : 'Raft'} ${i + 1}/${count}`,
    });
  }
  return out;
}

// Thermal columns over sun-warmed slopes: real free lift the pilot can
// hunt to climb without burning fuel (and the autopilot feels it too).
export const THERMALS = [
  { x: 900, z: -2600, r: 620, lift: 7.5, name: 'Caldera thermal' },
  { x: 2800, z: -600, r: 520, lift: 5.5, name: 'Windward thermal' },
  { x: -1800, z: 2200, r: 480, lift: 5, name: 'Gorge thermal' },
  { x: -2600, z: -1200, r: 460, lift: 4.5, name: 'Lantern thermal' },
  { x: 2400, z: 2400, r: 440, lift: 4.5, name: 'Ashford thermal' },
];
export function thermalAt(x, z, y = 0) {
  let best = null;
  for (const th of THERMALS) {
    const d = dist2d(x, z, th.x, th.z);
    if (d >= th.r || y > 1150) continue;
    const lift = th.lift * (1 - d / th.r) * clamp(1.15 - y / 1400, 0.25, 1);
    if (!best || lift > best.lift) best = { lift, name: th.name };
  }
  return best;
}

// Weather at a point: base wind + storm-front cells that drift slowly.
export function weatherAt(x, z, t, sortieWind = 6) {
  let windX = sortieWind * 0.7, windZ = sortieWind * 0.35, rain = 0, turb = 0.08, front = null;
  for (const f of STORM_FRONTS) {
    const fx = f.x + Math.sin(t / 240 + f.r) * 260;
    const fz = f.z + Math.cos(t / 300 + f.r) * 220;
    const d = dist2d(x, z, fx, fz);
    if (d < f.r) {
      const k = 1 - d / f.r;
      windX += f.wind * k; windZ -= f.wind * 0.45 * k;
      rain = Math.max(rain, f.rain * k);
      turb = Math.max(turb, f.turb * k);
      if (k > 0.25) front = f.name;
    }
  }
  return { windX, windZ, windSpeed: Math.hypot(windX, windZ), rain, turb, front };
}
export { STORM_FRONTS };
