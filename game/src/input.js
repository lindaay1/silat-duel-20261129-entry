// Silat Duel — keadaan keyboard.
// Mencatat tombol yang sedang ditahan dan tombol yang baru saja ditekan
// (tekanan tepi), supaya satu ketukan tombol hanya memicu satu aksi.
// Lompat punya antrean sendiri: satu ketukan lompat disimpan sampai dunia
// memakainya (sekali, saat petarung di tanah), supaya ketukan yang datang
// saat petarung belum netral (misalnya baru lepas menangkis) tidak hilang
// begitu saja di antara frame.

import { KEYS } from './config.js';

const JUMP_KEYS = new Set([KEYS.p1.jump, KEYS.p2.jump]);

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const jumpQueue = new Set();

  function onKeyDown(event) {
    // Panah dan spasi jangan menggulung halaman.
    if (event.code.startsWith('Arrow') || event.code === 'Space') {
      event.preventDefault();
    }
    if (!event.repeat) {
      pressed.add(event.code);
      if (JUMP_KEYS.has(event.code)) jumpQueue.add(event.code);
    }
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    // Apakah tombol ini sedang ditahan?
    isHeld(code) {
      return held.has(code);
    },
    // Apakah tombol ini baru ditekan sejak frame terakhir?
    wasPressed(code) {
      return pressed.has(code);
    },
    // Apakah ada ketukan lompat yang mengantre untuk tombol ini?
    // Hanya mengintip, tidak memakai antrean.
    jumpQueued(code) {
      return jumpQueue.has(code);
    },
    // Memakai satu ketukan lompat yang mengantre (sekali saja).
    consumeJump(code) {
      const queued = jumpQueue.has(code);
      jumpQueue.delete(code);
      return queued;
    },
    // Mengosongkan antrean lompat (misalnya saat ronde baru dimulai).
    clearJumpQueue() {
      jumpQueue.clear();
    },
    // Dipanggil di akhir tiap frame: tekanan tepi hanya berlaku satu frame.
    endFrame() {
      pressed.clear();
    },
    // Untuk tes otomatis: menekan tombol tanpa keyboard sungguhan.
    injectDown(code) {
      if (!held.has(code)) {
        pressed.add(code);
        if (JUMP_KEYS.has(code)) jumpQueue.add(code);
      }
      held.add(code);
    },
    injectUp(code) {
      held.delete(code);
    },
  };
}
