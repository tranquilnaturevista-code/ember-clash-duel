// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. Screens: title (with an AI attract match
// behind it), how-to, play, paused and match end.
//
// ?seed=N fixes the randomness. ?shot=title|fight|special|ko (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { RECORD_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_CLASH, EVENT_FIGHT, EVENT_HIT, EVENT_KO, EVENT_MATCH, EVENT_SPECIAL } from './world.js';
import { ACTION_CONFIRM, ACTION_HOWTO, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_HOWTO, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (shot ? 7 : Math.floor(Math.random() * 4294967296));

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readRecord() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(RECORD_KEY) ?? '{}');
    return { kira: raw.kira | 0, bram: raw.bram | 0 };
  } catch {
    return { kira: 0, bram: 0 };
  }
}

function saveRecord(record) {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Storage can be off (private windows): the record then lasts one visit.
  }
}

function playSound(events) {
  if (events & EVENT_KO) sound.ko();
  else if (events & EVENT_HIT) sound.kick();
  if (events & EVENT_BLOCK) sound.block();
  if (events & EVENT_SPECIAL) sound.special();
  if (events & EVENT_CLASH) sound.clash();
  if (events & EVENT_FIGHT) sound.bell();
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, readRecord());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let record = readRecord();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    sound.unlock();
    sound.click();
    world.resetMatch();
    screen = SCREEN_PLAY;
    announce('Round 1. Kira versus Bram. Fight!');
  }

  function handleActions() {
    const actions = input.takeActions();
    input.takeClick(); // any click counts as confirm, handled by the flag
    if (actions & ACTION_HOWTO && screen === SCREEN_TITLE) {
      screen = SCREEN_HOWTO;
      announce('How to play. Press Space to go back.');
      return;
    }
    if (actions & ACTION_CONFIRM) {
      sound.unlock();
      if (screen === SCREEN_TITLE) startMatch();
      else if (screen === SCREEN_HOWTO) { screen = SCREEN_TITLE; announce('Ember Clash. Press Space or click to start.'); }
      else if (screen === SCREEN_OVER) startMatch();
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_HOWTO) {
      // Attract mode: the two fighters spar behind the panel.
      const s = world.state;
      const p0 = world.aiPad(s.fighters[0], s.fighters[1], { aggression: 0.8, block: 0.2, special: 0.04 });
      const p1 = world.aiPad(s.fighters[1], s.fighters[0], { aggression: 0.8, block: 0.2, special: 0.04 });
      world.step(STEP, [p0, p1]);
      if (s.phase === 'matchEnd') world.resetMatch();
      return;
    }
    if (screen === SCREEN_OVER) {
      // Let the winner's pose, sparks and timer keep moving on the end screen.
      const blank = { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false };
      world.step(STEP, [blank, blank]);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const pads = input.pads();
    const events = world.step(STEP, pads);
    playSound(events);
    if (events & EVENT_KO) {
      const w = world.state.winner;
      if (w >= 0) announce(`${world.state.fighters[w].def.name} takes round ${world.state.round}.`);
    }
    if (events & EVENT_MATCH) {
      const w = world.state.matchWinner;
      if (w >= 0) {
        record = readRecord();
        if (w === 0) record.kira += 1; else record.bram += 1;
        saveRecord(record);
        screen = SCREEN_OVER;
        announce(`${world.state.fighters[w].def.name} wins the match!`);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_HOWTO || screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, record);
  }

  // Leaving the tab pauses a running match rather than letting it run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
