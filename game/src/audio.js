// Silat Duel — semua suara disintesis dengan WebAudio, tanpa file audio.
// AudioContext baru dibuat saat pemain pertama kali menekan tombol, supaya
// browser tidak memblokir suara sebelum ada interaksi.

let ctx = null;
let master = null;

function ensureContext() {
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  ctx = new AudioCtx();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

// Dipanggil saat ada interaksi keyboard pertama.
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') void c.resume();
}

// Satu nada osilator dengan selubung naik-turun.
function tone(freq, duration, type, volume, slideTo) {
  const c = ensureContext();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// Desis noise singkat lewat band-pass — untuk bunyi pukulan dan tendangan.
function noiseBurst(duration, filterFreq, volume) {
  const c = ensureContext();
  if (!c) return;
  const now = c.currentTime;
  const length = Math.max(1, Math.floor(c.sampleRate * duration));
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = c.createBufferSource();
  source.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const gain = c.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(now);
}

// Bunyi pukulan: tamparan tajam + dentuman rendah.
export function playPunch() {
  noiseBurst(0.09, 1800, 0.5);
  tone(160, 0.1, 'sine', 0.55, 70);
}

// Bunyi tendangan: lebih dalam dan berat dari pukulan.
export function playKick() {
  noiseBurst(0.13, 900, 0.6);
  tone(110, 0.16, 'sine', 0.7, 45);
}

// Bunyi menangkis: ketukan kayu pendek dan tinggi.
export function playBlock() {
  tone(620, 0.05, 'square', 0.16);
  tone(940, 0.04, 'triangle', 0.12);
}

// Bunyi lompat: desis naik.
export function playJump() {
  const c = ensureContext();
  if (!c) return;
  const now = c.currentTime;
  const length = Math.floor(c.sampleRate * 0.16);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (i / length) * 0.5;
  const source = c.createBufferSource();
  source.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(400, now);
  filter.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(now);
}

// Bunyi kendang: dua ketukan membran — "dang" rendah lalu "tak" tinggi.
// Dipakai saat ronde dimulai.
export function playKendang() {
  tone(150, 0.22, 'sine', 0.8, 55);
  noiseBurst(0.05, 2600, 0.25);
  setTimeout(() => {
    tone(210, 0.14, 'sine', 0.6, 90);
    noiseBurst(0.04, 3200, 0.2);
  }, 260);
}

// Bunyi gong: beberapa nada tidak harmonis yang meluruh panjang.
// Dipakai saat K.O.
export function playGong() {
  const c = ensureContext();
  if (!c) return;
  const partials = [
    [98, 0.5],
    [147, 0.32],
    [196, 0.28],
    [261, 0.18],
    [392, 0.1],
  ];
  for (const [freq, volume] of partials) {
    tone(freq, 2.2, 'sine', volume);
  }
  noiseBurst(0.3, 300, 0.15);
}

// Bunyi jurus kilat: desing naik lalu dentuman.
export function playSpecial() {
  tone(220, 0.25, 'sawtooth', 0.22, 880);
  noiseBurst(0.2, 1400, 0.35);
  setTimeout(() => playKick(), 180);
}
