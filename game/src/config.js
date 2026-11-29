// Silat Duel — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales
// it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A round lasts this long; the timer running out ends the round. */
export const ROUND_SECONDS = 60;

/** Rounds a fighter must win to take the match (best of 3). */
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 62,
  height: 158,
  walkSpeed: 320,
  jumpVelocity: 880,
  gravity: 2600,
  maxHp: 100,
  maxMeter: 100,
};

/**
 * Each move: how far it reaches from the fighter's front edge, how much
 * it hurts, how long it takes to come out / stay out / recover (seconds),
 * how far it shoves the victim, and how much jurus meter it builds.
 * Pukulan is quick and close; tendangan is slower and longer; jurus
 * kilat is a dashing strike that needs a full meter.
 */
export const MOVES = {
  punch: { range: 82, damage: 6, startup: 0.09, active: 0.07, recover: 0.16, knockback: 60, meter: 9 },
  kick: { range: 118, damage: 10, startup: 0.16, active: 0.08, recover: 0.26, knockback: 150, meter: 13 },
  special: { range: 150, damage: 20, startup: 0.2, active: 0.14, recover: 0.34, knockback: 320, meter: 0, dashSpeed: 980 },
};

export const BLOCK_CHIP = 1;

export const PALETTE = {
  skyTop: '#2b1a4e',
  skyMid: '#b83a5e',
  skyLow: '#ff9a3d',
  sun: '#ffd76a',
  sunGlow: 'rgba(255, 190, 90, 0.45)',
  terraceFar: '#3f6b3a',
  terraceNear: '#2c5230',
  palm: '#1d3a24',
  pillar: '#5a3a22',
  pillarDark: '#3e2817',
  floor: '#8a5a33',
  floorDark: '#6e4525',
  floorLine: '#5a3a1e',
  lantern: '#ffca5f',
  lanternGlow: 'rgba(255, 190, 80, 0.35)',
  panel: 'rgba(20, 10, 30, 0.72)',
  text: '#fff3d6',
  muted: '#d8b98a',
  raka: '#d43d2a',
  rakaDark: '#8f2418',
  rakaSkin: '#c98a5a',
  sinta: '#2a6fd4',
  sintaDark: '#173f8f',
  sintaSkin: '#e0aa7a',
  hpFull: '#7ddc4f',
  hpMid: '#ffc93d',
  hpLow: '#ff4d3d',
  hpBack: 'rgba(0, 0, 0, 0.55)',
  meter: '#ffd23d',
  meterFull: '#ffe98a',
  spark: '#ffe066',
  ko: '#ff2e1f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
