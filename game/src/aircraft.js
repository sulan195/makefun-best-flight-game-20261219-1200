// Flight model: throttle/energy, stall, wind + turbulence, fuel burn,
// per-surface damage (wing/engine/gear/hull) and graded landings.
import { clamp, angleWrap } from './random.js';
import { terrainHeight, weatherAt, thermalAt } from './world.js';

export function baseStats() {
  return {
    thrust: 1, climb: 1, fuelCap: 100, wingArmor: 1, gearArmor: 1,
    stallSpeed: 34, turbResist: 1, nightBonus: 1, dropRadius: 240,
    radio: false, waterSafe: false, ringBonus: 1,
  };
}
export function newAircraft(stats) {
  return {
    x: 0, y: 210, z: 1500, heading: 0, pitch: 0, roll: 0,
    speed: 68, vy: 0, throttle: 0.72, fuel: stats.fuelCap,
    gearDown: true, flaps: 0, onGround: false, crashed: false,
    damage: { wing: 0, engine: 0, gear: 0, hull: 0 },
    stall: false, shake: 0, propAngle: 0, gust: 0,
  };
}
export const headingDeg = a => ((Math.round(a.heading * 180 / Math.PI) % 360) + 360) % 360;
export const speedKnots = a => Math.round(a.speed * 1.94);
export const altitudeFt = a => Math.max(0, Math.round(a.y * 3.28));

export function stepAircraft(a, input, dt, t, stats, sortieWind) {
  const wx = weatherAt(a.x, a.z, t, sortieWind);
  a.weather = wx;
  a.propAngle += dt * (6 + a.throttle * 46);
  if (a.crashed) { a.speed = Math.max(0, a.speed - 30 * dt); return a; }

  a.throttle = clamp(a.throttle + (input.throttle || 0) * dt * 0.55, 0, 1);
  const engineHealth = 1 - a.damage.engine / 140;
  const targetSpeed = (16 + a.throttle * 92) * stats.thrust * engineHealth
    - Math.sin(a.pitch) * 26 - a.flaps * 9 - (a.gearDown ? 4 : 0);
  a.speed += (targetSpeed - a.speed) * Math.min(1, dt * 0.55);

  const authority = clamp(a.speed / 55, 0.25, 1.15) * (1 - a.damage.wing / 220);
  a.roll += ((input.roll || 0) * 0.95 - a.roll) * Math.min(1, dt * 3.2);
  a.heading += (Math.sin(a.roll) * 0.62 * authority + (input.rudder || 0) * 0.22) * dt;
  const pitchTarget = (input.pitch || 0) * 0.52;
  a.pitch += (pitchTarget - a.pitch) * Math.min(1, dt * 2.6);

  a.stall = a.speed < stats.stallSpeed && !a.onGround;
  const lift = a.stall ? -14 : Math.sin(a.pitch) * a.speed * 0.62 * stats.climb;
  const sink = a.flaps ? -1.2 : -3.4;
  // Turbulence is a real force, halved by the brass gyro refit.
  a.gust = Math.sin(t * 2.7 + a.x * 0.01) * wx.turb * 7 * stats.turbResist;
  // Thermal columns: huntable free lift, strongest over the caldera.
  a.thermal = a.onGround ? null : thermalAt(a.x, a.z, a.y);
  const thermalLift = a.thermal ? a.thermal.lift : 0;
  a.vy += ((lift + sink + a.gust + thermalLift) - a.vy) * Math.min(1, dt * 1.8);

  const fx = Math.sin(a.heading), fz = -Math.cos(a.heading);
  a.x += (fx * a.speed + wx.windX) * dt;
  a.z += (fz * a.speed + wx.windZ) * dt;
  a.y += a.vy * dt;
  a.y = Math.min(a.y, 1250);
  a.fuel = Math.max(0, a.fuel - dt * (0.16 + a.throttle * 0.5));
  if (a.fuel <= 0) a.throttle = Math.max(0, a.throttle - dt * 0.4);
  a.shake = Math.max(wx.turb * 0.7, a.stall ? 0.8 : 0, a.shake - dt * 2);

  const ground = terrainHeight(a.x, a.z);
  const floor = Math.max(ground, 2) + 7;
  const touchdown = a.y <= floor && !a.onGround;
  a.onGround = false;
  if (a.y <= floor) {
    a.y = floor;
    const overRunway = Math.abs(a.x) < 70 && Math.abs(a.z) < 520;
    const water = ground < 1.5;
    if (touchdown && (a.vy < -13 || a.speed > 105 || Math.abs(a.roll) > 0.55)) {
      applyDamage(a, 'hull', 55, stats); applyDamage(a, 'wing', 35, stats);
      a.crashed = totalDamage(a) > 120;
    } else if (touchdown && water && !stats.waterSafe && a.speed > 42) {
      applyDamage(a, 'hull', 26, stats);
    } else if (touchdown && !overRunway && ground > 60 && a.speed > 55) {
      applyDamage(a, 'gear', 22, stats);
    }
    if (touchdown && a.vy < -7) applyDamage(a, 'gear', (-a.vy - 7) * 2.4, stats);
    a.vy = 0; a.onGround = true;
    a.speed = Math.max(0, a.speed - dt * (input.brake ? 34 : 9));
    a.pitch *= 0.8; a.roll *= 0.8;
  }
  return a;
}
export function applyDamage(a, surface, amount, stats) {
  const armor = surface === 'wing' ? stats.wingArmor : surface === 'gear' ? stats.gearArmor : 1;
  a.damage[surface] = clamp(a.damage[surface] + amount * armor, 0, 100);
  a.shake = Math.max(a.shake, 0.9);
}
export const totalDamage = a => Object.values(a.damage).reduce((s, v) => s + v, 0);

// Landing grade from centerline, sink, speed and heading alignment.
export function gradeLanding(a) {
  const centerline = Math.abs(a.x);
  const align = Math.abs(angleWrap(a.heading));
  const sink = Math.abs(Math.min(0, a.vy));
  let score = 400 - centerline * 2.2 - sink * 26 - Math.max(0, a.speed - 52) * 3 - align * 160;
  score = Math.round(clamp(score, 0, 400));
  const grade = score >= 360 ? 'PERFECT' : score >= 290 ? 'GREASED' : score >= 200 ? 'FIRM' : score >= 100 ? 'ROUGH' : 'HARD';
  return { score, grade, centerline: Math.round(centerline), sink: sink.toFixed(1) };
}
