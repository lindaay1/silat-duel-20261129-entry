// Silat Duel — pengaturan dasar permainan.
// Semua angka gameplay (kecepatan, damage, jangkauan, waktu) tinggal di sini,
// supaya penyeimbangannya bisa diubah tanpa menyentuh logika di world.js.

export const CFG = {
  // Ukuran arena dan panggung.
  width: 960,
  height: 540,
  groundY: 462,
  leftWall: 56,
  rightWall: 904,

  // Fisika.
  gravity: 0.9,
  jumpVelocity: -13.5,
  walkSpeed: 3.4,
  fighterHalfWidth: 26,

  // Aturan ronde.
  roundSeconds: 60,
  roundsToWin: 2,
  introFrames: 110,
  roundEndFrames: 150,
  matchEndFrames: 300,

  // Nyawa dan meter jurus.
  maxHealth: 100,
  maxMeter: 100,
  meterOnHitDealt: 10,
  meterOnHitTaken: 4,
  chipDamage: 1,

  // Pukulan: cepat, dekat, ringan.
  punch: {
    startup: 4,
    active: 3,
    recover: 9,
    range: 54,
    damage: 6,
    hitstop: 4,
    knockback: 2.5,
    hitstun: 14,
    meterGain: 9,
  },

  // Tendangan: lebih lambat, lebih jauh, lebih sakit.
  kick: {
    startup: 8,
    active: 4,
    recover: 15,
    range: 78,
    damage: 10,
    hitstop: 6,
    knockback: 5,
    hitstun: 20,
    meterGain: 13,
  },

  // Jurus kilat: dash cepat, damage besar, butuh meter penuh.
  special: {
    startup: 6,
    active: 14,
    recover: 18,
    range: 62,
    damage: 20,
    hitstop: 9,
    knockback: 9,
    hitstun: 30,
    dashSpeed: 11,
    meterCost: 100,
  },

  // Warna kedua pesilat.
  raka: {
    name: 'RAKA',
    cloth: '#c62828',
    clothDark: '#8e1b1b',
    sash: '#ffb300',
    skin: '#e8b98a',
    hair: '#1c1410',
    accent: '#ff5252',
  },
  sinta: {
    name: 'SINTA',
    cloth: '#1565c0',
    clothDark: '#0d3f7c',
    sash: '#7ee0d2',
    skin: '#eec39a',
    hair: '#241a12',
    accent: '#40c4ff',
  },
};

// Tombol keyboard. Pemain 1 di kiri keyboard, pemain 2 di kanan.
export const KEYS = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    punch: 'KeyF',
    kick: 'KeyG',
    special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    punch: 'Comma',
    kick: 'Period',
    special: 'Slash',
  },
};

// Nama tombol yang ramah dibaca, untuk layar judul dan README.
export const KEY_LABELS = {
  p1: [
    ['A / D', 'bergerak'],
    ['W', 'lompat'],
    ['S', 'menangkis'],
    ['F', 'pukul'],
    ['G', 'tendang'],
    ['H', 'jurus kilat'],
  ],
  p2: [
    ['← / →', 'bergerak'],
    ['↑', 'lompat'],
    ['↓', 'menangkis'],
    [',', 'pukul'],
    ['.', 'tendang'],
    ['/', 'jurus kilat'],
  ],
};
