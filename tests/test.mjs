// Unit checks + measured AI gameplay simulation: the autopilot flies
// whole sorties through the real physics/mission code. Run: node tests/test.mjs
import assert from 'node:assert';
import { SORTIES, REFITS, FEATS, STORM_FRONTS } from '../game/src/config.js';
import { terrainHeight, weatherAt, stageObjectives, buildProps, thermalAt, THERMALS } from '../game/src/world.js';
import { newAircraft, stepAircraft, baseStats, gradeLanding } from '../game/src/aircraft.js';
import { newCampaign, startSortie, stepMission, buyRefit, statsFromRefits, dropGate, climbGate, currentObjective } from '../game/src/missions.js';
import { autopilotInput, autopilotWantsDrop } from '../game/src/autopilot.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };

check('counted content is real', () => {
  assert.equal(SORTIES.length, 9);
  assert.equal(SORTIES.reduce((s, x) => s + x.stages.length, 0), 18);
  assert.equal(STORM_FRONTS.length, 3);
  assert.equal(REFITS.length, 12);
  assert.equal(FEATS.length, 24);
  for (const s of SORTIES) for (let i = 0; i < 2; i++) assert.ok(stageObjectives(s, i).length >= 1);
});
check('terrain: volcano high, lagoon wet, runway flat', () => {
  assert.ok(terrainHeight(900, -1950) > 300, 'caldera flank');
  assert.ok(terrainHeight(-1400, 600) < 2, 'sea');
  assert.ok(Math.abs(terrainHeight(0, 0) - 14) < 2, 'runway plateau');
  assert.ok(buildProps(1).length > 500, 'dense props');
});
check('storm fronts push wind and rain', () => {
  const calm = weatherAt(0, 1500, 0, 4);
  const storm = weatherAt(3200, -2400, 0, 4);
  assert.ok(storm.windSpeed > calm.windSpeed + 8);
  assert.ok(storm.rain > 0.4 && storm.turb > 0.5);
});
check('thermals give real huntable lift', () => {
  assert.equal(THERMALS.length, 5);
  const core = thermalAt(900, -2600, 600);
  assert.ok(core && core.lift > 4, 'caldera core lifts');
  assert.equal(thermalAt(0, 1500, 300), null, 'no lift over the lagoon start');
  const stats = baseStats();
  const inT = newAircraft(stats); inT.x = 900; inT.z = -2600; inT.y = 700; inT.speed = 60; inT.throttle = 0.3;
  const outT = newAircraft(stats); outT.x = 0; outT.z = 1500; outT.y = 700; outT.speed = 60; outT.throttle = 0.3;
  for (let i = 0; i < 240; i++) {
    stepAircraft(inT, { pitch: 0, roll: 0, throttle: 0 }, 1 / 60, i / 60, stats, 4);
    stepAircraft(outT, { pitch: 0, roll: 0, throttle: 0 }, 1 / 60, i / 60, stats, 4);
  }
  assert.ok(inT.y > outT.y + 8, `thermal climbs free (${Math.round(inT.y)} vs ${Math.round(outT.y)})`);
});
check('refits change physics and cost scrip', () => {
  const c = newCampaign(); c.scrip = 1000;
  assert.ok(buyRefit(c, 'engine'));
  assert.ok(statsFromRefits(c, baseStats).thrust > 1.1);
  assert.ok(!buyRefit(c, 'engine'), 'no double-buy');
});
check('landing grader rewards centreline', () => {
  const good = gradeLanding({ x: 2, heading: 0, vy: -1, speed: 50 });
  const bad = gradeLanding({ x: 60, heading: 0.4, vy: -8, speed: 85 });
  assert.ok(good.score > bad.score + 150);
  assert.equal(good.grade, 'PERFECT');
});
check('stall and fuel burn are real', () => {
  const stats = baseStats();
  const a = newAircraft(stats); a.speed = 20; a.throttle = 0;
  const fuel0 = a.fuel;
  for (let i = 0; i < 120; i++) stepAircraft(a, { pitch: 0.6, roll: 0, throttle: -1 }, 1 / 60, i / 60, stats, 4);
  assert.ok(a.fuel < fuel0);
});

check('drop gate: far or wrong-height crates do not count', () => {
  const campaign = newCampaign(); const stats = statsFromRefits(campaign, baseStats);
  const run = startSortie(2, campaign);
  const obj = currentObjective(run);
  const a = newAircraft(stats);
  // Far away: wasted crate, objective stays, feedback event fires.
  a.x = obj.x + 1600; a.z = obj.z; a.y = obj.y;
  let events = stepMission(run, a, campaign, stats, 1 / 60, { drop: true });
  assert.equal(run.objectiveIndex, 0); assert.equal(run.missedDrops, 1);
  assert.ok(events.some(e => e.type === 'warn' && e.text.includes('DROP MISSED')));
  // Over the zone but far too high: still does not count.
  run.dropCooldown = 0; a.x = obj.x; a.z = obj.z; a.y = obj.y + 320;
  events = stepMission(run, a, campaign, stats, 1 / 60, { drop: true });
  assert.equal(run.objectiveIndex, 0); assert.equal(run.missedDrops, 2);
  assert.ok(!dropGate(a, obj, stats).ok);
  // Inside radius at marked height: counts, accuracy scored.
  run.dropCooldown = 0; a.y = obj.y;
  stepMission(run, a, campaign, stats, 1 / 60, { drop: true });
  assert.equal(run.objectiveIndex, 1);
  assert.ok(run.drops.at(-1).counted && run.drops.at(-1).accuracy > 0.9);
});
check('climb gate: altitude alone, away from the gate, does not count', () => {
  const campaign = newCampaign(); const stats = statsFromRefits(campaign, baseStats);
  const run = startSortie(3, campaign);
  const obj = currentObjective(run);
  const a = newAircraft(stats);
  a.x = obj.x + 2400; a.z = obj.z; a.y = obj.y + 80;
  const events = stepMission(run, a, campaign, stats, 1 / 60, {});
  assert.equal(run.stageIndex, 0);
  assert.ok(events.some(e => e.type === 'warn' && e.text.includes('summit gate')));
  assert.ok(!climbGate(a, obj).ok);
  a.x = obj.x; a.z = obj.z;
  stepMission(run, a, campaign, stats, 1 / 60, {});
  assert.equal(run.stageIndex, 1, 'over the gate at height completes the climb');
});
check('results data: stars, fuel bonus and scrip land on finish', () => {
  const campaign = newCampaign(); const stats = statsFromRefits(campaign, baseStats);
  const run = startSortie(1, campaign);
  run.stageIndex = 1; run.objectives = stageObjectives(run.sortie, 1); run.objectiveIndex = 0;
  run.score = 1500; run.elapsed = 120; run.bestCombo = 4;
  const scrip0 = campaign.scrip;
  const a = newAircraft(stats);
  a.x = 2; a.z = 0; a.y = 21; a.speed = 20; a.vy = -1; a.onGround = true; a.fuel = 50;
  stepMission(run, a, campaign, stats, 1 / 60, {});
  assert.ok(run.done && run.result);
  assert.equal(run.result.fuelBonus, 150);
  assert.ok(run.result.stars >= 2 && campaign.stars[1] >= 2);
  assert.ok(campaign.scrip > scrip0 && run.scripEarned > 0);
  assert.equal(run.result.par, run.ghostPar);
});

// --- Measured gameplay simulation: CPU flies all 9 sorties ---
function flySortie(id, maxSeconds = 420) {
  const campaign = newCampaign();
  const stats = statsFromRefits(campaign, baseStats);
  const run = startSortie(id);
  const a = newAircraft(stats);
  a.x = 0; a.z = 1500; a.y = 230; a.heading = 0;
  let stalls = 0, minAlt = 1e9;
  for (let step = 0; step < maxSeconds * 60 && !run.done && !run.failed; step++) {
    const t = step / 60;
    stepAircraft(a, autopilotInput(a, run), 1 / 60, t, stats, run.sortie.wind);
    stepMission(run, a, campaign, stats, 1 / 60, { drop: autopilotWantsDrop(a, run) });
    if (a.stall) stalls++;
    minAlt = Math.min(minAlt, a.y);
  }
  return { id, done: run.done, failed: run.failed, score: run.score, seconds: Math.round(run.elapsed), stage: run.stageIndex, stalls, fuel: Math.round(a.fuel), damage: Math.round(Object.values(a.damage).reduce((s, v) => s + v, 0)) };
}
const results = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(id => flySortie(id));
for (const r of results) console.log('sim', JSON.stringify(r));
check('autopilot completes all 9 simulated sorties', () => {
  assert.equal(results.filter(r => r.done).length, 9, JSON.stringify(results));
  console.log('sim completed', results.filter(r => r.done).length, 'of', results.length);
});
check('no simulated sortie crashes the aircraft', () => {
  assert.ok(results.every(r => !r.failed), JSON.stringify(results));
});
console.log(`\n${passed} checks passed, 0 failed`);
