// Silat Duel — the game loop. A fixed-step simulation at 60 Hz, a canvas
// renderer scaled to the window, and the screens: title, round intro,
// play, round end, match end. With ?shot=start|fight|special|ko in the
// URL it stages that screenshot scene instead and renders one frame.
import { FIELD, STEP } from './config.js';
import { Audio } from './audio.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_HIT, EVENT_KO, EVENT_MATCH_OVER, EVENT_ROUND_OVER, SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const input = new Input();
const audio = new Audio();
const world = new World();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);
const shotMode = shotName !== null;

if (shotMode) {
  const staged = stageShot(shotName, world, seed);
  world.screen = staged.screen;
}

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(FIELD.width * dpr);
  canvas.height = Math.floor(FIELD.height * dpr);
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

let last = performance.now();
let acc = 0;
let time = 0;

/** The pads for one simulation step: held keys for movement, edges for strikes. */
function readPads() {
  const p1 = {
    left: input.down(P1_KEYS, 'left'),
    right: input.down(P1_KEYS, 'right'),
    jump: input.wasPressed(P1_KEYS, 'jump'),
    block: input.down(P1_KEYS, 'block'),
    punch: input.wasPressed(P1_KEYS, 'punch'),
    kick: input.wasPressed(P1_KEYS, 'kick'),
    special: input.wasPressed(P1_KEYS, 'special'),
  };
  const p2 = {
    left: input.down(P2_KEYS, 'left'),
    right: input.down(P2_KEYS, 'right'),
    jump: input.wasPressed(P2_KEYS, 'jump'),
    block: input.down(P2_KEYS, 'block'),
    punch: input.wasPressed(P2_KEYS, 'punch'),
    kick: input.wasPressed(P2_KEYS, 'kick'),
    special: input.wasPressed(P2_KEYS, 'special'),
  };
  return [p1, p2];
}

function playSound(events, prevScreen) {
  if (events & EVENT_KO) audio.gong();
  else if (events & EVENT_HIT) audio.punch();
  if (world.screen === SCREEN_INTRO && prevScreen !== SCREEN_INTRO) audio.roundStart();
}

function announce() {
  if (!statusEl) return;
  if (world.screen === SCREEN_TITLE) statusEl.textContent = 'Silat Duel. Tekan Enter untuk mulai.';
  else if (world.screen === SCREEN_PLAY) statusEl.textContent = `Ronde ${world.round}. Raka ${world.p1.hp}, Sinta ${world.p2.hp}.`;
  else if (world.screen === SCREEN_ROUND_END) statusEl.textContent = world.bannerSub;
  else if (world.screen === SCREEN_MATCH_END) statusEl.textContent = world.banner;
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += dt;

  // Any key or click wakes the sound (browsers need a gesture).
  const enterPressed = input.wasPressedCode('Enter') || input.wasPressedCode('Space');
  if (enterPressed) audio.unlock();
  if (world.screen === SCREEN_TITLE && enterPressed) {
    audio.unlock();
    audio.uiClick();
    world.resetMatch();
    input.clearPressed();
  } else if (world.screen === SCREEN_ROUND_END && enterPressed) {
    audio.unlock();
    audio.uiClick();
    if (world.roundWinner) world.round += 1;
    world.startRound();
    input.clearPressed();
  } else if (world.screen === SCREEN_MATCH_END && enterPressed) {
    audio.unlock();
    audio.uiClick();
    world.resetMatch();
    input.clearPressed();
  }

  const prevScreen = world.screen;
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 8) {
    const pads = readPads();
    const events = world.step(STEP, pads);
    playSound(events, prevScreen);
    acc -= STEP;
    guard += 1;
  }
  if (guard >= 8) acc = 0;
  if (world.screen !== prevScreen) announce();

  render(ctx, world, time);
  requestAnimationFrame(frame);
}

// A small hook for automated play-tests: live state, no gameplay effect.
window.__silat = {
  get screen() { return world.screen; },
  get round() { return world.round; },
  get p1hp() { return world.p1.hp; },
  get p2hp() { return world.p2.hp; },
  get p1meter() { return world.p1.meter; },
  get p2meter() { return world.p2.meter; },
  get p1rounds() { return world.p1.roundsWon; },
  get p2rounds() { return world.p2.roundsWon; },
  get timer() { return world.timer; },
  get p1pose() { return world.p1.pose; },
  get p2pose() { return world.p2.pose; },
  get banner() { return world.banner; },
};

if (shotMode) {
  // One still frame for the screenshot; no loop, no input. t = 0.4 so the
  // blinking prompts render at full brightness in the still.
  render(ctx, world, 0.4);
  announce();
} else {
  announce();
  requestAnimationFrame(frame);
}
