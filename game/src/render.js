// Draws Silat Duel: a pendopo at sunset over rice terraces, two pesilat
// with distinct silhouettes and colours, health and jurus meters, hit
// sparks, and the title / round / K.O. / winner screens.
import { FIELD, FIGHTER, PALETTE } from './config.js';
import { SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

  // Low sun with a warm glow, sinking behind the terraces.
  ctx.save();
  ctx.fillStyle = PALETTE.sunGlow;
  ctx.beginPath();
  ctx.arc(640, 470, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(640, 470, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rice terraces, far then near, with a few palm silhouettes.
  ctx.fillStyle = PALETTE.terraceFar;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  for (let x = 0; x <= FIELD.width; x += 80) ctx.lineTo(x, 505 + Math.sin(x * 0.01) * 14);
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.lineTo(0, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.terraceNear;
  ctx.beginPath();
  ctx.moveTo(0, 570);
  for (let x = 0; x <= FIELD.width; x += 64) ctx.lineTo(x, 558 + Math.sin(x * 0.013 + 2) * 12);
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.lineTo(0, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  drawPalm(ctx, 120, 560, 0.9);
  drawPalm(ctx, 1170, 575, 1.05);
  drawPalm(ctx, 90, 585, 0.6);

  // Pendopo floor: wooden planks.
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.floorDark;
  for (let y = FIELD.groundY + 18; y < FIELD.height; y += 26) ctx.fillRect(0, y, FIELD.width, 3);
  ctx.fillStyle = PALETTE.floorLine;
  for (let x = 60; x < FIELD.width; x += 120) ctx.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);

  // Pillars and hanging lanterns at both edges.
  for (const px of [36, FIELD.width - 36]) {
    ctx.fillStyle = PALETTE.pillarDark;
    ctx.fillRect(px - 14, 150, 28, FIELD.groundY - 150);
    ctx.fillStyle = PALETTE.pillar;
    ctx.fillRect(px - 10, 150, 20, FIELD.groundY - 150);
    ctx.fillStyle = PALETTE.pillarDark;
    ctx.fillRect(px - 22, 138, 44, 16);
    const sway = Math.sin(t * 1.2 + px) * 4;
    ctx.strokeStyle = '#2a1a0e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, 200);
    ctx.lineTo(px + sway, 236);
    ctx.stroke();
    ctx.save();
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.beginPath();
    ctx.arc(px + sway, 252, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath();
    ctx.ellipse(px + sway, 252, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a33d12';
    ctx.fillRect(px + sway - 13, 246, 26, 4);
    ctx.fillRect(px + sway - 13, 256, 26, 4);
    ctx.restore();
  }
}

function drawPalm(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = PALETTE.palm;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(8, -40, 26, -62);
  ctx.stroke();
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i += 1) {
    const a = -Math.PI * (0.08 + i * 0.16);
    ctx.beginPath();
    ctx.moveTo(26, -62);
    ctx.quadraticCurveTo(26 + Math.cos(a) * 34, -62 + Math.sin(a) * 26 - 8, 26 + Math.cos(a) * 52, -62 + Math.sin(a) * 40 + 14);
    ctx.stroke();
  }
  ctx.restore();
}

/** One fighter, drawn procedurally: head, torso, sash, sarong, limbs. */
function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const bob = f.pose === 'idle' || f.pose === 'block' ? Math.sin(t * 3 + (d.name === 'RAKA' ? 0 : 2)) * 2 : 0;
  const groundY = f.y;
  const floorY = FIELD.groundY;
  const hipY = groundY - 78 + bob * 0.4;
  const shoulderY = hipY - 46;
  const headY = shoulderY - 26;
  const cx = f.x;

  ctx.save();
  ctx.translate(cx, 0);
  ctx.scale(dir, 1);

  // A soft shadow on the floor (it stays on the floor even mid-jump).
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, floorY + 4, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const skin = d.skin;
  const cloth = d.color;
  const dark = d.dark;

  // Legs (sarong + feet), posed by state.
  ctx.lineCap = 'round';
  const step = f.pose === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
  const lift = f.pose === 'jump' ? -14 : 0;
  if (f.pose === 'ko') {
    // Lying flat on the floor.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-58, groundY - 10);
    ctx.lineTo(58, groundY - 10);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(66, groundY - 12, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.arc(66, groundY - 12, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('× ×', 66, groundY - 34);
    ctx.restore();
    return;
  }
  // Back leg, front leg.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-14 - step, groundY - 4 + lift * 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(16 + step, groundY - 4 + lift * 0.4);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(-14 - step, groundY - 4 + lift * 0.4, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(16 + step, groundY - 4 + lift * 0.4, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.pose === 'kick') {
    // The kicking leg shoots forward, high.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(52, hipY - 22);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(56, hipY - 22, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso: kebaya / bare chest with sash.
  ctx.fillStyle = cloth;
  roundRect(ctx, -19, shoulderY, 38, 52, 10);
  ctx.fill();
  ctx.fillStyle = d.sash;
  ctx.save();
  ctx.translate(0, shoulderY + 26);
  ctx.rotate(-0.5);
  ctx.fillRect(-22, -6, 44, 12);
  ctx.restore();

  // Arms, posed by state.
  const guardY = shoulderY + 18;
  ctx.strokeStyle = skin;
  ctx.lineWidth = 11;
  if (f.pose === 'punch') {
    // Rear arm guards, front arm extended.
    ctx.beginPath();
    ctx.moveTo(-6, guardY);
    ctx.lineTo(-20, guardY + 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, guardY);
    ctx.lineTo(52, guardY - 6);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(55, guardY - 6, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.pose === 'block') {
    ctx.beginPath();
    ctx.moveTo(-8, guardY);
    ctx.lineTo(22, guardY - 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, guardY + 6);
    ctx.lineTo(24, guardY + 8);
    ctx.stroke();
  } else if (f.pose === 'win') {
    ctx.beginPath();
    ctx.moveTo(-8, guardY);
    ctx.lineTo(-24, guardY + 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, guardY);
    ctx.lineTo(22, guardY - 44);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(23, guardY - 47, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.pose === 'special') {
    ctx.beginPath();
    ctx.moveTo(-8, guardY);
    ctx.lineTo(-22, guardY + 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, guardY);
    ctx.lineTo(46, guardY - 2);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(49, guardY - 2, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Guard: both fists up.
    const lean = f.pose === 'hit' ? -8 : 0;
    ctx.beginPath();
    ctx.moveTo(-8, guardY);
    ctx.lineTo(10 + lean, guardY - 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, guardY + 4);
    ctx.lineTo(20 + lean, guardY - 8);
    ctx.stroke();
  }

  // Head: Raka wears a red headband with tails; Sinta a sanggul bun.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(2, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (d.name === 'RAKA') {
    ctx.fillStyle = cloth;
    ctx.fillRect(-13, headY - 12, 30, 7);
    ctx.fillRect(-16, headY - 6, 5, 16);
    ctx.fillRect(-22, headY - 4, 5, 20);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(9, headY - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-4, headY - 13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.arc(-4, headY - 13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.arc(-4, headY - 13, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(9, headY - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes: closed in pain when hit.
  if (f.pose === 'hit') {
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(5, headY - 4);
    ctx.lineTo(13, headY - 4);
    ctx.stroke();
  }
  ctx.restore();

  // Jurus aura while dashing.
  if (f.pose === 'special') {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = d.sash;
    ctx.beginPath();
    ctx.ellipse(f.x - dir * 30, f.y - 80, 46, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHealthBar(ctx, f, x, y, w, alignRight) {
  const hpFrac = f.hp / FIGHTER.maxHp;
  const color = hpFrac > 0.5 ? PALETTE.hpFull : hpFrac > 0.25 ? PALETTE.hpMid : PALETTE.hpLow;
  ctx.save();
  ctx.fillStyle = PALETTE.hpBack;
  roundRect(ctx, x, y, w, 26, 6);
  ctx.fill();
  const bw = (w - 6) * hpFrac;
  ctx.fillStyle = color;
  if (alignRight) roundRect(ctx, x + 3 + (w - 6 - bw), y + 3, bw, 20, 4);
  else roundRect(ctx, x + 3, y + 3, bw, 20, 4);
  ctx.fill();
  // Ghost of damage taken: a white flash line at the old edge is skipped;
  // instead the border reads clearly at a glance.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 26, 6);
  ctx.stroke();

  // Name + round pips.
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px ' + '"Trebuchet MS", sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(`${f.def.name} — ${f.def.title}`, alignRight ? x + w : x, y + 50);
  for (let i = 0; i < 2; i += 1) {
    const px = alignRight ? x + w - 14 - i * 30 : x + 14 + i * 30;
    ctx.beginPath();
    ctx.arc(px, y + 68, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < f.roundsWon ? '#ffd23d' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Jurus meter below the health bar.
  const mw = w * 0.7;
  const mx = alignRight ? x + w - mw : x;
  const my = y + 84;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, mx, my, mw, 12, 6);
  ctx.fill();
  const mFrac = f.meter / FIGHTER.maxMeter;
  ctx.fillStyle = mFrac >= 1 ? PALETTE.meterFull : PALETTE.meter;
  if (mFrac > 0) {
    roundRect(ctx, alignRight ? mx + mw - mw * mFrac : mx, my, mw * mFrac, 12, 6);
    ctx.fill();
  }
  if (mFrac >= 1) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText('JURUS SIAP!', alignRight ? mx + mw : mx, my + 26);
  }
  ctx.restore();
}

function drawTimer(ctx, world) {
  const cx = FIELD.width / 2;
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.arc(cx, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = world.timer <= 10 ? '#ff6b5e' : PALETTE.text;
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(world.timer)), cx, 54);
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const t = Math.min(1, world.screenT * 3);
  ctx.save();
  ctx.globalAlpha = t;
  ctx.textAlign = 'center';
  ctx.fillStyle = world.screen === SCREEN_MATCH_END || world.screen === SCREEN_ROUND_END ? PALETTE.ko : PALETTE.text;
  ctx.font = `900 ${world.screen === SCREEN_TITLE ? 64 : 84}px "Trebuchet MS", sans-serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText(world.banner, FIELD.width / 2, 300);
  ctx.shadowBlur = 0;
  if (world.bannerSub) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = '28px "Trebuchet MS", sans-serif';
    ctx.fillText(world.bannerSub, FIELD.width / 2, 348);
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Hit sparks: star bursts.
  for (const p of world.particles) {
    if (p.color !== '#ffe066') continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - p.size * 2, p.y);
    ctx.lineTo(p.x + p.size * 2, p.y);
    ctx.moveTo(p.x, p.y - p.size * 2);
    ctx.lineTo(p.x, p.y + p.size * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const f of world.floats) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life / 0.4);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawControlsPanel(ctx) {
  const x = FIELD.width / 2 - 430;
  const y = 430;
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, 860, 190, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DUA PEMAIN, SATU KEYBOARD', FIELD.width / 2, y + 34);
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23d';
  ctx.fillText('RAKA (merah)', x + 40, y + 72);
  ctx.fillText('SINTA (biru)', x + 470, y + 72);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('A / D gerak   W lompat   S blok', x + 40, y + 102);
  ctx.fillText('F pukul   G tendang   H jurus kilat', x + 40, y + 132);
  ctx.fillText('← / → gerak   ↑ lompat   ↓ blok', x + 470, y + 102);
  ctx.fillText(', pukul   . tendang   / jurus kilat', x + 470, y + 132);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillText('Pukul cepat & dekat · tendang lebih jauh & sakit · jurus kilat butuh meter penuh · blok menahan serangan', FIELD.width / 2, y + 168);
  ctx.restore();
}

export function render(ctx, world, t) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 6;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, t);
  // Drifting leaves over the stage.
  ctx.fillStyle = 'rgba(180, 220, 140, 0.7)';
  for (const leaf of world.leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(Math.sin(leaf.sway) * 0.6);
    ctx.fillRect(-leaf.size / 2, -leaf.size / 4, leaf.size, leaf.size / 2);
    ctx.restore();
  }

  drawFighter(ctx, world.p1, t);
  drawFighter(ctx, world.p2, t);
  drawParticles(ctx, world);

  if (world.screen !== SCREEN_TITLE) {
    drawHealthBar(ctx, world.p1, 36, 26, 480, false);
    drawHealthBar(ctx, world.p2, FIELD.width - 36 - 480, 26, 480, true);
    drawTimer(ctx, world);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`RONDE ${world.round}`, FIELD.width / 2, 116);
  }

  if (world.screen === SCREEN_TITLE) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 8, 30, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23d';
    ctx.font = '900 96px "Trebuchet MS", sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 24;
    ctx.fillText('SILAT DUEL', FIELD.width / 2, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'italic 30px "Trebuchet MS", sans-serif';
    ctx.fillText('Dua pendekar, satu pendopo, senja di atas sawah.', FIELD.width / 2, 262);
    ctx.font = '22px "Trebuchet MS", sans-serif';
    ctx.fillText('Siapa yang merebut dua ronde lebih dulu, dialah juaranya.', FIELD.width / 2, 296);
    ctx.restore();
    drawControlsPanel(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    const blink = 0.65 + Math.sin(t * 4) * 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('Tekan ENTER untuk mulai bertarung', FIELD.width / 2, 668);
    ctx.restore();
  } else if (world.screen === SCREEN_INTRO) {
    drawBanner(ctx, world);
  } else if (world.screen === SCREEN_PLAY) {
    if (world.banner) drawBanner(ctx, world);
  } else if (world.screen === SCREEN_ROUND_END) {
    drawBanner(ctx, world);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    const blink = 0.65 + Math.sin(t * 4) * 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('Tekan ENTER untuk ronde berikutnya', FIELD.width / 2, 420);
    ctx.restore();
  } else if (world.screen === SCREEN_MATCH_END) {
    drawBanner(ctx, world);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    const blink = 0.65 + Math.sin(t * 4) * 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('Tekan ENTER untuk tanding ulang', FIELD.width / 2, 420);
    ctx.restore();
  }
  ctx.restore();
}
