// Deterministic staged scenes for screenshots:
// ?shot=cover|cockpit|storm|landing|map|result
// Each stages the real game state (aircraft, sortie, combo, weather,
// campaign, results) and freezes it, so screenshots are honest renders
// of the game's own code. Final dossier four: cover, cockpit, map, result.
export const SHOTS = {
  cover: {
    sortie: 9, stage: 0, objective: 2, view: 'chase', poster: true,
    plane: { x: 745, y: 725, z: -2204, heading: 0.47, pitch: 0.08, roll: -0.34, speed: 88, throttle: 0.86 },
    combo: 4, score: 3750, elapsed: 64,
  },
  cockpit: {
    sortie: 7, stage: 1, objective: 0, view: 'cockpit',
    plane: { x: 60, y: 150, z: 980, heading: 0, pitch: -0.05, roll: 0.05, speed: 58, throttle: 0.5 },
    combo: 3, score: 2900, elapsed: 118,
  },
  storm: {
    sortie: 8, stage: 0, objective: 1, view: 'chase',
    plane: { x: 3120, y: 265, z: -2680, heading: 0.9, pitch: 0.06, roll: 0.38, speed: 82, throttle: 0.92 },
    combo: 5, score: 5100, elapsed: 87,
  },
  landing: {
    sortie: 1, stage: 1, objective: 0, view: 'chase',
    plane: { x: 26, y: 64, z: 640, heading: 0, pitch: -0.04, roll: -0.08, speed: 54, throttle: 0.42 },
    combo: 4, score: 1980, elapsed: 132,
  },
  // Campaign chart mid-campaign: 5 sorties done with stars, 6 selected,
  // 7-9 locked, 5 of 12 refits fitted, 11 of 24 feats earned.
  map: {
    sortie: 6, stage: 0, objective: 0, view: 'chase', screen: 'map', selected: 6,
    plane: { x: 0, y: 320, z: 900, heading: 0, pitch: 0, roll: 0, speed: 70, throttle: 0.7 },
    combo: 0, score: 0, elapsed: 0,
    campaign: {
      unlocked: 6, scrip: 860, sortiesDone: 5,
      refits: ['engine', 'tank', 'gyro', 'cargo', 'lamp'],
      feats: [0, 1, 2, 5, 6, 7, 9, 11, 13, 18, 19],
      best: { 1: 2928, 2: 4175, 3: 3410, 4: 3680, 5: 6209 },
      stars: { 1: 2, 2: 3, 3: 2, 4: 2, 5: 3 },
    },
  },
  // Results screen after Lantern Ferry: 3 stars, cargo 3/3 at 91%,
  // 24 s under par, fuel bonus paid, two new feats.
  result: {
    sortie: 2, stage: 1, objective: 0, view: 'chase', screen: 'result', selected: 2,
    plane: { x: -1900, y: 215, z: -850, heading: 0.45, pitch: 0.02, roll: -0.12, speed: 72, throttle: 0.66, fuel: 41 },
    combo: 4, score: 4175, elapsed: 176,
    campaign: {
      unlocked: 3, scrip: 1548, sortiesDone: 2,
      refits: ['engine', 'tank', 'cargo'],
      feats: [0, 1, 5, 6, 7, 9, 13, 18, 19],
      best: { 1: 2928, 2: 4175 },
      stars: { 1: 2, 2: 3 },
    },
    result: {
      stars: 3, score: 4175, elapsed: 176, par: 200, parDelta: 24,
      fuelLeft: 41, fuelBonus: 123, scrip: 688,
      cargoDelivered: 3, cargoAccuracy: 91, missedDrops: 0,
      bestCombo: 4, landing: null, newFeats: ['Drop Ace', 'Bullseye Drop'],
    },
    scripEarned: 688,
  },
};
export function shotFromUrl(search) {
  const name = new URLSearchParams(search).get('shot');
  return name && SHOTS[name] ? { name, ...SHOTS[name] } : null;
}
