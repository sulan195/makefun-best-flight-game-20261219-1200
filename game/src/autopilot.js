// Autopilot: flies the same input interface a player uses. Powers the
// measured gameplay simulation in tests/ and the attract-mode demo.
import { bearingTo } from './projection.js';
import { currentObjective } from './missions.js';
import { clamp } from './random.js';
import { OBJ } from './config.js';
import { terrainHeight } from './world.js';

export function autopilotInput(a, run) {
  const obj = currentObjective(run);
  if (!obj || run.done || run.failed) return { pitch: 0, roll: 0, rudder: 0, throttle: 0, brake: false };
  if (a.onGround) return { pitch: 0, roll: 0, rudder: 0, throttle: -1, brake: true };
  let tx = obj.x, tz = obj.z, ty = obj.y;
  if (obj.kind === OBJ.LAND) {
    // Circuit: downwind gate east, base gate south, then a glide slope
    // down Runway 09. Phase advances on proximity, never oscillates.
    if (a._landPhase === undefined) a._landPhase = a.z > 900 && Math.abs(a.x) < 500 ? 2 : 0;
    const gates = [[1100, 1300, 240], [0, 1650, 200], [0, -150, 24]];
    const gate = gates[a._landPhase];
    tx = gate[0]; tz = gate[1]; ty = gate[2];
    if (a._landPhase === 2) ty = 22 + Math.max(0, a.z) * 0.085;
    if (a._landPhase < 2 && Math.hypot(a.x - tx, a.z - tz) < 380) a._landPhase++;
  }
  if (obj.kind === OBJ.CLIMB) ty = obj.y + 30;
  // Terrain avoidance: sample ahead along heading, climb over ridges.
  if (obj.kind !== OBJ.LAND) {
    for (const ahead of [220, 480, 820]) {
      const gx = a.x + Math.sin(a.heading) * ahead;
      const gz = a.z - Math.cos(a.heading) * ahead;
      ty = Math.max(ty, terrainHeight(gx, gz) + 130);
    }
  }
  const bearing = bearingTo(a, tx, tz);
  const rollGain = obj.kind === OBJ.LAND && a._landPhase === 2 ? 0.85 : 1.5;
  const roll = clamp(bearing * rollGain, -1, 1);
  const altErr = ty - a.y;
  let pitch = clamp(altErr / 220 - a.vy / 90, -0.85, 0.85);
  if (a.speed < 52) pitch = Math.min(pitch, 0.08); // never stall the climb
  if (a.stall) pitch = -0.6;
  const wantSpeed = obj.kind === OBJ.LAND && a._landPhase === 2 ? 50 : obj.kind === OBJ.LAND ? 66 : 78;
  const throttle = a.speed < wantSpeed ? 0.7 : a.speed > wantSpeed + 16 ? -0.7 : 0;
  return { pitch, roll, rudder: clamp(bearing * 0.4, -0.5, 0.5), throttle, brake: a.onGround };
}
export function autopilotWantsDrop(a, run) {
  const obj = currentObjective(run);
  if (!obj || obj.kind !== OBJ.DROP) return false;
  // Respect the same gate the player faces: inside radius, sane height.
  return Math.hypot(a.x - obj.x, a.z - obj.z) < 150
    && a.y >= 55 && a.y <= 460 && Math.abs(a.y - obj.y) <= 150;
}
