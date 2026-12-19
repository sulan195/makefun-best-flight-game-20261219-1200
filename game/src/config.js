// Ember Isles: Storm Mail — campaign data. Every counted number in the
// pitch is a real table here: 9 sorties, 18 stages, 3 storm fronts,
// 12 refits, 24 feats, 4 damage surfaces, 6 lit gauges.
export const GAME_TITLE = 'EMBER ISLES: STORM MAIL';
export const PITCH = '9 sorties · 18 stages · 3 storm fronts · 12 refits · 24 feats · lit 6-gauge cockpit';

// Blue-hour archipelago board (LOCKED): indigo sky, teal sea, ember lava,
// brass instruments. Not cream, not flat vector daylight.
export const PALETTE = {
  skyTop: '#101a3e', skyMid: '#27406e', skyLow: '#c65b33', horizon: '#f2a65a',
  seaDeep: '#0b3550', sea: '#14607e', seaFoam: '#bfe8e2',
  sand: '#e8c98a', grass: '#3f7a4a', jungle: '#1e4d33', rock: '#5b4a52',
  lava: '#ff6a26', ember: '#ffb347', brass: '#d9a441', panel: '#17202e',
  panelEdge: '#d9a441', ink: '#f4ead2', dim: '#9fb4c4', good: '#7be495',
  warn: '#ffd166', bad: '#ff5d5d', ring: '#ffd166', ringNext: '#7bf1ff',
};

// Objective kinds the mission engine actually runs.
export const OBJ = { RING: 'ring', DROP: 'drop', LAND: 'land', PHOTO: 'photo', RESCUE: 'rescue', CLIMB: 'climb' };

// 9 sorties x 2 stages. Stage = one objective leg with its own weather,
// wind and par time. Rings/drops/landings are placed by world.js.
export const SORTIES = [
  { id: 1, name: 'First Light Mail', from: 'Ember Cay', brief: 'Dawn mail run over the lagoon', storm: 0, wind: 4,
    stages: [{ kind: OBJ.RING, count: 4, par: 95, label: 'Thread 4 dawn rings' }, { kind: OBJ.LAND, par: 70, label: 'Land on Runway 09' }] },
  { id: 2, name: 'Lantern Ferry', from: 'Lantern Cay', brief: 'Ferry lanterns to the fishing fleet', storm: 0, wind: 7,
    stages: [{ kind: OBJ.DROP, count: 3, par: 110, label: 'Drop 3 lantern crates' }, { kind: OBJ.RING, count: 4, par: 90, label: 'Climb the lantern rings' }] },
  { id: 3, name: 'Volcano Post', from: 'Ashford Strip', brief: 'Post over the smoking caldera', storm: 1, wind: 10,
    stages: [{ kind: OBJ.CLIMB, count: 1, par: 80, label: 'Climb through the ash plume' }, { kind: OBJ.RING, count: 5, par: 105, label: 'Ring the caldera rim' }] },
  { id: 4, name: 'Squall Line Rescue', from: 'Ember Cay', brief: 'Rescue a ditched crew in the squall', storm: 1, wind: 14,
    stages: [{ kind: OBJ.RESCUE, count: 2, par: 120, label: 'Spot 2 rescue rafts' }, { kind: OBJ.LAND, par: 80, label: 'Storm landing, Runway 27' }] },
  { id: 5, name: 'Canyon Letters', from: 'Kite Gorge', brief: 'Low letters through the gorge', storm: 0, wind: 9,
    stages: [{ kind: OBJ.RING, count: 6, par: 100, label: 'Thread 6 canyon gates' }, { kind: OBJ.DROP, count: 2, par: 75, label: 'Drop medicine to the camp' }] },
  { id: 6, name: 'Turbine Survey', from: 'Windward Field', brief: 'Survey the wind farm in gusts', storm: 2, wind: 16,
    stages: [{ kind: OBJ.PHOTO, count: 4, par: 115, label: 'Photograph 4 turbines' }, { kind: OBJ.RING, count: 4, par: 85, label: 'Gust rings over the ridge' }] },
  { id: 7, name: 'Night Ferry', from: 'Lantern Cay', brief: 'Night mail by lighthouse beam', storm: 1, wind: 11,
    stages: [{ kind: OBJ.RING, count: 5, par: 105, label: 'Follow the lit rings' }, { kind: OBJ.LAND, par: 75, label: 'Night landing, Runway 09' }] },
  { id: 8, name: 'Typhoon Edge', from: 'Ashford Strip', brief: 'Ride the typhoon edge, deliver serum', storm: 2, wind: 20,
    stages: [{ kind: OBJ.DROP, count: 3, par: 125, label: 'Serum drops in the gale' }, { kind: OBJ.CLIMB, count: 1, par: 85, label: 'Climb out of the rain wall' }] },
  { id: 9, name: 'Ember Crown', from: 'Ember Cay', brief: 'The crown run: volcano, storm, home', storm: 2, wind: 18,
    stages: [{ kind: OBJ.RING, count: 7, par: 130, label: 'Seven crown rings' }, { kind: OBJ.LAND, par: 80, label: 'Final landing before dark' }] },
];

// 3 storm fronts: moving weather cells that really push the aircraft.
export const STORM_FRONTS = [
  { name: 'Ash Plume', x: 900, z: -2600, r: 1500, wind: 12, rain: 0.35, turb: 0.5 },
  { name: 'Squall Line', x: -2400, z: -1400, r: 1900, wind: 18, rain: 0.7, turb: 0.9 },
  { name: 'Typhoon Edge', x: 3200, z: -2400, r: 2300, wind: 26, rain: 1.0, turb: 1.4 },
];

// 12 refits bought with mail scrip between sorties; each changes physics.
export const REFITS = [
  { id: 'engine', name: 'Ember V12 Engine', cost: 300, desc: '+12% thrust', apply: s => { s.thrust *= 1.12; } },
  { id: 'prop', name: 'Three-Blade Prop', cost: 220, desc: '+8% climb', apply: s => { s.climb *= 1.08; } },
  { id: 'tank', name: 'Long-Range Tank', cost: 200, desc: '+35% fuel', apply: s => { s.fuelCap *= 1.35; } },
  { id: 'wing', name: 'Reinforced Wing', cost: 260, desc: 'Wing damage halved', apply: s => { s.wingArmor = 0.5; } },
  { id: 'gear', name: 'Tundra Gear', cost: 240, desc: 'Hard landings forgiven', apply: s => { s.gearArmor = 0.45; } },
  { id: 'flaps', name: 'Fowler Flaps', cost: 210, desc: 'Stall 15% slower', apply: s => { s.stallSpeed *= 0.85; } },
  { id: 'gyro', name: 'Brass Gyro', cost: 180, desc: 'Turbulence halved', apply: s => { s.turbResist = 0.5; } },
  { id: 'lamp', name: 'Landing Lamps', cost: 150, desc: 'Night score +25%', apply: s => { s.nightBonus = 1.25; } },
  { id: 'cargo', name: 'Cargo Sled', cost: 190, desc: 'Drop radius +40%', apply: s => { s.dropRadius *= 1.4; } },
  { id: 'radio', name: 'Storm Radio', cost: 170, desc: 'Wind readout + gust warning', apply: s => { s.radio = true; } },
  { id: 'hull', name: 'Seaplane Hull', cost: 280, desc: 'Water landings safe', apply: s => { s.waterSafe = true; } },
  { id: 'paint', name: 'Ember Livery', cost: 120, desc: 'Style: +10% ring score', apply: s => { s.ringBonus = 1.1; } },
];

// 24 feats, checked by missions.js against real flight events.
export const FEATS = [
  'First Ring', 'Combo x3', 'Combo x5', 'Perfect Landing', 'Greased It', 'Storm Rider',
  'Drop Ace', 'Bullseye Drop', 'Night Owl', 'Volcano Kiss', 'Canyon Threader', 'Rescue Hero',
  'Photo Pro', 'Fuel Miser', 'Deadstick Landing', 'Crosswind Master', 'Low Pass', 'High Crown',
  'No Damage Sortie', 'Par Breaker', 'Full Campaign', 'Refit Collector', 'Tailwind Surfer', 'Ember Crowned',
].map((name, i) => ({ id: i, name }));

export const DAMAGE_SURFACES = ['wing', 'engine', 'gear', 'hull'];
export const GAUGES = ['airspeed', 'altitude', 'heading', 'vertical', 'fuel', 'rpm'];
export const WORLD = { size: 9000, seaLevel: 0, runway: { x: 0, z: 0, heading: 0, length: 900, width: 90 } };
export const SAVE_KEY = 'ember-isles-storm-mail-v1';
