// Duel at Dusk — the shell that ties the rooftop together: the fighter-select
// screen, the live match loop on a fixed 60-steps-per-second clock, keyboard and
// CPU players, sound triggers, and the deterministic ?shot= scenes the entry's
// screenshots are rendered from. A shot scene builds a seeded match, feeds it
// scripted inputs, and draws exactly one frame — the same frame every run.

import { ARCHETYPES } from './moves.js';
import { Fighter } from './fighters.js';
import { Match } from './match.js';
import { EMPTY_INPUT, readKeyboard, CpuBrain } from './input.js';
import { drawStage } from './stage.js';
import { drawFighter, drawSparks } from './art.js';
import { Hud, drawSelect } from './hud.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const keysDown = {};
addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  keysDown[e.code] = true;
  sound.wake();
});
addEventListener('keyup', (e) => { keysDown[e.code] = false; });

const sound = new SoundBank();
const hud = new Hud();

let mode = 'select';
let picks = [{ index: 0, locked: false }, { index: 1, locked: false }];
let match = null;
let brains = [null, null];
let cpu = [false, false];
let prevPhase = '';
let prevEventFrame = -1;
let prevAttacking = [false, false];

function startMatch() {
  match = new Match(ARCHETYPES[picks[0].index], ARCHETYPES[picks[1].index], 20261129);
  brains = [new CpuBrain(match, 0), new CpuBrain(match, 1)];
  hud.displayHp = [0, 0];
  prevPhase = '';
  prevEventFrame = -1;
  mode = 'match';
  status.textContent = 'Duel at Dusk — first to two rounds. Keys 1/2: CPU takes a side. R after a match: change fighters.';
}

function stepSelect() {
  const p1 = readKeyboard(keysDown, 0);
  const p2 = readKeyboard(keysDown, 1);
  const edge = (player, input, key) => input[key] && !stepSelect.was[player]?.[key];
  for (let p = 0; p < 2; p++) {
    const input = p === 0 ? p1 : p2;
    if (picks[p].locked) continue;
    if (edge(p, input, 'left')) picks[p].index = (picks[p].index + ARCHETYPES.length - 1) % ARCHETYPES.length;
    if (edge(p, input, 'right')) picks[p].index = (picks[p].index + 1) % ARCHETYPES.length;
    if (edge(p, input, 'light')) picks[p].locked = true;
  }
  stepSelect.was = [p1, p2];
  if (picks[0].locked && picks[1].locked) startMatch();
}

function playerInput(p) {
  if (cpu[p]) return brains[p].next();
  return readKeyboard(keysDown, p);
}

function stepMatch() {
  if (keysDown['Digit1'] && !stepMatch.wasCpuKey) { cpu[0] = !cpu[0]; stepMatch.wasCpuKey = true; }
  if (keysDown['Digit2'] && !stepMatch.wasCpuKey) { cpu[1] = !cpu[1]; stepMatch.wasCpuKey = true; }
  if (!keysDown['Digit1'] && !keysDown['Digit2']) stepMatch.wasCpuKey = false;

  match.step(playerInput(0), playerInput(1));

  // Sound triggers from state changes.
  if (match.phase === 'fight' && prevPhase === 'intro') sound.bell();
  if (match.lastEvent && match.lastEvent.frame !== prevEventFrame) {
    prevEventFrame = match.lastEvent.frame;
    if (match.lastEvent.type === 'hit') sound.hit(match.lastEvent.moveKey === 'roundhouse');
    if (match.lastEvent.type === 'block') sound.block();
    if (match.lastEvent.type === 'ko') sound.ko();
  }
  for (let i = 0; i < 2; i++) {
    const attacking = match.fighters[i].state === 'attack';
    if (attacking && !prevAttacking[i]) sound.swing();
    prevAttacking[i] = attacking;
  }
  prevPhase = match.phase;

  if (match.phase === 'matchEnd') {
    if (keysDown['Enter']) { match = null; picks = [{ index: picks[0].index, locked: true }, { index: picks[1].index, locked: true }]; startMatch(); }
    if (keysDown['KeyR']) { mode = 'select'; picks = [{ index: 0, locked: false }, { index: 1, locked: false }]; match = null; }
  }
}

function drawSelectScene(t) {
  drawStage(ctx, t);
  // The two fighters idle on their cards, drawn at one and a half size.
  for (let i = 0; i < 2; i++) {
    const fake = new Fighter(ARCHETYPES[i], 0, i === 0 ? 1 : -1);
    ctx.save();
    ctx.translate(i === 0 ? 400 : 880, 452);
    ctx.scale(1.5, 1.5);
    fake.x = 0; fake.y = 0;
    drawFighter(ctx, fake, t);
    ctx.restore();
  }
  drawSelect(ctx, picks, t, ARCHETYPES);
}

function drawMatch(t) {
  drawStage(ctx, t);
  for (const f of match.fighters) drawFighter(ctx, f, t);
  drawSparks(ctx, match.sparks);
  hud.draw(ctx, match, t);
}

// ---- deterministic screenshot scenes ----
function buildShot(name) {
  picks = [{ index: 0, locked: true }, { index: 1, locked: false }];
  if (name === 'select') { drawSelectScene(30); return; }
  const m = new Match(ARCHETYPES[0], ARCHETYPES[1], 7);
  match = m;
  if (name === 'faceoff') {
    for (let i = 0; i < 45; i++) m.step(EMPTY_INPUT, EMPTY_INPUT);
    drawMatch(m.frame);
    return;
  }
  // clash and ko: walk past the intro, close the distance, throw the roundhouse.
  for (let i = 0; i < 75; i++) m.step(EMPTY_INPUT, EMPTY_INPUT);
  m.fighters[0].x = 560;
  m.fighters[1].x = 652;
  if (name === 'ko') m.fighters[1].hp = 9;
  const heavy = { ...EMPTY_INPUT, heavy: true };
  for (let i = 0; i < 240 && !m.lastEvent; i++) m.step(i === 0 ? heavy : EMPTY_INPUT, EMPTY_INPUT);
  if (name === 'clash') for (let i = 0; i < 6; i++) m.step(EMPTY_INPUT, EMPTY_INPUT); // let the flash fade, keep the sparks
  if (name === 'ko') {
    for (let i = 0; i < 55 && m.phase !== 'matchEnd'; i++) m.step(EMPTY_INPUT, EMPTY_INPUT);
    for (let i = 0; i < 12; i++) m.step(EMPTY_INPUT, EMPTY_INPUT);
  }
  drawMatch(m.frame);
  window.__shotReady = name;
}

if (shot) {
  buildShot(shot);
} else {
  let last = performance.now();
  let acc = 0;
  let t = 0;
  const frame = (now) => {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      t++;
      if (mode === 'select') stepSelect();
      else stepMatch();
    }
    if (mode === 'select') drawSelectScene(t);
    else drawMatch(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
