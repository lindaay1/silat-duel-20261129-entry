// Silat Duel's rules: two fighters, one stage, best of three rounds.
// A fighter walks, jumps, blocks, and throws three moves with different
// reach and recovery — a quick close punch, a longer slower kick, and a
// dashing jurus kilat that needs a full meter. A hit freezes the action
// for a few frames (hit-stop), shoves the victim back, and builds meter;
// a block eats the blow for 1 chip damage. A round ends on K.O. or on
// the timer; the match ends when one fighter has taken two rounds.
import { BLOCK_CHIP, FIELD, FIGHTER, MOVES, ROUNDS_TO_WIN, ROUND_SECONDS, STEP } from './config.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_INTRO = 'intro';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_KO = 2;
export const EVENT_ROUND_OVER = 4;
export const EVENT_MATCH_OVER = 8;

/** A fighter's pose: what the renderer draws and what the rules allow. */
const POSE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  PUNCH: 'punch',
  KICK: 'kick',
  SPECIAL: 'special',
  BLOCK: 'block',
  HIT: 'hit',
  KO: 'ko',
  WIN: 'win',
};

export class Fighter {
  constructor(def, x, facing) {
    this.def = def; // { name, title, colors... } from the caller
    this.x = x;
    this.y = FIELD.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.hp = FIGHTER.maxHp;
    this.meter = 0;
    this.roundsWon = 0;
    this.pose = POSE.IDLE;
    this.poseT = 0; // seconds in this pose
    this.move = null; // active MOVES entry while attacking
    this.moveHitDone = false;
    this.onGround = true;
    this.walkPhase = 0;
    this.blocking = false;
  }

  get width() {
    return FIGHTER.width;
  }

  get height() {
    return FIGHTER.height;
  }

  /** The body's box, used for being hit. */
  get bodyBox() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  /** The striking box while an attack is in its active frames, else null. */
  attackBox() {
    if (!this.move) return null;
    const m = MOVES[this.move];
    if (this.poseT < m.startup || this.poseT > m.startup + m.active) return null;
    const front = this.x + (this.facing * this.width) / 2;
    return {
      x: this.facing === 1 ? front : front - m.range,
      y: this.y - (this.move === 'kick' ? 96 : 118),
      w: m.range,
      h: this.move === 'kick' ? 46 : 40,
    };
  }

  get busy() {
    return this.pose === POSE.PUNCH || this.pose === POSE.KICK || this.pose === POSE.SPECIAL || this.pose === POSE.HIT;
  }

  reset(x, facing) {
    this.x = x;
    this.y = FIELD.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = FIGHTER.maxHp;
    this.meter = 0;
    this.pose = POSE.IDLE;
    this.poseT = 0;
    this.move = null;
    this.moveHitDone = false;
    this.onGround = true;
    this.blocking = false;
  }

  startMove(name) {
    this.move = name;
    this.moveHitDone = false;
    this.pose = name === 'punch' ? POSE.PUNCH : name === 'kick' ? POSE.KICK : POSE.SPECIAL;
    this.poseT = 0;
    if (name === 'special') {
      this.meter = 0;
      this.vx = this.facing * MOVES.special.dashSpeed;
    }
  }

  takeHit(move, fromX) {
    const m = MOVES[move];
    const blocked = this.blocking && this.onGround && Math.sign(fromX - this.x) === this.facing;
    const damage = blocked ? BLOCK_CHIP : m.damage;
    this.hp = Math.max(0, this.hp - damage);
    this.meter = Math.min(FIGHTER.maxMeter, this.meter + m.meter / 2);
    if (blocked) {
      this.pose = POSE.BLOCK;
      this.poseT = 0;
      this.vx = this.facing * -40;
    } else {
      this.pose = POSE.HIT;
      this.poseT = 0;
      this.move = null;
      this.vx = Math.sign(this.x - fromX) * m.knockback;
      if (!this.onGround) this.vy = -260;
    }
    return { blocked, damage, ko: this.hp <= 0 };
  }
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** One floating damage number / callout, drawn by the renderer. */
export class FloatText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.9;
  }
}

export class World {
  constructor() {
    this.random = makeRandom(7);
    this.p1 = new Fighter(
      { name: 'RAKA', title: 'Pendekar Merah', color: '#d43d2a', dark: '#8f2418', skin: '#c98a5a', sash: '#ffd23d' },
      FIELD.width * 0.32,
      1,
    );
    this.p2 = new Fighter(
      { name: 'SINTA', title: 'Pendekar Biru', color: '#2a6fd4', dark: '#173f8f', skin: '#e0aa7a', sash: '#7ddc4f' },
      FIELD.width * 0.68,
      -1,
    );
    this.round = 1;
    this.timer = ROUND_SECONDS;
    this.screen = SCREEN_TITLE;
    this.screenT = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.banner = '';
    this.bannerSub = '';
    this.winner = null;
    this.roundWinner = null;
    this.particles = [];
    this.floats = [];
    this.leaves = [];
    for (let i = 0; i < 14; i += 1) {
      this.leaves.push({
        x: this.random() * FIELD.width,
        y: this.random() * 300,
        vy: 12 + this.random() * 20,
        sway: this.random() * Math.PI * 2,
        size: 4 + this.random() * 5,
      });
    }
  }

  resetMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(FIELD.width * 0.32, 1);
    this.p2.reset(FIELD.width * 0.68, -1);
    this.timer = ROUND_SECONDS;
    this.screen = SCREEN_INTRO;
    this.screenT = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.banner = `RONDE ${this.round}`;
    this.bannerSub = 'Bersiap...';
    this.roundWinner = null;
    this.winner = null;
    this.particles = [];
    this.floats = [];
  }

  endRound(winner, loser) {
    this.roundWinner = winner;
    winner.roundsWon += 1;
    winner.pose = POSE.WIN;
    winner.poseT = 0;
    winner.move = null;
    loser.pose = POSE.KO;
    loser.poseT = 0;
    loser.move = null;
    this.screen = SCREEN_ROUND_END;
    this.screenT = 0;
    this.banner = winner.hp <= 0 ? 'DOUBLE K.O.!' : 'K.O.!';
    this.bannerSub = `${winner.def.name} memenangkan ronde ${this.round}`;
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = winner;
      this.screen = SCREEN_MATCH_END;
      this.banner = `${winner.def.name} MENANG!`;
      this.bannerSub = `${winner.def.title} — juara Silat Duel senja ini`;
    }
  }

  spawnSparks(x, y, color, n) {
    for (let i = 0; i < n; i += 1) {
      const a = this.random() * Math.PI * 2;
      const speed = 120 + this.random() * 260;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 60,
        life: 0.28 + this.random() * 0.22,
        maxLife: 0.5,
        size: 3 + this.random() * 5,
        color,
      });
    }
  }

  spawnDust(x, y, n) {
    for (let i = 0; i < n; i += 1) {
      this.particles.push({
        x: x + (this.random() - 0.5) * 40,
        y: y - this.random() * 6,
        vx: (this.random() - 0.5) * 90,
        vy: -20 - this.random() * 50,
        life: 0.4 + this.random() * 0.3,
        maxLife: 0.7,
        size: 4 + this.random() * 6,
        color: '#c9a06a',
      });
    }
  }

  /** Advance the fight one fixed step. `pads` holds each side's input. Returns event flags. */
  step(dt, pads) {
    this.screenT += dt;
    for (const leaf of this.leaves) {
      leaf.y += leaf.vy * dt;
      leaf.sway += dt * 1.4;
      leaf.x += Math.sin(leaf.sway) * 18 * dt;
      if (leaf.y > FIELD.groundY + 10) {
        leaf.y = -10;
        leaf.x = this.random() * FIELD.width;
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i -= 1) {
      const f = this.floats[i];
      f.life -= dt;
      f.y -= 42 * dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);

    if (this.screen === SCREEN_INTRO) {
      if (this.screenT > 1.5) {
        this.screen = SCREEN_PLAY;
        this.screenT = 0;
        this.banner = '';
      }
      return EVENT_NONE;
    }
    if (this.screen !== SCREEN_PLAY) return EVENT_NONE;

    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return EVENT_NONE;
    }

    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      const winner = this.p1.hp === this.p2.hp ? null : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
      if (winner) {
        const loser = winner === this.p1 ? this.p2 : this.p1;
        loser.hp = Math.max(0, loser.hp);
        this.endRound(winner, loser);
        return EVENT_ROUND_OVER | (this.winner ? EVENT_MATCH_OVER : 0);
      }
      // A drawn round: replay it, nobody scores.
      this.banner = 'SERI!';
      this.bannerSub = 'Ronde diulang';
      this.screen = SCREEN_ROUND_END;
      this.screenT = 0;
      this.roundWinner = null;
      return EVENT_ROUND_OVER;
    }

    let events = EVENT_NONE;
    events |= this.updateFighter(this.p1, pads[0], this.p2);
    events |= this.updateFighter(this.p2, pads[1], this.p1);
    this.separate(this.p1, this.p2);
    events |= this.resolveHits(this.p1, this.p2);
    events |= this.resolveHits(this.p2, this.p1);
    return events;
  }

  updateFighter(f, pad, foe) {
    f.poseT += STEP;
    const m = f.move ? MOVES[f.move] : null;
    const attackDone = m && f.poseT > m.startup + m.active + m.recover;

    // Face the opponent whenever free to act.
    if (!f.busy || attackDone) f.facing = foe.x >= f.x ? 1 : -1;

    if (attackDone) {
      f.move = null;
      f.pose = POSE.IDLE;
      f.poseT = 0;
      f.vx = 0;
    }
    if (f.pose === POSE.HIT && f.poseT > 0.32) {
      f.pose = POSE.IDLE;
      f.poseT = 0;
      f.vx = 0;
    }
    if (f.pose === POSE.BLOCK && f.poseT > 0.3) {
      f.pose = POSE.IDLE;
      f.poseT = 0;
    }

    if (f.busy) {
      // Attacks root the fighter, except the jurus dash.
      if (f.move !== 'special') f.vx = 0;
      else if (f.poseT > MOVES.special.startup + MOVES.special.active) f.vx = 0;
    } else if (f.onGround) {
      const wantBlock = pad.block;
      f.blocking = wantBlock;
      if (wantBlock) {
        f.pose = POSE.BLOCK;
        f.vx = 0;
      } else {
        f.blocking = false;
        const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
        f.vx = dir * FIGHTER.walkSpeed;
        if (dir !== 0) {
          f.pose = POSE.WALK;
          f.walkPhase += STEP * 11;
        } else if (f.pose !== POSE.IDLE) {
          f.pose = POSE.IDLE;
          f.poseT = 0;
        }
        if (pad.jump) {
          f.vy = -FIGHTER.jumpVelocity;
          f.onGround = false;
          f.pose = POSE.JUMP;
          f.poseT = 0;
          this.spawnDust(f.x, FIELD.groundY, 5);
          return EVENT_NONE;
        }
        if (pad.punch) f.startMove('punch');
        else if (pad.kick) f.startMove('kick');
        else if (pad.special && f.meter >= FIGHTER.maxMeter) f.startMove('special');
      }
    } else {
      // Air control: a little steering, and an air kick is allowed.
      const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
      f.vx = dir * FIGHTER.walkSpeed * 0.7;
      if (pad.kick && !f.move) f.startMove('kick');
    }

    // Gravity and the floor.
    f.vy += FIGHTER.gravity * STEP;
    f.x += f.vx * STEP;
    f.y += f.vy * STEP;
    if (f.y >= FIELD.groundY) {
      if (!f.onGround && f.vy > 300) this.spawnDust(f.x, FIELD.groundY, 4);
      f.y = FIELD.groundY;
      f.vy = 0;
      if (!f.onGround) {
        f.onGround = true;
        if (f.pose === POSE.JUMP) {
          f.pose = POSE.IDLE;
          f.poseT = 0;
        }
      }
    }
    f.x = Math.max(50, Math.min(FIELD.width - 50, f.x));
    return EVENT_NONE;
  }

  separate(a, b) {
    const minGap = (a.width + b.width) / 2 - 6;
    const gap = b.x - a.x;
    if (Math.abs(gap) < minGap && Math.abs(a.y - b.y) < 120) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
      a.x = Math.max(50, Math.min(FIELD.width - 50, a.x));
      b.x = Math.max(50, Math.min(FIELD.width - 50, b.x));
    }
  }

  resolveHits(att, vic) {
    if (!att.move || att.moveHitDone) return EVENT_NONE;
    const box = att.attackBox();
    if (!box) return EVENT_NONE;
    if (!boxesOverlap(box, vic.bodyBox)) return EVENT_NONE;
    att.moveHitDone = true;
    const m = MOVES[att.move];
    const result = vic.takeHit(att.move, att.x);
    att.meter = Math.min(FIGHTER.maxMeter, att.meter + m.meter);
    const hitX = vic.x - vic.facing * 20;
    const hitY = vic.y - 110;
    this.spawnSparks(hitX, hitY, result.blocked ? '#9fb7d8' : '#ffe066', result.blocked ? 6 : 14);
    this.floats.push(new FloatText(
      hitX, hitY - 14,
      result.blocked ? 'DITANGKIS!' : `-${result.damage}`,
      result.blocked ? '#bcd6f5' : '#ffe066',
    ));
    this.hitStop = att.move === 'special' ? 0.11 : att.move === 'kick' ? 0.08 : 0.05;
    this.shake = att.move === 'special' ? 1 : 0.55;
    if (result.ko) {
      this.endRound(att, vic);
      return EVENT_HIT | EVENT_KO | EVENT_ROUND_OVER | (this.winner ? EVENT_MATCH_OVER : 0);
    }
    return EVENT_HIT;
  }
}
