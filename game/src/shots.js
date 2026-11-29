// Silat Duel — adegan otomatis untuk screenshot.
// Setiap adegan menyusun dunia ke satu pose yang sama setiap kali diambil
// (benih tetap), lalu main.js menggambar satu frame darinya. Tidak ada
// gambar palsu: semua yang terlihat adalah hasil render kode game sendiri.

import { CFG } from './config.js';
import { makeRng, range } from './random.js';
import { resetRound, spawnSparks, addFloat } from './world.js';

// Menyiapkan dunia untuk satu adegan. Mengembalikan fase yang harus digambar.
export function setupShot(world, name, seed = 7) {
  const rng = makeRng(seed);
  resetRound(world);

  if (name === 'start') {
    // Layar judul: kedua pesilat berdiri di pendopo.
    world.fighters[0].x = 360;
    world.fighters[1].x = 600;
    return 'title';
  }

  if (name === 'fight') {
    // Tengah pertarungan: keduanya menendang, percikan di tengah.
    const [a, b] = world.fighters;
    a.x = 430;
    b.x = 530;
    a.facing = 1;
    b.facing = -1;
    a.state = 'kick';
    a.stateFrame = CFG.kick.startup + 1;
    b.state = 'kick';
    b.stateFrame = CFG.kick.startup + 1;
    a.hp = 78;
    b.hp = 64;
    a.meter = 55;
    b.meter = 40;
    world.timerFrames = 47 * 60;
    for (let i = 0; i < 10; i++) {
      world.sparks.push({
        x: 480 + range(rng, -14, 14),
        y: 400 + range(rng, -14, 14),
        vx: range(rng, -3, 3),
        vy: range(rng, -3, 1),
        life: 16,
        maxLife: 22,
        color: i % 2 ? '#ffd54f' : '#fff3c4',
        size: range(rng, 2, 5),
      });
    }
    addFloat(world, 470, 360, '-10', '#ffecb3');
    return 'fight';
  }

  if (name === 'special') {
    // Jurus kilat: Raka melesat dengan aura, Sinta menangkis.
    const [a, b] = world.fighters;
    a.x = 400;
    b.x = 540;
    a.facing = 1;
    b.facing = -1;
    a.state = 'dash';
    a.stateFrame = CFG.special.startup + CFG.special.active - 4;
    a.meter = 0;
    a.trail = [
      { x: 330, y: CFG.groundY, life: 8 },
      { x: 355, y: CFG.groundY, life: 9 },
      { x: 380, y: CFG.groundY, life: 10 },
    ];
    b.state = 'block';
    b.meter = 62;
    a.hp = 88;
    b.hp = 71;
    world.timerFrames = 32 * 60;
    spawnSparks(world, 505, 400, '#ffd54f', 6);
    return 'fight';
  }

  if (name === 'ko') {
    // Banner K.O.: Sinta terkapar, Raka mengangkat tangan, pip terisi.
    const [a, b] = world.fighters;
    a.x = 380;
    b.x = 560;
    a.facing = 1;
    b.facing = -1;
    a.state = 'win';
    a.wins = 1;
    a.hp = 42;
    a.meter = 30;
    b.state = 'ko';
    b.hp = 0;
    b.meter = 55;
    world.timerFrames = 0;
    world.roundResult = { type: 'ko', winner: a, loser: b };
    for (let i = 0; i < 12; i++) {
      world.sparks.push({
        x: 560 + range(rng, -26, 26),
        y: 400 + range(rng, -20, 20),
        vx: range(rng, -2, 2),
        vy: range(rng, -2, 1),
        life: 18,
        maxLife: 22,
        color: '#ffd54f',
        size: range(rng, 2, 5),
      });
    }
    addFloat(world, 540, 350, '-20', '#ffecb3');
    return 'roundEnd';
  }

  return 'title';
}
