// Silat Duel — logika arena dan pertarungan.
// Dunia ini data polos (tanpa DOM dan tanpa audio): main.js yang memanggil
// update tiap frame, render.js yang menggambarnya, audio.js yang membunyikannya.

import { CFG } from './config.js';

const MOVE_DATA = {
  punch: CFG.punch,
  kick: CFG.kick,
  special: CFG.special,
};

function makeFighter(id, def, x, facing) {
  return {
    id,
    name: def.name,
    colors: def,
    x,
    y: CFG.groundY,
    vx: 0,
    vy: 0,
    facing,
    state: 'idle',
    stateFrame: 0,
    hp: CFG.maxHealth,
    meter: 0,
    wins: 0,
    onGround: true,
    attackHasHit: false,
    trail: [],
  };
}

export function createWorld() {
  const world = {
    round: 1,
    timerFrames: CFG.roundSeconds * 60,
    hitstop: 0,
    sparks: [],
    floats: [],
    roundResult: null,
    fighters: [
      makeFighter('p1', CFG.raka, 340, 1),
      makeFighter('p2', CFG.sinta, 620, -1),
    ],
  };
  return world;
}

// Awal pertandingan baru: kemenangan dihapus, ronde kembali ke 1.
export function resetMatch(world) {
  world.round = 1;
  for (const f of world.fighters) f.wins = 0;
  resetRound(world);
}

// Awal ronde baru: posisi, nyawa dan meter diulang, timer penuh.
export function resetRound(world) {
  world.timerFrames = CFG.roundSeconds * 60;
  world.hitstop = 0;
  world.sparks = [];
  world.floats = [];
  world.roundResult = null;
  const [a, b] = world.fighters;
  Object.assign(a, {
    x: 340, y: CFG.groundY, vx: 0, vy: 0, facing: 1,
    state: 'idle', stateFrame: 0, hp: CFG.maxHealth, meter: 0,
    onGround: true, attackHasHit: false, trail: [],
  });
  Object.assign(b, {
    x: 620, y: CFG.groundY, vx: 0, vy: 0, facing: -1,
    state: 'idle', stateFrame: 0, hp: CFG.maxHealth, meter: 0,
    onGround: true, attackHasHit: false, trail: [],
  });
}

// Percikan bintang di titik benturan.
export function spawnSparks(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const speed = 2 + Math.random() * 4.5;
    world.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 14 + Math.floor(Math.random() * 8),
      maxLife: 22,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

// Angka damage yang melayang ke atas lalu menghilang.
export function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 40 });
}

function startAttack(fighter, moveName) {
  const move = MOVE_DATA[moveName];
  fighter.state = moveName;
  fighter.stateFrame = move.startup + move.active + move.recover;
  fighter.attackHasHit = false;
  fighter.vx = 0;
  if (moveName === 'special') {
    fighter.meter = 0;
    fighter.trail = [];
  }
}

function activeFrames(fighter, moveName) {
  const move = MOVE_DATA[moveName];
  const elapsed = move.startup + move.active + move.recover - fighter.stateFrame;
  return elapsed >= move.startup && elapsed < move.startup + move.active;
}

function applyHit(world, attacker, defender, moveName, sfx) {
  const move = MOVE_DATA[moveName];
  const blocked = defender.state === 'block' && defender.onGround
    && defender.facing === -attacker.facing;
  const hitX = defender.x - attacker.facing * 20;
  const hitY = defender.y - 62;

  if (blocked) {
    defender.hp = Math.max(0, defender.hp - CFG.chipDamage);
    defender.vx = attacker.facing * 1.5;
    spawnSparks(world, hitX, hitY, '#9fd8ff', 5);
    addFloat(world, hitX, hitY - 14, `-${CFG.chipDamage}`, '#bfe6ff');
    world.hitstop = 2;
    if (sfx.block) sfx.block();
  } else {
    defender.hp = Math.max(0, defender.hp - move.damage);
    defender.state = 'hit';
    defender.stateFrame = move.hitstun;
    defender.vx = attacker.facing * move.knockback;
    defender.vy = moveName === 'special' ? -3 : 0;
    if (moveName === 'special') defender.onGround = false;
    spawnSparks(world, hitX, hitY, '#ffd54f', moveName === 'special' ? 16 : 9);
    addFloat(world, hitX, hitY - 14, `-${move.damage}`, '#ffecb3');
    attacker.meter = Math.min(CFG.maxMeter, attacker.meter + move.meterGain);
    defender.meter = Math.min(CFG.maxMeter, defender.meter + CFG.meterOnHitTaken);
    world.hitstop = move.hitstop;
    if (moveName === 'punch' && sfx.punch) sfx.punch();
    if (moveName === 'kick' && sfx.kick) sfx.kick();
    if (moveName === 'special' && sfx.special) sfx.special();
  }
  attacker.attackHasHit = true;

  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateFrame = 0;
    world.roundResult = { type: 'ko', winner: attacker, loser: defender };
  }
}

function tryHit(world, attacker, defender, moveName, sfx) {
  if (attacker.attackHasHit) return;
  const move = MOVE_DATA[moveName];
  const dx = (defender.x - attacker.x) * attacker.facing;
  const dy = Math.abs(defender.y - attacker.y);
  if (dx > -8 && dx < move.range + CFG.fighterHalfWidth && dy < 70) {
    applyHit(world, attacker, defender, moveName, sfx);
  }
}

function updateParticles(world) {
  for (const s of world.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.12;
    s.life--;
  }
  world.sparks = world.sparks.filter((s) => s.life > 0);
  for (const f of world.floats) {
    f.y -= 0.9;
    f.life--;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
}

function controlFighter(world, fighter, foe, keys, sfx) {
  const onGround = fighter.onGround;

  // Arah hadap mengikuti lawan saat tidak sedang menyerang atau terpukul.
  if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block') {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  if (fighter.state === 'hit' || fighter.state === 'ko' || fighter.state === 'win') {
    return;
  }

  if (fighter.state === 'punch' || fighter.state === 'kick') {
    if (activeFrames(fighter, fighter.state)) tryHit(world, fighter, foe, fighter.state, sfx);
    return;
  }

  if (fighter.state === 'dash') {
    if (activeFrames(fighter, 'special')) {
      fighter.vx = fighter.facing * CFG.special.dashSpeed;
      fighter.trail.push({ x: fighter.x, y: fighter.y, life: 10 });
      tryHit(world, fighter, foe, 'special', sfx);
    } else {
      fighter.vx = 0;
    }
    return;
  }

  if (fighter.state === 'block') {
    if (!keys.block) fighter.state = 'idle';
    return;
  }

  if (fighter.state === 'jump') {
    return;
  }

  // Keadaan netral: jalan, lompat, menangkis, atau menyerang.
  if (keys.punch && onGround) {
    startAttack(fighter, 'punch');
    return;
  }
  if (keys.kick && onGround) {
    startAttack(fighter, 'kick');
    return;
  }
  if (keys.special && onGround && fighter.meter >= CFG.special.meterCost) {
    startAttack(fighter, 'special');
    if (sfx.special) sfx.special();
    return;
  }
  if (keys.block && onGround) {
    fighter.state = 'block';
    fighter.vx = 0;
    return;
  }
  if (keys.jump && onGround) {
    fighter.vy = CFG.jumpVelocity;
    fighter.onGround = false;
    fighter.state = 'jump';
    if (keys.jumpConsume) keys.jumpConsume();
    if (sfx.jump) sfx.jump();
    return;
  }
  if (keys.left || keys.right) {
    fighter.state = 'walk';
    if (keys.left && !keys.right) fighter.vx = -CFG.walkSpeed;
    else if (keys.right && !keys.left) fighter.vx = CFG.walkSpeed;
    else fighter.vx = 0;
  } else {
    fighter.state = 'idle';
    fighter.vx = 0;
  }
}

function stepFighter(fighter) {
  // Hitung mundur durasi keadaan.
  if (fighter.stateFrame > 0) {
    fighter.stateFrame--;
    if (fighter.stateFrame === 0) {
      if (fighter.state === 'hit') fighter.state = 'idle';
      else if (fighter.state === 'punch' || fighter.state === 'kick' || fighter.state === 'dash') fighter.state = 'idle';
    }
  }

  // Fisika: gravitasi dan pendaratan.
  if (!fighter.onGround) {
    fighter.vy += CFG.gravity;
    fighter.y += fighter.vy;
    if (fighter.y >= CFG.groundY) {
      fighter.y = CFG.groundY;
      fighter.vy = 0;
      fighter.onGround = true;
      if (fighter.state === 'jump') fighter.state = 'idle';
    }
  }

  // Gerakan mendatar, termasuk dorongan saat terpukul.
  fighter.x += fighter.vx;
  if (fighter.state === 'hit' || fighter.state === 'ko') {
    fighter.vx *= 0.86;
    if (Math.abs(fighter.vx) < 0.1) fighter.vx = 0;
  }
  fighter.x = Math.max(CFG.leftWall, Math.min(CFG.rightWall, fighter.x));

  for (const t of fighter.trail) t.life--;
  fighter.trail = fighter.trail.filter((t) => t.life > 0);
}

function separateFighters(a, b) {
  const minGap = CFG.fighterHalfWidth * 2 - 8;
  const dx = b.x - a.x;
  const dy = Math.abs(b.y - a.y);
  if (dy > 60) return;
  if (Math.abs(dx) < minGap) {
    const push = (minGap - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(CFG.leftWall, a.x - push * dir);
    b.x = Math.min(CFG.rightWall, b.x + push * dir);
  }
}

// Satu frame pertarungan. `inputs` berisi kunci tiap pemain:
// { p1: {left,right,jump,block,punch,kick,special}, p2: {...} }
// `sfx` berisi fungsi suara (boleh kosong).
export function updateFight(world, inputs, sfx = {}) {
  if (world.roundResult) return;

  if (world.hitstop > 0) {
    world.hitstop--;
    updateParticles(world);
    return;
  }

  const [a, b] = world.fighters;
  controlFighter(world, a, b, inputs.p1, sfx);
  controlFighter(world, b, a, inputs.p2, sfx);
  stepFighter(a);
  stepFighter(b);
  separateFighters(a, b);
  updateParticles(world);

  // Timer habis: yang nyawanya lebih banyak menang; seri berarti ulang ronde.
  world.timerFrames--;
  if (world.timerFrames <= 0) {
    if (a.hp === b.hp) {
      world.roundResult = { type: 'draw', winner: null, loser: null };
    } else {
      const winner = a.hp > b.hp ? a : b;
      const loser = winner === a ? b : a;
      loser.state = 'ko';
      world.roundResult = { type: 'time', winner, loser };
    }
  }
}

// Setelah ronde selesai: pemenang mengangkat tangan, yang kalah terkapar.
export function settleRound(world) {
  if (!world.roundResult) return;
  const { winner, loser } = world.roundResult;
  if (winner) {
    winner.wins++;
    winner.state = 'win';
    winner.stateFrame = 0;
  }
  if (loser) {
    loser.state = 'ko';
    loser.stateFrame = 0;
  }
}
