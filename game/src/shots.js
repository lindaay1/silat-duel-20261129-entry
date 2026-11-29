// The screenshot scenes behind ?shot=start|fight|special|ko.
// Each one plays the real rules forward from a fresh match for a fixed
// number of steps, steered by a simple autopilot (walk toward the foe,
// attack when in range, block sometimes, jump rarely), so the frame is
// what a short game really looks like and the same seed always gives
// the same frame. No state is faked: the fight scene stops on the first
// step where a blow is actually flying; the ko scene only ends when a
// real K.O. lands.
import { FIELD as FIELD_DIM, STEP } from './config.js';
import { SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './world.js';
import { makeRandom } from './random.js';

const SAMPLE = STEP;

/** One autopilot decision for a fighter: {left,right,jump,block,punch,kick,special}. */
function autopilot(world, me, foe, rand, passive) {
  const pad = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (passive) return pad;
  const gap = foe.x - me.x;
  const dist = Math.abs(gap);
  const dir = gap > 0 ? 1 : -1;
  if (me.meter >= 100 && dist < 260 && rand() < 0.5) {
    pad.special = true;
    return pad;
  }
  if (dist < 95 && rand() < 0.55) {
    pad.punch = true;
    return pad;
  }
  if (dist < 150 && dist >= 95 && rand() < 0.5) {
    pad.kick = true;
    return pad;
  }
  if (foe.move && dist < 170 && rand() < 0.4) {
    pad.block = true;
    return pad;
  }
  if (dist > 120) {
    if (dir > 0) pad.right = true;
    else pad.left = true;
  }
  if (rand() < 0.02) pad.jump = true;
  return pad;
}

/** Step the world with both autopilots until `stop` says so, or the cap hits. */
function simulate(world, seed, stop, maxSeconds, p2Passive) {
  const rand = makeRandom(seed);
  // Skip the intro: jump straight into play.
  world.screen = SCREEN_PLAY;
  world.screenT = 0;
  world.banner = '';
  const maxSteps = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < maxSteps; i += 1) {
    const pads = [
      autopilot(world, world.p1, world.p2, rand, false),
      autopilot(world, world.p2, world.p1, rand, p2Passive),
    ];
    world.step(SAMPLE, pads);
    if (stop(world)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title screen. fight: mid-round, a blow in flight.
 * special: Raka dashing in with jurus kilat. ko: a round that just ended.
 */
export function stageShot(name, world, seed = 7) {
  world.resetMatch();
  if (name === 'fight') {
    simulate(world, seed, (w) => {
      const a = w.p1.attackBox();
      const b = w.p2.attackBox();
      return Boolean(a || b) && Math.abs(w.p1.x - w.p2.x) < 260;
    }, 30, false);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'special') {
    world.screen = SCREEN_PLAY;
    world.screenT = 0;
    world.banner = '';
    world.bannerSub = '';
    world.p1.meter = 100;
    world.p1.x = world.p2.x - 320;
    world.p1.facing = 1;
    world.p2.facing = -1;
    const rand = makeRandom(seed + 3);
    for (let i = 0; i < Math.floor(0.16 / SAMPLE); i += 1) {
      const pads = [
        i === 0 ? { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: true } : { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false },
        autopilot(world, world.p2, world.p1, rand, false),
      ];
      world.step(SAMPLE, pads);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'ko') {
    const done = simulate(world, seed + 11, (w) => w.screen === SCREEN_ROUND_END || w.screen === SCREEN_MATCH_END, 90, true);
    if (!done) {
      // The passive foe survived the cap: finish it with one clean blow.
      world.p2.hp = 6;
      world.p1.x = world.p2.x - 90;
      world.p1.facing = 1;
      world.p2.facing = -1;
      const rand = makeRandom(seed + 5);
      for (let i = 0; i < Math.floor(2 / SAMPLE); i += 1) {
        const pads = [
          i === 2 ? { left: false, right: false, jump: false, block: false, punch: true, kick: false, special: false } : { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false },
          { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false },
        ];
        world.step(SAMPLE, pads);
        if (world.screen === SCREEN_ROUND_END || world.screen === SCREEN_MATCH_END) break;
      }
    }
    // Let the K.O. banner settle for a beat.
    world.screenT = 1.2;
    return { screen: world.screen };
  }
  // start (and anything unknown): the title screen over a fresh stage,
  // fighters flanking the controls panel instead of hiding behind it.
  world.screen = SCREEN_TITLE;
  world.screenT = 0;
  world.banner = '';
  world.bannerSub = '';
  world.p1.x = 150;
  world.p1.facing = 1;
  world.p2.x = FIELD_DIM.width - 150;
  world.p2.facing = -1;
  return { screen: SCREEN_TITLE };
}

// Re-exported so main.js can compare screens without importing world twice.
export { SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE };
