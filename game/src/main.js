// Silat Duel — loop utama dan alur pertandingan.
// Fase: title -> intro -> fight -> roundEnd -> (intro ronde berikut / matchEnd).
// Mode screenshot: buka dengan ?shot=start|fight|special|ko — adegan disusun,
// satu frame digambar, lalu window.__shotReady jadi true untuk pengambil gambar.

import { CFG, KEYS } from './config.js';
import { createInput } from './input.js';
import { createWorld, resetMatch, resetRound, updateFight, settleRound } from './world.js';
import { drawScene } from './render.js';
import { setupShot } from './shots.js';
import {
  unlockAudio,
  playPunch,
  playKick,
  playBlock,
  playJump,
  playKendang,
  playGong,
  playSpecial,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.width;
canvas.height = CFG.height;

const input = createInput();
const world = createWorld();
const sfx = {
  punch: playPunch,
  kick: playKick,
  block: playBlock,
  jump: playJump,
  special: playSpecial,
};

let phase = 'title';
let phaseFrame = 0;
let time = 0;
let gongPlayed = false;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);

function keysFor(player) {
  const map = KEYS[player];
  return {
    left: input.isHeld(map.left),
    right: input.isHeld(map.right),
    // Lompat mengintip antrean saja; dunia yang memakainya sekali
    // saat petarung netral dan di tanah (lihat world.js).
    jump: input.jumpQueued(map.jump),
    jumpConsume: () => input.consumeJump(map.jump),
    block: input.isHeld(map.block),
    punch: input.wasPressed(map.punch),
    kick: input.wasPressed(map.kick),
    special: input.wasPressed(map.special),
  };
}

function beginMatch() {
  resetMatch(world);
  input.clearJumpQueue();
  phase = 'intro';
  phaseFrame = 0;
  playKendang();
}

function beginRound() {
  resetRound(world);
  input.clearJumpQueue();
  phase = 'intro';
  phaseFrame = 0;
  playKendang();
}

function step() {
  time++;
  phaseFrame++;

  if (phase === 'title') {
    if (input.wasPressed('Enter')) {
      unlockAudio();
      beginMatch();
    }
  } else if (phase === 'intro') {
    if (phaseFrame >= CFG.introFrames || input.wasPressed('Enter')) {
      phase = 'fight';
      phaseFrame = 0;
    }
  } else if (phase === 'fight') {
    updateFight(world, { p1: keysFor('p1'), p2: keysFor('p2') }, sfx);
    if (world.roundResult) {
      settleRound(world);
      phase = 'roundEnd';
      phaseFrame = 0;
      gongPlayed = false;
    }
  } else if (phase === 'roundEnd') {
    if (!gongPlayed) {
      playGong();
      gongPlayed = true;
    }
    const winner = world.roundResult && world.roundResult.winner;
    const done = phaseFrame >= CFG.roundEndFrames || input.wasPressed('Enter');
    if (done) {
      if (winner && winner.wins >= CFG.roundsToWin) {
        phase = 'matchEnd';
        phaseFrame = 0;
      } else if (world.roundResult && world.roundResult.type === 'draw') {
        beginRound();
      } else {
        world.round++;
        beginRound();
      }
    }
  } else if (phase === 'matchEnd') {
    if (input.wasPressed('Enter')) {
      unlockAudio();
      phase = 'title';
      phaseFrame = 0;
      resetMatch(world);
    }
  }

  drawScene(ctx, world, phase, phaseFrame, time);
  input.endFrame();
  requestAnimationFrame(step);
}

// Hook untuk playtest otomatis (tidak memengaruhi permainan).
window.__silat = {
  get phase() {
    return phase;
  },
  get world() {
    return world;
  },
  get time() {
    return time;
  },
  setPositions(x1, x2) {
    world.fighters[0].x = x1;
    world.fighters[1].x = x2;
  },
  setHealth(id, hp) {
    const f = world.fighters.find((fighter) => fighter.id === id);
    if (f) f.hp = hp;
  },
};

if (shotName) {
  // Mode screenshot: susun adegan, gambar satu frame, beri tahu pengambil gambar.
  phase = setupShot(world, shotName, shotSeed);
  phaseFrame = 0;
  drawScene(ctx, world, phase, phaseFrame, time);
  window.__shotReady = true;
} else {
  requestAnimationFrame(step);
}
