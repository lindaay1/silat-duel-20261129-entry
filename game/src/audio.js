// Small sounds, all synthesized with WebAudio — no audio files.
// A thwack for punches, a deeper one for kicks, a wooden block knock,
// a whoosh for jumps, a low gong for K.O., and a kendang-style drum
// roll plus pentatonic plucks when a round begins.
export class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  /** Browsers only let sound start after a gesture; call on first input. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, gain, filterFreq) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  punch() {
    this.noise(0.09, 0.5, 900);
    this.tone(180, 0.09, 'square', 0.22, 70);
  }

  kick() {
    this.noise(0.14, 0.6, 500);
    this.tone(120, 0.14, 'square', 0.28, 45);
  }

  block() {
    this.tone(320, 0.06, 'triangle', 0.25, 240);
    this.noise(0.05, 0.25, 2000);
  }

  jump() {
    this.noise(0.12, 0.12, 1400);
  }

  special() {
    this.noise(0.3, 0.4, 3000);
    this.tone(520, 0.3, 'sawtooth', 0.16, 1560);
  }

  /** A low gong: a deep sine with a long tail, for the K.O. */
  gong() {
    this.tone(98, 1.4, 'sine', 0.5, 49);
    this.tone(147, 1.1, 'sine', 0.25, 73);
    this.noise(0.5, 0.2, 300);
  }

  /** Kendang-ish drum hits plus a five-note pluck, for round starts. */
  roundStart() {
    const drums = [0, 0.12, 0.24, 0.42];
    drums.forEach((at, i) => {
      setTimeout(() => {
        this.tone(i === 3 ? 220 : 140, 0.12, 'sine', 0.4, 60);
        this.noise(0.06, 0.3, 800);
      }, at * 1000);
    });
    [523, 587, 659, 784, 880].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.35, 'triangle', 0.14), (0.55 + i * 0.09) * 1000);
    });
  }

  uiClick() {
    this.tone(660, 0.07, 'triangle', 0.18, 880);
  }
}
