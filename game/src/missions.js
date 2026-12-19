// Sortie engine: objective legs, combo rings, drops, photos, rescues,
// graded landings, scrip, refits, feats and the saved campaign.
import { SORTIES, REFITS, FEATS, OBJ, SAVE_KEY } from './config.js';
import { stageObjectives } from './world.js';
import { gradeLanding, totalDamage } from './aircraft.js';
import { clamp, dist2d } from './random.js';

export function newCampaign() {
  return { unlocked: 1, scrip: 450, refits: [], feats: [], best: {}, stars: {}, sortiesDone: 0 };
}
export function loadCampaign(storage) {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (raw) return { ...newCampaign(), ...JSON.parse(raw) };
  } catch { /* fresh campaign */ }
  return newCampaign();
}
export function saveCampaign(storage, campaign) {
  try { storage?.setItem(SAVE_KEY, JSON.stringify(campaign)); } catch { /* private mode */ }
}
export function statsFromRefits(campaign, baseStats) {
  const stats = baseStats();
  for (const id of campaign.refits) REFITS.find(r => r.id === id)?.apply(stats);
  return stats;
}
export function buyRefit(campaign, id) {
  const refit = REFITS.find(r => r.id === id);
  if (!refit || campaign.refits.includes(id) || campaign.scrip < refit.cost) return false;
  campaign.scrip -= refit.cost; campaign.refits.push(id);
  if (campaign.refits.length >= 6) awardFeat(campaign, 'Refit Collector');
  return true;
}
export function awardFeat(campaign, name, events) {
  const feat = FEATS.find(f => f.name === name);
  if (!feat || campaign.feats.includes(feat.id)) return false;
  campaign.feats.push(feat.id);
  events?.push({ type: 'feat', text: `FEAT: ${name} (${campaign.feats.length}/24)` });
  return true;
}

export function startSortie(sortieId, campaign = null) {
  const sortie = SORTIES.find(s => s.id === sortieId) || SORTIES[0];
  return {
    sortie, stageIndex: 0, objectives: stageObjectives(sortie, 0), objectiveIndex: 0,
    score: 0, combo: 0, bestCombo: 0, elapsed: 0, stageElapsed: 0,
    done: false, failed: false, events: [], drops: [], landing: null, ghostPar: sortie.stages.reduce((s, x) => s + x.par, 0),
    missedDrops: 0, dropCooldown: 0, climbHintIn: 0,
    featsBefore: campaign ? [...campaign.feats] : null, newFeats: [], result: null,
  };
}

// Drop gate: a crate only counts inside the drop radius AND at a sane
// release altitude near the marked height. Outside either, the crate is
// wasted, the objective stays open and the player is told why.
export function dropGate(a, obj, stats) {
  const d = dist2d(a.x, a.z, obj.x, obj.z);
  const altErr = a.y - obj.y;
  const inRadius = d <= stats.dropRadius;
  const inAltitude = a.y >= 55 && a.y <= 460 && Math.abs(altErr) <= 190;
  return { ok: inRadius && inAltitude, d: Math.round(d), inRadius, inAltitude, altErr: Math.round(altErr) };
}
// Climb gate: summit altitude only counts over the marked gate, not
// anywhere on the map.
export function climbGate(a, obj) {
  const d = dist2d(a.x, a.z, obj.x, obj.z);
  return { ok: a.y >= obj.y && d <= obj.r, d: Math.round(d), highEnough: a.y >= obj.y, inGate: d <= obj.r };
}
// 1-3 stars from score, par time and a clean airframe.
export function starRating(run, damage = 0) {
  if (!run.done) return 0;
  let stars = 1;
  if (run.elapsed <= run.ghostPar) stars++;
  if (run.score >= 1700 + run.sortie.id * 320 && damage < 60) stars++;
  return stars;
}
export const currentObjective = run => run.objectives[run.objectiveIndex] || null;
export const stageLabel = run => `Stage ${(run.sortie.id - 1) * 2 + run.stageIndex + 1}/18`;

function completeObjective(run, campaign, stats, points, text, a = null) {
  run.score += Math.round(points);
  run.events.push({ type: 'score', text, points: Math.round(points) });
  run.objectiveIndex++;
  if (run.objectiveIndex >= run.objectives.length) {
    const stage = run.sortie.stages[run.stageIndex];
    const parBonus = Math.max(0, Math.round((stage.par - run.stageElapsed) * 4));
    if (parBonus > 0) { run.score += parBonus; run.events.push({ type: 'score', text: `Par bonus +${parBonus}`, points: parBonus }); }
    if (run.stageElapsed < stage.par) awardFeat(campaign, 'Par Breaker', run.events);
    run.stageIndex++; run.stageElapsed = 0; run.objectiveIndex = 0;
    if (run.stageIndex >= run.sortie.stages.length) finishSortie(run, campaign, a);
    else run.objectives = stageObjectives(run.sortie, run.stageIndex);
  }
}
function finishSortie(run, campaign, a = null) {
  run.done = true;
  // Fuel bonus is real score: what is left in the tank pays out.
  run.fuelLeft = a ? Math.max(0, Math.round(a.fuel)) : 0;
  run.fuelBonus = run.fuelLeft * 3;
  if (run.fuelBonus > 0) {
    run.score += run.fuelBonus;
    run.events.push({ type: 'score', text: `Fuel bonus +${run.fuelBonus}`, points: run.fuelBonus });
  }
  if (run.fuelLeft >= 45) awardFeat(campaign, 'Fuel Miser', run.events);
  const scrip = 220 + run.sortie.id * 60 + Math.round(run.score / 12);
  run.scripEarned = scrip;
  campaign.scrip += scrip;
  campaign.sortiesDone++;
  campaign.unlocked = Math.min(9, Math.max(campaign.unlocked, run.sortie.id + 1));
  const prev = campaign.best[run.sortie.id] || 0;
  campaign.best[run.sortie.id] = Math.max(prev, run.score);
  if (run.sortie.id === 9) { awardFeat(campaign, 'Full Campaign', run.events); awardFeat(campaign, 'Ember Crowned', run.events); }
  campaign.stars = campaign.stars || {};
  campaign.stars[run.sortie.id] = Math.max(campaign.stars[run.sortie.id] || 0, starRating(run, a ? totalDamage(a) : 0));
  run.newFeats = campaign.feats.filter(id => !(run.featsBefore || []).includes(id))
    .map(id => FEATS.find(f => f.id === id)?.name).filter(Boolean);
  const cargo = run.drops.filter(d => d.counted);
  run.result = {
    stars: starRating(run, a ? totalDamage(a) : 0),
    score: run.score, elapsed: Math.round(run.elapsed), par: run.ghostPar,
    parDelta: Math.round(run.ghostPar - run.elapsed),
    fuelLeft: run.fuelLeft, fuelBonus: run.fuelBonus, scrip,
    cargoDelivered: cargo.length,
    cargoAccuracy: cargo.length ? Math.round(cargo.reduce((sum, d) => sum + d.accuracy, 0) / cargo.length * 100) : null,
    missedDrops: run.missedDrops, bestCombo: Math.max(1, run.bestCombo),
    landing: run.landing, newFeats: run.newFeats,
  };
  run.events.push({ type: 'done', text: `SORTIE COMPLETE +${scrip} scrip` });
}

// Advance objectives against the aircraft; returns events for popups/sound.
export function stepMission(run, a, campaign, stats, dt, actions = {}) {
  run.events = [];
  if (run.done || run.failed) return run.events;
  run.elapsed += dt; run.stageElapsed += dt;
  run.dropCooldown = Math.max(0, run.dropCooldown - dt);
  run.climbHintIn = Math.max(0, run.climbHintIn - dt);
  if (run.featsBefore === null) run.featsBefore = [...campaign.feats];
  if (a.crashed || totalDamage(a) >= 260) {
    run.failed = true;
    run.events.push({ type: 'fail', text: 'AIRCRAFT DOWN — sortie failed' });
    return run.events;
  }
  const obj = currentObjective(run);
  if (!obj) return run.events;
  const d = dist2d(a.x, a.z, obj.x, obj.z);
  const dy = Math.abs(a.y - obj.y);

  if (obj.kind === OBJ.RING && d < obj.r && dy < 85) {
    run.combo = Math.min(5, run.combo + 1);
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    const pts = 250 * run.combo * stats.ringBonus;
    awardFeat(campaign, 'First Ring', run.events);
    if (run.combo >= 3) awardFeat(campaign, 'Combo x3', run.events);
    if (run.combo >= 5) awardFeat(campaign, 'Combo x5', run.events);
    if (a.y > 700) awardFeat(campaign, 'High Crown', run.events);
    if (a.y < 90) awardFeat(campaign, 'Low Pass', run.events);
    completeObjective(run, campaign, stats, pts, `RING x${run.combo} +${Math.round(pts)}`, a);
  } else if (obj.kind === OBJ.DROP && actions.drop && run.dropCooldown <= 0) {
    const gate = dropGate(a, obj, stats);
    run.dropCooldown = 1.6;
    if (!gate.ok) {
      run.missedDrops++;
      run.drops.push({ x: a.x, z: a.z, y: a.y, vy: 0, accuracy: 0, counted: false });
      const why = !gate.inRadius
        ? `${gate.d} m out (need < ${Math.round(stats.dropRadius)} m)`
        : gate.altErr > 0 ? 'too high to drop' : 'too low to drop';
      run.events.push({ type: 'warn', text: `DROP MISSED — ${why}; circle back` });
    } else {
      const accuracy = clamp(1 - d / (stats.dropRadius * 2.2), 0, 1);
      const pts = 120 + accuracy * 380;
      run.drops.push({ x: a.x, z: a.z, y: a.y, vy: 0, accuracy, counted: true });
      if (accuracy > 0.85) awardFeat(campaign, 'Bullseye Drop', run.events);
      awardFeat(campaign, 'Drop Ace', run.events);
      completeObjective(run, campaign, stats, pts, `DROP ${Math.round(accuracy * 100)}% +${Math.round(pts)}`, a);
    }
  } else if ((obj.kind === OBJ.PHOTO || obj.kind === OBJ.RESCUE) && d < obj.r && dy < 260) {
    awardFeat(campaign, obj.kind === OBJ.PHOTO ? 'Photo Pro' : 'Rescue Hero', run.events);
    completeObjective(run, campaign, stats, 300, `${obj.kind === OBJ.PHOTO ? 'PHOTO' : 'RAFT SPOTTED'} +300`, a);
  } else if (obj.kind === OBJ.CLIMB) {
    const gate = climbGate(a, obj);
    if (gate.ok) {
      awardFeat(campaign, 'Volcano Kiss', run.events);
      completeObjective(run, campaign, stats, 350, 'SUMMIT GATE +350', a);
    } else if (gate.highEnough && !gate.inGate && run.climbHintIn <= 0) {
      run.climbHintIn = 4;
      run.events.push({ type: 'warn', text: `HIGH ENOUGH — summit gate ${gate.d} m away` });
    }
  } else if (obj.kind === OBJ.LAND && a.onGround && Math.abs(a.x) < 90 && Math.abs(a.z) < 540 && a.speed < 30) {
    run.landing = gradeLanding({ ...a, vy: run.lastSink ?? a.vy });
    if (run.landing.grade === 'PERFECT') awardFeat(campaign, 'Perfect Landing', run.events);
    if (run.landing.grade === 'GREASED' || run.landing.grade === 'PERFECT') awardFeat(campaign, 'Greased It', run.events);
    if (a.fuel <= 1) awardFeat(campaign, 'Deadstick Landing', run.events);
    if (totalDamage(a) === 0) awardFeat(campaign, 'No Damage Sortie', run.events);
    completeObjective(run, campaign, stats, 200 + run.landing.score, `LANDING ${run.landing.grade} +${200 + run.landing.score}`, a);
  }
  if (a.weather?.front) awardFeat(campaign, 'Storm Rider', run.events);
  if (a.weather && a.weather.windSpeed > 16) awardFeat(campaign, 'Crosswind Master', run.events);
  run.lastSink = a.vy;
  for (const drop of run.drops) { drop.y -= 42 * dt; drop.vy -= dt; }
  run.drops = run.drops.filter(drop => drop.y > 0);
  return run.events;
}
