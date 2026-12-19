// Ember Isles: Storm Mail — main loop and screen state machine.
// States: title (campaign) -> flying -> debrief, plus refit hangar.
import { SORTIES, REFITS } from './config.js';
import { buildProps, weatherAt, stageObjectives } from './world.js';
import { newAircraft, stepAircraft, baseStats } from './aircraft.js';
import { loadCampaign, saveCampaign, statsFromRefits, buyRefit, startSortie, stepMission } from './missions.js';
import { makeCamera } from './projection.js';
import { drawSky, drawTerrain, drawProps, drawObjectives, drawThermals, drawPlane, drawCockpitFrame } from './render.js';
import { drawHud, drawCockpitPanel, drawTitle, drawRefits, drawResults, drawCampaignMap, drawPoster } from './hud.js';
import { Effects } from './effects.js';
import { GameAudio } from './audio.js';
import { Input } from './input.js';
import { shotFromUrl } from './shots.js';
import { autopilotInput, autopilotWantsDrop } from './autopilot.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(window);
const audio = new GameAudio();
const effects = new Effects();
const props = buildProps(1);
const campaign = loadCampaign(window.localStorage);
let stats = statsFromRefits(campaign, baseStats);

let state = 'title'; // title | flying | refits | debrief | map
let mapReturn = 'title';
let poster = false;
let selected = Math.min(campaign.unlocked, 9);
let refitCursor = 0;
let view = 'chase';
let paused = false;
let demo = false;
let run = startSortie(selected);
let plane = newAircraft(stats);
let t = 0, last = performance.now(), accumulator = 0;
const shot = shotFromUrl(window.location.search);
if (shot) stageShot(shot);

function stageShot(s) {
  run = startSortie(s.sortie);
  run.stageIndex = s.stage;
  run.objectives = (awaitlessObjectives(s));
  run.objectiveIndex = Math.min(s.objective, run.objectives.length - 1);
  run.combo = s.combo; run.bestCombo = s.combo; run.score = s.score; run.elapsed = s.elapsed;
  plane = { ...newAircraft(stats), ...s.plane };
  plane.weather = weatherAt(plane.x, plane.z, 40, run.sortie.wind);
  view = s.view; state = 'flying'; paused = true; t = 40;
  campaign.scrip = 1240; campaign.feats = [0, 1, 2, 5, 9, 13, 17];
  poster = Boolean(s.poster);
  if (s.campaign) Object.assign(campaign, s.campaign);
  if (s.selected) selected = s.selected;
  if (s.screen === 'map') { state = 'map'; mapReturn = 'title'; }
  if (s.screen === 'result') {
    state = 'debrief'; run.done = true; run.result = s.result;
    run.scripEarned = s.scripEarned; run.bestCombo = s.result.bestCombo;
    run.landing = s.result.landing;
  }
}
function awaitlessObjectives(s) {
  const sortie = SORTIES.find(x => x.id === s.sortie);
  return stageObjectives(sortie, s.stage);
}

function launch(sortieId) {
  selected = sortieId;
  stats = statsFromRefits(campaign, baseStats);
  run = startSortie(sortieId, campaign);
  plane = newAircraft(stats);
  // Start airborne on final approach heading for the first objective leg,
  // except landing stages which start on the circuit.
  plane.x = 0; plane.z = 1500; plane.y = 230; plane.heading = 0;
  view = 'chase'; paused = false; state = 'flying';
  effects.popup(`SORTIE ${sortieId}: ${run.sortie.name.toUpperCase()}`, '#ffd166');
  statusEl.textContent = `Sortie ${sortieId} ${run.sortie.name}. ${run.sortie.stages[0].label}.`;
  audio.ensure();
}
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function handleActions() {
  for (const code of input.drainActions()) {
    audio.ensure();
    if (code === 'KeyM') { effects.popup(audio.toggleMute() ? 'MUTED' : 'SOUND ON'); continue; }
    if (state === 'title') {
      if (code.startsWith('Digit')) {
        const n = Number(code.slice(5));
        if (n >= 1 && n <= 9 && n <= campaign.unlocked) selected = n;
      } else if (code === 'Enter' || code === 'Space') launch(selected);
      else if (code === 'KeyB') state = 'refits';
      else if (code === 'KeyC') { mapReturn = 'title'; state = 'map'; }
      else if (code === 'KeyT') { demo = true; launch(selected); }
    } else if (state === 'refits') {
      if (code === 'ArrowDown') refitCursor = (refitCursor + 3) % REFITS.length;
      else if (code === 'ArrowUp') refitCursor = (refitCursor + REFITS.length - 3) % REFITS.length;
      else if (code === 'ArrowRight') refitCursor = (refitCursor + 1) % REFITS.length;
      else if (code === 'ArrowLeft') refitCursor = (refitCursor + REFITS.length - 1) % REFITS.length;
      else if (code === 'Enter') {
        if (buyRefit(campaign, REFITS[refitCursor].id)) { audio.feat(); saveCampaign(window.localStorage, campaign); }
        else audio.alarm();
      } else if (code === 'KeyC') { mapReturn = 'refits'; state = 'map'; }
      else if (code === 'KeyB' || code === 'Escape') state = 'title';
    } else if (state === 'map') {
      if (code.startsWith('Digit')) {
        const n = Number(code.slice(5));
        if (n >= 1 && n <= 9 && n <= campaign.unlocked) selected = n;
      } else if (code === 'Enter' || code === 'Space') launch(selected);
      else if (code === 'KeyB') state = 'refits';
      else if (code === 'KeyC' || code === 'Escape') state = mapReturn;
    } else if (state === 'flying') {
      if (code === 'KeyV') view = view === 'chase' ? 'cockpit' : 'chase';
      else if (code === 'KeyG') plane.gearDown = !plane.gearDown;
      else if (code === 'KeyF') plane.flaps = plane.flaps ? 0 : 1;
      else if (code === 'KeyP') paused = !paused;
      else if (code === 'KeyR') launch(selected);
      else if (code === 'KeyC') { mapReturn = 'flying'; state = 'map'; }
      else if (code === 'Escape') { state = 'title'; demo = false; }
      else if (code === 'KeyX') pendingDrop = true;
    } else if (state === 'debrief') {
      if (code === 'Enter') launch(Math.min(9, selected + (run.done ? 1 : 0)));
      else if (code === 'KeyB') state = 'refits';
      else if (code === 'KeyC') { mapReturn = 'debrief'; state = 'map'; }
      else if (code === 'Escape') state = 'title';
    }
  }
}
let pendingDrop = false;

function step(dt) {
  t += dt;
  if (state !== 'flying' || paused) return;
  const controls = demo ? autopilotInput(plane, run) : input.flight();
  const drop = pendingDrop || (demo && autopilotWantsDrop(plane, run));
  pendingDrop = false;
  stepAircraft(plane, controls, dt, t, stats, run.sortie.wind);
  const events = stepMission(run, plane, campaign, stats, dt, { drop });
  for (const ev of events) {
    effects.popup(ev.text, ev.type === 'feat' ? '#7be495' : ev.type === 'fail' ? '#ff5d5d' : ev.type === 'warn' ? '#ff9d5c' : '#ffd166');
    if (ev.type === 'warn') audio.alarm();
    if (ev.text.startsWith('RING')) { audio.ring(run.combo); effects.burst(window.innerWidth / 2, window.innerHeight * 0.42, '#7bf1ff', 30, 170); effects.kick(0.25); }
    else if (ev.text.startsWith('DROP')) { audio.drop(); effects.burst(window.innerWidth / 2, window.innerHeight * 0.55, '#ffb347', 20, 120); }
    else if (ev.type === 'feat') audio.feat();
    else if (ev.type === 'fail') { audio.thump(); effects.kick(1); }
    else if (ev.type === 'done') { audio.feat(); saveCampaign(window.localStorage, campaign); }
  }
  if (plane.stall && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) audio.alarm();
  if (run.combo >= 3 && !plane.onGround) {
    effects.trail(window.innerWidth / 2 - 120, window.innerHeight * 0.6, '#ff8a3d');
    effects.trail(window.innerWidth / 2 + 120, window.innerHeight * 0.6, '#ffb347');
  }
  effects.step(dt);
  audio.update(plane.throttle, plane.speed, plane.weather?.rain || 0, true);
  if ((run.done || run.failed) && !shot) {
    saveCampaign(window.localStorage, campaign);
    state = 'debrief';
  }
}

function draw() {
  const w = window.innerWidth, h = window.innerHeight;
  const shake = effects.shake + (plane.shake || 0) * 0.5;
  const cam = makeCamera(plane, view, w, h, state === 'flying' ? shake : 0, t);
  const storm = plane.weather?.rain || 0;
  drawSky(ctx, w, h, cam, t, storm);
  drawTerrain(ctx, cam, plane, t);
  drawProps(ctx, cam, props, plane, t);
  if (state !== 'title') { drawThermals(ctx, cam, t, poster); drawObjectives(ctx, cam, run, t, poster); }
  if (view === 'chase') drawPlane(ctx, w, h, plane, t, poster);
  else { drawCockpitFrame(ctx, w, h, plane, t); }
  effects.draw(ctx, w, h, state === 'flying' ? storm : 0, t);
  if (state === 'title') drawTitle(ctx, w, h, campaign, selected, t);
  else if (state === 'refits') drawRefits(ctx, w, h, campaign, refitCursor);
  else if (state === 'map') drawCampaignMap(ctx, w, h, campaign, selected);
  else if (state === 'debrief') drawResults(ctx, w, h, run, campaign);
  else if (poster) drawPoster(ctx, w, h, plane, run);
  else {
    drawHud(ctx, w, h, plane, run, campaign, view, t);
    if (view === 'cockpit') drawCockpitPanel(ctx, w, h, plane);
    if (paused && !shot) {
      ctx.font = '800 44px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166'; ctx.fillText('PAUSED — P to resume', w / 2, h / 2);
    }
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleActions();
  accumulator += dt;
  const stepDt = 1 / 60;
  while (accumulator >= stepDt) { step(stepDt); accumulator -= stepDt; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
