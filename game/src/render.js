// Silat Duel — semua gambar digambar dari kode di canvas 2D.
// Latar: pendopo Jawa saat senja di atas sawah berundak. Pesilat digambar
// sebagai sosok bergaris tebal dengan siluet berbeda: Raka (merah, ikat
// kepala) dan Sinta (biru, sanggul).

import { CFG } from './config.js';

const TAU = Math.PI * 2;

// ---------- latar ----------

function drawSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.groundY);
  sky.addColorStop(0, '#2b1a4d');
  sky.addColorStop(0.45, '#7e2d5e');
  sky.addColorStop(0.75, '#ff7e3d');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.width, CFG.groundY);

  // Matahari terbenam dengan pijar.
  const glow = ctx.createRadialGradient(690, 205, 10, 690, 205, 130);
  glow.addColorStop(0, 'rgba(255, 213, 79, 0.9)');
  glow.addColorStop(0.5, 'rgba(255, 158, 44, 0.35)');
  glow.addColorStop(1, 'rgba(255, 158, 44, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(540, 55, 300, 300);
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(690, 205, 52, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ff9e2c';
  ctx.beginPath();
  ctx.arc(690, 205, 40, 0, TAU);
  ctx.fill();

  // Awan tipis.
  ctx.fillStyle = 'rgba(255, 183, 197, 0.35)';
  for (const [cx, cy, w] of [[180, 110, 150], [420, 80, 190], [820, 140, 130]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, 13, 0, 0, TAU);
    ctx.fill();
  }

  // Siluet gunung jauh.
  ctx.fillStyle = '#4a2b63';
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.lineTo(140, 210);
  ctx.lineTo(280, 300);
  ctx.lineTo(430, 230);
  ctx.lineTo(580, 305);
  ctx.lineTo(760, 215);
  ctx.lineTo(960, 300);
  ctx.lineTo(960, CFG.groundY);
  ctx.lineTo(0, CFG.groundY);
  ctx.closePath();
  ctx.fill();
}

function drawTerraces(ctx) {
  // Sawah berundak: pita-pita melengkung hijau dengan kilau air.
  const bands = [
    ['#2e7d32', 305, 26],
    ['#43a047', 332, 28],
    ['#66bb6a', 360, 30],
    ['#81c784', 390, 32],
    ['#558b2f', 420, 34],
  ];
  for (const [color, y, h] of bands) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(240, y - 14, 480, y + 10, 720, y - 6);
    ctx.bezierCurveTo(840, y - 12, 920, y + 4, 960, y);
    ctx.lineTo(960, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
    // Kilau air di tepi atas tiap teras.
    ctx.strokeStyle = 'rgba(255, 236, 179, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y + 2);
    ctx.bezierCurveTo(240, y - 12, 480, y + 12, 720, y - 4);
    ctx.bezierCurveTo(840, y - 10, 920, y + 6, 960, y + 2);
    ctx.stroke();
  }
}

function drawPendopo(ctx, time) {
  // Lantai kayu pendopo.
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(0, CFG.groundY, CFG.width, CFG.height - CFG.groundY);
  ctx.fillStyle = '#7b5e52';
  for (let x = 0; x < CFG.width; x += 64) {
    ctx.fillRect(x, CFG.groundY, 3, CFG.height - CFG.groundY);
  }
  ctx.fillStyle = 'rgba(255, 213, 128, 0.25)';
  ctx.fillRect(0, CFG.groundY, CFG.width, 4);

  // Atap di tepi atas layar.
  ctx.fillStyle = '#4e342e';
  ctx.fillRect(0, 0, CFG.width, 26);
  ctx.fillStyle = '#bf360c';
  ctx.fillRect(0, 24, CFG.width, 6);
  for (let x = 0; x < CFG.width; x += 48) {
    ctx.fillStyle = '#8d2f0b';
    ctx.fillRect(x, 26, 24, 5);
  }

  // Tiang kayu di kiri dan kanan.
  for (const px of [46, 914]) {
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(px - 13, 30, 26, CFG.groundY - 30);
    ctx.fillStyle = '#ffb300';
    ctx.fillRect(px - 17, 30, 34, 8);
    ctx.fillRect(px - 17, CFG.groundY - 10, 34, 10);
    // Lampion gantung yang berayun pelan.
    const sway = Math.sin(time * 0.02 + px) * 4;
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, 38);
    ctx.lineTo(px + sway, 66);
    ctx.stroke();
    const lampGlow = ctx.createRadialGradient(px + sway, 82, 2, px + sway, 82, 26);
    lampGlow.addColorStop(0, 'rgba(255, 183, 77, 0.85)');
    lampGlow.addColorStop(1, 'rgba(255, 183, 77, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(px + sway - 26, 56, 52, 52);
    ctx.fillStyle = '#ff8f00';
    ctx.beginPath();
    ctx.ellipse(px + sway, 82, 11, 14, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.ellipse(px + sway, 82, 6, 9, 0, 0, TAU);
    ctx.fill();
  }
}

function drawBackground(ctx, time) {
  drawSky(ctx);
  drawTerraces(ctx);
  drawPendopo(ctx, time);
}

// ---------- pesilat ----------

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Menggambar satu pesilat. Titik (x, y) adalah telapak kaki di lantai.
function drawFighter(ctx, f, time) {
  const c = f.colors;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.x) * 1.5 : 0;

  // Bayangan di lantai.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, CFG.groundY + 6, 34, 7, 0, 0, TAU);
  ctx.fill();

  // Jejak aura saat jurus kilat.
  for (const t of f.trail) {
    ctx.globalAlpha = (t.life / 10) * 0.35;
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y - 55, 26, 46, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(f.x, f.y);

  if (f.state === 'ko') {
    // Terkapar: seluruh sosok diputar rebah ke lantai.
    ctx.rotate(-dir * Math.PI * 0.48);
  }

  const hipY = -56 + bob;
  const shoulderY = -96 + bob;
  const headY = -112 + bob;

  // Kaki.
  if (f.state === 'kick') {
    // Satu kaki menendang lurus ke arah lawan, satu kaki menahan.
    limb(ctx, 0, hipY, -dir * 12, 0, 9, c.clothDark);
    limb(ctx, 0, hipY, dir * 52, -34, 9, c.cloth);
    limb(ctx, dir * 52, -34, dir * 66, -30, 7, c.skin);
  } else if (f.state === 'jump') {
    limb(ctx, 0, hipY, -14, -22, 9, c.clothDark);
    limb(ctx, 0, hipY, 14, -26, 9, c.cloth);
  } else if (f.state === 'walk') {
    const swing = Math.sin(time * 0.3) * 14;
    limb(ctx, 0, hipY, -swing, 0, 9, c.clothDark);
    limb(ctx, 0, hipY, swing, 0, 9, c.cloth);
  } else if (f.state === 'block') {
    limb(ctx, 0, hipY, -16, 0, 9, c.clothDark);
    limb(ctx, 0, hipY, dir * 20, 0, 9, c.cloth);
  } else {
    limb(ctx, 0, hipY, -10, 0, 9, c.clothDark);
    limb(ctx, 0, hipY, 12, 0, 9, c.cloth);
  }

  // Badan (baju pesilat) + selempang.
  ctx.fillStyle = c.cloth;
  ctx.beginPath();
  ctx.moveTo(-16, hipY);
  ctx.lineTo(16, hipY);
  ctx.lineTo(13, shoulderY);
  ctx.lineTo(-13, shoulderY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = c.sash;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-14, shoulderY + 8);
  ctx.lineTo(14, hipY - 8);
  ctx.stroke();
  // Ikat pinggang.
  ctx.fillStyle = c.sash;
  ctx.fillRect(-17, hipY - 8, 34, 7);

  // Lengan.
  if (f.state === 'punch') {
    // Satu tangan memukul lurus ke depan.
    limb(ctx, dir * 8, shoulderY + 6, dir * 46, shoulderY + 2, 8, c.skin);
    limb(ctx, -dir * 8, shoulderY + 6, -dir * 14, shoulderY + 22, 8, c.skin);
  } else if (f.state === 'kick') {
    limb(ctx, dir * 8, shoulderY + 6, dir * 26, shoulderY + 14, 8, c.skin);
    limb(ctx, -dir * 8, shoulderY + 6, -dir * 12, shoulderY + 26, 8, c.skin);
  } else if (f.state === 'block') {
    // Kedua lengan menyilang di depan dada.
    limb(ctx, dir * 8, shoulderY + 6, dir * 26, shoulderY + 16, 8, c.skin);
    limb(ctx, -dir * 8, shoulderY + 6, dir * 22, shoulderY + 26, 8, c.skin);
  } else if (f.state === 'win') {
    // Satu tangan terangkat tinggi.
    limb(ctx, dir * 8, shoulderY + 6, dir * 22, shoulderY - 34, 8, c.skin);
    limb(ctx, -dir * 8, shoulderY + 6, -dir * 16, shoulderY + 20, 8, c.skin);
  } else if (f.state === 'hit') {
    // Lengan terlempar ke belakang.
    limb(ctx, dir * 8, shoulderY + 6, -dir * 16, shoulderY - 6, 8, c.skin);
    limb(ctx, -dir * 8, shoulderY + 6, -dir * 20, shoulderY + 18, 8, c.skin);
  } else if (f.state === 'dash') {
    limb(ctx, dir * 8, shoulderY + 6, dir * 30, shoulderY + 10, 8, c.skin);
    limb(ctx, -dir * 8, shoulderY + 6, -dir * 24, shoulderY + 8, 8, c.skin);
  } else {
    // Sikap jaga: kedua tangan terangkat di depan.
    const guard = Math.sin(time * 0.08 + f.x) * 2;
    limb(ctx, dir * 8, shoulderY + 6, dir * 20, shoulderY + 14 + guard, 8, c.skin);
    limb(ctx, -dir * 8, shoulderY + 6, dir * 14, shoulderY + 22 - guard, 8, c.skin);
  }

  // Kepala.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(0, headY, 13, 0, TAU);
  ctx.fill();
  if (f.id === 'p1') {
    // Ikat kepala merah dengan dua ujung berkibar.
    ctx.fillStyle = '#d32f2f';
    ctx.fillRect(-13, headY - 6, 26, 6);
    const wave = Math.sin(time * 0.15) * 3;
    ctx.beginPath();
    ctx.moveTo(-dir * 12, headY - 4);
    ctx.lineTo(-dir * 30, headY - 2 + wave);
    ctx.lineTo(-dir * 28, headY + 4 + wave);
    ctx.lineTo(-dir * 12, headY + 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Sanggul di atas kepala.
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(0, headY - 12, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = c.sash;
    ctx.beginPath();
    ctx.arc(0, headY - 12, 3, 0, TAU);
    ctx.fill();
    // Rambut panjang ke belakang.
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.moveTo(-dir * 8, headY - 8);
    ctx.lineTo(-dir * 16, headY + 18);
    ctx.lineTo(-dir * 6, headY + 16);
    ctx.closePath();
    ctx.fill();
  }

  // Aura jurus kilat: pijar di sekeliling badan.
  if (f.state === 'dash') {
    ctx.strokeStyle = 'rgba(255, 213, 79, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -56, 30, 62, 0, 0, TAU);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------- efek ----------

function drawSparks(ctx, world) {
  for (const s of world.sparks) {
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * alpha + 1, 0, TAU);
    ctx.fill();
    // Garis silang kecil supaya terlihat seperti percikan.
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x - 7 * alpha, s.y);
    ctx.lineTo(s.x + 7 * alpha, s.y);
    ctx.moveTo(s.x, s.y - 7 * alpha);
    ctx.lineTo(s.x, s.y + 7 * alpha);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px sans-serif';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / 40);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD ----------

function drawBar(ctx, x, y, w, h, ratio, fill, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2a2a';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, Math.min(1, ratio)) * w;
  ctx.fillStyle = fill;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(a.name, 40, 58);
  ctx.textAlign = 'right';
  ctx.fillText(b.name, 920, 58);

  drawBar(ctx, 40, 66, 360, 20, a.hp / CFG.maxHealth, '#e53935', false);
  drawBar(ctx, 560, 66, 360, 20, b.hp / CFG.maxHealth, '#1e88e5', true);

  // Bar meter jurus.
  const meterGlow = a.meter >= CFG.maxMeter;
  drawBar(ctx, 40, 92, 360, 9, a.meter / CFG.maxMeter, meterGlow ? '#ffd54f' : '#ffb300', false);
  drawBar(ctx, 560, 92, 360, 9, b.meter / CFG.maxMeter, b.meter >= CFG.maxMeter ? '#ffd54f' : '#ffb300', true);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = meterGlow ? '#ffe082' : '#ffecb3';
  ctx.textAlign = 'left';
  ctx.fillText(meterGlow ? 'JURUS SIAP — tekan H!' : 'JURUS', 40, 114);
  ctx.textAlign = 'right';
  ctx.fillText(b.meter >= CFG.maxMeter ? 'JURUS SIAP — tekan /!' : 'JURUS', 920, 114);

  // Pip ronde.
  for (let i = 0; i < CFG.roundsToWin; i++) {
    ctx.beginPath();
    ctx.arc(420 - i * 26, 76, 8, 0, TAU);
    ctx.fillStyle = i < a.wins ? '#ffd54f' : 'rgba(0,0,0,0.5)';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(540 + i * 26, 76, 8, 0, TAU);
    ctx.fillStyle = i < b.wins ? '#ffd54f' : 'rgba(0,0,0,0.5)';
    ctx.fill();
    ctx.stroke();
  }

  // Timer di tengah.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.beginPath();
  ctx.arc(480, 76, 26, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  const seconds = Math.max(0, Math.ceil(world.timerFrames / 60));
  ctx.fillText(String(seconds), 480, 85);
}

function bannerText(ctx, text, y, size, color) {
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.strokeText(text, CFG.width / 2, y);
  ctx.fillStyle = color;
  ctx.fillText(text, CFG.width / 2, y);
}

// ---------- adegan ----------

function drawTitle(ctx, world, time) {
  for (const f of world.fighters) drawFighter(ctx, f, time);
  ctx.fillStyle = 'rgba(20, 8, 40, 0.45)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  bannerText(ctx, 'SILAT DUEL', 170, 84, '#ffd54f');
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText('Duel Dua Pesilat di Pendopo Senja', CFG.width / 2, 210);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffe0b2';
  ctx.fillText('Raka  vs  Sinta  —  Best of 3  •  60 detik per ronde', CFG.width / 2, 244);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('PEMAIN 1 (kiri keyboard):  A/D gerak  •  W lompat  •  S tangkis  •  F pukul  •  G tendang  •  H jurus', CFG.width / 2, 300);
  ctx.fillText('PEMAIN 2 (kanan keyboard):  ←/→ gerak  •  ↑ lompat  •  ↓ tangkis  •  , pukul  •  . tendang  •  / jurus', CFG.width / 2, 328);
  const blink = Math.sin(time * 0.12) > -0.2;
  if (blink) bannerText(ctx, 'TEKAN ENTER UNTUK MULAI', 400, 34, '#ffffff');
}

function drawIntro(ctx, world, frame) {
  bannerText(ctx, `RONDE ${world.round}`, 210, 64, '#ffd54f');
  if (frame > 55) bannerText(ctx, 'SIAP...!', 280, 40, '#ffffff');
}

function drawRoundEnd(ctx, world) {
  const result = world.roundResult;
  if (!result) return;
  if (result.type === 'draw') {
    bannerText(ctx, 'SERI!', 210, 72, '#ffffff');
    bannerText(ctx, 'Ronde diulang', 280, 30, '#ffe0b2');
    return;
  }
  bannerText(ctx, 'K.O.!', 200, 110, '#ff5252');
  bannerText(ctx, `${result.winner.name} MENANG RONDE INI`, 280, 34, '#ffd54f');
}

function drawMatchEnd(ctx, world, time) {
  const winner = world.fighters.find((f) => f.wins >= CFG.roundsToWin);
  if (!winner) return;
  ctx.fillStyle = 'rgba(20, 8, 40, 0.5)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  bannerText(ctx, `${winner.name} MENANG!`, 220, 76, '#ffd54f');
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(`Skor ${world.fighters[0].wins} – ${world.fighters[1].wins}`, CFG.width / 2, 280);
  const blink = Math.sin(time * 0.12) > -0.2;
  if (blink) bannerText(ctx, 'TEKAN ENTER UNTUK MAIN LAGI', 350, 28, '#ffffff');
}

// ---------- pintu masuk ----------

export function drawScene(ctx, world, phase, frame, time) {
  ctx.clearRect(0, 0, CFG.width, CFG.height);
  drawBackground(ctx, time);
  if (phase === 'title') {
    drawTitle(ctx, world, time);
    return;
  }
  for (const f of world.fighters) drawFighter(ctx, f, time);
  drawSparks(ctx, world);
  drawFloats(ctx, world);
  drawHud(ctx, world);
  if (phase === 'intro') drawIntro(ctx, world, frame);
  if (phase === 'roundEnd') drawRoundEnd(ctx, world);
  if (phase === 'matchEnd') drawMatchEnd(ctx, world, time);
}
