// Render is the whole look of TIDEWRAKE v2: a sunset sky over a teal
// chart-sea, the heeled brig with her black flag, red-flagged raiders,
// and — the one thing v2 exists to fix — a cannon arc that visibly BENDS
// with the heel, drawn thick enough to read at 300 px. One identity runs
// through every screen: inked chart, parchment panels, sunset gold, deep
// teal. Boldness lives in one place only: the arc.
import { CANVAS, PALETTE, FONTS, PORTS } from './config.js';
import { drawChart, drawCompassRose, drawMiniChart } from './chart.js';
import { ballastGauge } from './ballast.js';
import { windLabel } from './wind.js';
import { reloadSeconds, wageBill } from './crew.js';
import { aimArc, ballPos } from './cannon.js';
import { registerButtons } from './input.js';
import { bestCacaoSale, portBlurb, NEXT_VOYAGES } from './ports.js';
import { previewBuy } from './cargo.js';

export const SCREENS = { TITLE: 'title', PLAY: 'play', PORT: 'port', OVER: 'over', WIN: 'win' };

function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 0.94 : alpha;
  ctx.fillStyle = PALETTE.parch;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(20, 35, 43, 0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 7);
  ctx.stroke();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A small label chip: dark ink pill behind light text, so a label reads
// over sea, sky or sails alike.
function chip(ctx, text, cx, y, font, fg, bg) {
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = bg || 'rgba(20, 35, 43, 0.88)';
  roundRect(ctx, cx - tw / 2 - 10, y - 20, tw + 20, 30, 6);
  ctx.fill();
  ctx.fillStyle = fg || PALETTE.parch;
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, y + 2);
  ctx.restore();
  return tw + 20;
}

function bar(ctx, x, y, w, h, frac, fill, empty) {
  ctx.save();
  ctx.fillStyle = empty || 'rgba(20, 35, 43, 0.25)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function paintSky(ctx, w, time) {
  const g = ctx.createLinearGradient(0, 0, 0, 112);
  g.addColorStop(0, '#3a2b4d');
  g.addColorStop(0.55, '#8a4a3a');
  g.addColorStop(1, '#f2a33c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, 112);
  const sx = 700 + Math.sin(time * 0.05) * 12;
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(sx, 70, 38, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.35)';
  ctx.beginPath(); ctx.arc(sx, 70, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(243, 230, 200, 0.16)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 260 + time * 6) % (w + 200)) - 100;
    ctx.beginPath(); ctx.ellipse(cx, 22 + (i % 3) * 22, 90, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function paintSea(ctx, w, h, time) {
  const g = ctx.createLinearGradient(0, 108, 0, h);
  g.addColorStop(0, '#2e8b7a');
  g.addColorStop(0.5, '#14655f');
  g.addColorStop(1, '#0e3a40');
  ctx.fillStyle = g;
  ctx.fillRect(0, 108, w, h - 108);
  ctx.strokeStyle = 'rgba(234, 243, 236, 0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row += 1) {
    const y = 168 + row * 92;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const lift = Math.sin(x * 0.008 + time * 0.9 + row * 1.7) * 7 + Math.sin(x * 0.02 - time * 1.4) * 3;
      if (x === 0) ctx.moveTo(x, y + lift); else ctx.lineTo(x, y + lift);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(242, 163, 60, 0.20)';
  ctx.fillRect(0, 106, w, 10);
}

function sailBand(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h / 2);
  ctx.quadraticCurveTo(x, y - h / 2 - 7, x + w / 2, y - h / 2);
  ctx.lineTo(x + w / 2, y + h / 2);
  ctx.quadraticCurveTo(x, y + h / 2 + 7, x - w / 2, y + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// The player's brig, seen from above on the chart: a long hull, three
// cream sail bands across the beam (one per mast), a lit stern cabin at
// dusk, a black flag at the stern. Three sails, black flag — nobody
// else's silhouette. Recoil shoves her sideways when the guns speak.
function paintBrig(ctx, ship, heel, lift, time, recoil, litCabins) {
  const kick = (recoil || 0) * 8;
  const kx = -Math.sin(ship.heading) * kick;
  const ky = Math.cos(ship.heading) * kick;
  ctx.save();
  ctx.translate(ship.x + kx, ship.y + ky + lift * 0.5);
  ctx.rotate((heel * Math.PI) / 180 * 0.55);
  ctx.rotate(ship.heading + Math.PI / 2);
  ctx.fillStyle = 'rgba(20, 35, 43, 0.30)';
  ctx.beginPath(); ctx.ellipse(6, 30, 46, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3a22';
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.quadraticCurveTo(28, -40, 30, -6);
  ctx.quadraticCurveTo(31, 34, 24, 52);
  ctx.lineTo(-24, 52);
  ctx.quadraticCurveTo(-31, 34, -30, -6);
  ctx.quadraticCurveTo(-28, -40, 0, -62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4e2e';
  ctx.fillRect(-30, -6, 60, 10);
  ctx.strokeStyle = 'rgba(20, 35, 43, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-28, 14); ctx.lineTo(28, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-26, 34); ctx.lineTo(26, 34); ctx.stroke();
  if (litCabins) {
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(-14, 38, 8, 7);
    ctx.fillRect(6, 38, 8, 7);
  }
  ctx.fillStyle = '#f3e6c8';
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = 2;
  sailBand(ctx, 0, -44, 58, 20);
  sailBand(ctx, 0, -12, 66, 22);
  sailBand(ctx, 0, 22, 52, 18);
  ctx.fillStyle = '#14232b';
  ctx.beginPath(); ctx.arc(0, -44, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -12, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 22, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#14232b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(0, 78); ctx.stroke();
  ctx.fillStyle = '#14232b';
  ctx.beginPath(); ctx.moveTo(0, 78); ctx.lineTo(34, 72); ctx.lineTo(0, 64); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Name stays horizontal and outlined, so it reads at 300 px.
  ctx.save();
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(20, 35, 43, 0.9)';
  ctx.strokeText('BRINE MERIDIAN', ship.x + kx, ship.y + ky + 100);
  ctx.fillStyle = '#f2a33c';
  ctx.fillText('BRINE MERIDIAN', ship.x + kx, ship.y + ky + 100);
  ctx.restore();
}

// Enemy raider: a leaner hull, a lateen triangle when she is a sloop
// (one sail — a different silhouette from the brig's three bands), a red
// flag while she fights, a white flag once she strikes.
function paintRaider(ctx, e, time, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(e.x, e.y + Math.sin(time * 1.1 + e.x) * 3);
  ctx.scale(s, s);
  ctx.rotate(e.heading + Math.PI / 2);
  if (e.sunk) ctx.globalAlpha = Math.max(0, 1 - e.burning / 6);
  ctx.fillStyle = e.sunk ? '#4a4a4a' : '#7d3125';
  ctx.beginPath();
  ctx.moveTo(0, -50);
  ctx.quadraticCurveTo(20, -32, 21, -4);
  ctx.quadraticCurveTo(22, 28, 16, 42);
  ctx.lineTo(-16, 42);
  ctx.quadraticCurveTo(-22, 28, -21, -4);
  ctx.quadraticCurveTo(-20, -32, 0, -50);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(243, 230, 200, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = e.sunk ? '#555555' : '#e8d9b0';
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = 2;
  if (e.sails === 1) {
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(26, 24);
    ctx.lineTo(-26, 24);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    sailBand(ctx, 0, -28, 52, 16);
    sailBand(ctx, 0, 2, 58, 18);
  }
  ctx.strokeStyle = '#14232b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 42); ctx.lineTo(0, 62); ctx.stroke();
  ctx.fillStyle = e.struck ? '#f3e6c8' : '#c0392b';
  ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(28, 56); ctx.lineTo(0, 50); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold ' + Math.round(13 * s + 4) + 'px Georgia, serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#14232b';
  ctx.strokeText(e.name.toUpperCase(), e.x, e.y + 78 * s);
  ctx.fillStyle = '#f3e6c8';
  ctx.fillText(e.name.toUpperCase(), e.x, e.y + 78 * s);
  if (e.sunk) {
    ctx.fillStyle = '#f2a33c';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('BURNING', e.x, e.y - 66);
  } else if (e.struck) {
    chip(ctx, 'STRUCK — PRIZE +' + e.reward + 'g', e.x, e.y + 112 * s, 'bold 18px Georgia, serif', '#14232b', '#f2a33c');
  } else {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(e.x - 26 * s, e.y + 86 * s, 52 * s * (e.hull / e.maxHull), 5 * s);
    ctx.strokeStyle = '#f3e6c8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(e.x - 26 * s, e.y + 86 * s, 52 * s, 5 * s);
  }
  ctx.restore();
}

// THE fix: the cannon arc, drawn as a curve you cannot mistake for a
// straight line. The control point sits heel x 4.5 px off the chord, so a
// 14 deg heel bows the arc 63 px and a 20 deg heel bows it 90 px; the
// dashed gold line, the splash ring where the shot actually lands, and
// the chip beside it all say the same thing.
function paintArc(ctx, fromX, fromY, arc, opts) {
  const o = opts || {};
  ctx.save();
  ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
  ctx.strokeStyle = o.color || '#f2a33c';
  ctx.lineWidth = o.width || 7;
  ctx.setLineDash(o.dash || [14, 9]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo(arc.mx, arc.my, arc.aimX, arc.aimY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Arrowhead at the landing point, showing where the shot is going.
  const ang = Math.atan2(arc.aimY - arc.my, arc.aimX - arc.mx);
  ctx.fillStyle = o.color || '#f2a33c';
  ctx.beginPath();
  ctx.moveTo(arc.aimX, arc.aimY);
  ctx.lineTo(arc.aimX - Math.cos(ang - 0.42) * 16, arc.aimY - Math.sin(ang - 0.42) * 16);
  ctx.lineTo(arc.aimX - Math.cos(ang + 0.42) * 16, arc.aimY - Math.sin(ang + 0.42) * 16);
  ctx.closePath(); ctx.fill();
  // Splash ring where the shot lands on the water.
  ctx.strokeStyle = '#eaf3ec';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(arc.aimX, arc.aimY, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(arc.aimX, arc.aimY, 20, 0, Math.PI * 2); ctx.stroke();
  // The old arc stays faint, but its label must stay legible.
  ctx.globalAlpha = 1;
  if (o.label) {
    const lx = Math.max(120, Math.min(1000, arc.mx + (o.labelDx || 0)));
    const ly = Math.max(150, Math.min(660, arc.my - 18));
    chip(ctx, o.label, lx, ly, o.labelFont || 'bold 18px Georgia, serif');
  }
  ctx.restore();
}

function paintBalls(ctx, guns) {
  ctx.save();
  ctx.fillStyle = '#14232b';
  for (const b of guns.balls) {
    const p = ballPos(b);
    ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(242, 163, 60, 0.8)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14232b';
  }
  ctx.restore();
}

// Muzzle flash, splash columns and floating crates: the weight of the
// guns, drawn instead of implied.
function paintBattleFxFoe(ctx, state, foe) {
  // Enemy-side effects — drawn BEFORE the raider so her name and hull
  // bar sit on top of the splashes instead of under them.
  if (!foe || foe.sunk) return;
  if (state.hitFlash > 0.15) {
    ctx.save();
    ctx.strokeStyle = 'rgba(234, 243, 236, 0.9)';
    ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(234, 243, 236, 0.85)';
    const cols = [[-34, 52], [0, 62], [34, 52]];
    for (const [dx, dy] of cols) {
      ctx.beginPath(); ctx.ellipse(foe.x + dx, foe.y + dy, 7, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(foe.x + dx, foe.y + dy + 20, 11, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    const hits = (state.lastHits || []).filter((h) => Math.hypot(h.x - foe.x, h.y - foe.y) < 120);
    hits.slice(-2).forEach((h, i) => {
      ctx.save();
      ctx.font = 'bold 28px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#f3e6c8';
      const hx = foe.x - 70 + i * 140;
      const hy = foe.y + 150;
      ctx.strokeText('−29', hx, hy);
      ctx.fillStyle = '#c0392b';
      ctx.fillText('−29', hx, hy);
      ctx.restore();
    });
  }
  if (foe.struck) {
    chip(ctx, 'ENEMY HULL ' + Math.round((foe.hull / foe.maxHull) * 100) + '%', foe.x, foe.y + 196, 'bold 26px Georgia, serif');
  }
}

function paintBattleFx(ctx, state, foe) {
  const ship = state.ship;
  if (state.muzzleFlash > 0) {
    const fx = ship.x + 26;
    const fy = ship.y - 46;
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.muzzleFlash);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 34 : 14;
      const px = fx + Math.cos(a) * r;
      const py = fy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(fx, fy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120, 120, 120, 0.55)';
    ctx.beginPath(); ctx.arc(fx - 18, fy - 26, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(fx - 34, fy - 34, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // (Enemy-side effects — splash, damage numbers, hull chip — live in
  // paintBattleFxFoe, drawn before the raider so her name stays on top.)
  const n = state.floatingCrates || 0;
  for (let i = 0; i < n; i += 1) {
    const cx = 400 + i * 30;
    const cy = 530 + (i % 2) * 24;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i - 2) * 0.12);
    ctx.fillStyle = '#8a6b45';
    ctx.fillRect(-11, -9, 22, 18);
    ctx.strokeStyle = '#5d3a22';
    ctx.lineWidth = 2;
    ctx.strokeRect(-11, -9, 22, 18);
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 9); ctx.stroke();
    ctx.strokeStyle = 'rgba(234, 243, 236, 0.6)';
    ctx.beginPath(); ctx.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (state.lastEnemyHit > 0 && state.shipHitFlash > 0.15) {
    ctx.save();
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f3e6c8';
    ctx.strokeText('−' + state.lastEnemyHit, ship.x - 130, ship.y - 92);
    ctx.fillStyle = '#c0392b';
    ctx.fillText('−' + state.lastEnemyHit, ship.x - 130, ship.y - 92);
    ctx.restore();
  }
}

function paintWake(ctx, ship, time, tight) {
  ctx.save();
  ctx.strokeStyle = 'rgba(234, 243, 236, 0.5)';
  ctx.lineWidth = 3;
  const bx = ship.x - Math.cos(ship.heading) * 40;
  const by = ship.y - Math.sin(ship.heading) * 40;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.quadraticCurveTo(
    bx - Math.cos(ship.heading) * 50 + Math.sin(time * 2) * 8,
    by - Math.sin(ship.heading) * 50,
    bx - Math.cos(ship.heading) * (tight ? 70 : 90),
    by - Math.sin(ship.heading) * (tight ? 70 : 90),
  );
  ctx.stroke();
  ctx.restore();
}

// ---- HUD: six big facts, nothing else, while under sail ----
function paintHud(ctx, state, input) {
  const w = CANVAS.width;
  const heel = Math.round(state.heel);
  panel(ctx, 14, 14, 380, 158, 0.94);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('BRINE MERIDIAN', 30, 54);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('GOLD ' + state.gold.toLocaleString('en-US'), 30, 90);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('HULL ' + state.hull + '%', 30, 120);
  bar(ctx, 160, 108, 190, 12, state.hull / state.maxHull, state.hull > 45 ? '#14655f' : '#c0392b');
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('CREW ' + state.crew + '  ·  CACAO ' + state.cargo.cacao + '  ·  POWDER ' + state.cargo.powder, 30, 150);
  panel(ctx, w - 394, 14, 380, 158, 0.94);
  ctx.fillStyle = heel > 12 ? '#c0392b' : PALETTE.ink;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('HEEL ' + heel + '°', w - 378, 52);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('SPEED ' + state.speedKn.toFixed(1) + ' kn', w - 378, 92);
  ctx.font = '26px Georgia, serif';
  ctx.fillText('WIND ' + windLabel(state.wind), w - 378, 128);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Reload ' + state.reloadSecs.toFixed(1) + 's  ·  Kills ' + state.kills + '  ·  Ports ' + state.visited.length + '/6', w - 378, 156);
  drawCompassRose(ctx, w - 66, 320, 26, state.wind.from);
  const g = ballastGauge(state);
  panel(ctx, w / 2 - 260, 800 - 66, 520, 52, 0.94);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('BALLAST ' + g.weight + 't / ' + g.max + 't   HEEL ' + heel + '°', w / 2 - 244, 800 - 32);
  ctx.fillStyle = g.pct > 75 ? '#c0392b' : '#f2a33c';
  ctx.fillRect(w / 2 + 130, 800 - 52, 100 * (g.pct / 100), 12);
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeRect(w / 2 + 130, 800 - 52, 100, 12);
  chip(ctx, 'WASD HELM · SPACE FIRE · C DUMP · P PAUSE', 200, 776, '18px system-ui, sans-serif');
  drawMiniChart(ctx, 966, 590, 300, 150, state.route);
  if (state.message && state.messageTimer > 0) {
    ctx.fillStyle = 'rgba(20, 35, 43, 0.85)';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(state.message).width;
    ctx.fillRect(w / 2 - tw / 2 - 16, 150, tw + 32, 36);
    ctx.fillStyle = '#f3e6c8';
    ctx.fillText(state.message, w / 2, 176);
    ctx.textAlign = 'left';
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(20, 35, 43, 0.7)';
    ctx.fillRect(0, 0, w, 800);
    ctx.fillStyle = '#f3e6c8';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BECALMED — PAUSED', w / 2, 400);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Press P to sail on', w / 2, 440);
    ctx.textAlign = 'left';
  }
  registerButtons(input, []);
}

// ---- Title: the thesis frame ----
function paintTitle(ctx, state, input) {
  const w = CANVAS.width;
  ctx.fillStyle = 'rgba(20, 35, 43, 0.55)';
  ctx.fillRect(0, 0, w, 800);
  ctx.fillStyle = PALETTE.sunGold;
  ctx.font = 'bold 92px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDEWRAKE', w / 2, 300);
  ctx.fillStyle = PALETTE.parch;
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('trade is ballast', w / 2, 348);
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('Captain Ilsa Karrow · the Brine Meridian · six ports, one tide', w / 2, 396);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.sunGold;
  ctx.fillText('ARROWS steer · SPACE fires · C dumps cargo · P pauses', w / 2, 452);
  ctx.fillStyle = PALETTE.parch;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to set sail — reach 2,500 gold to win the voyage', w / 2, 492);
  ctx.textAlign = 'left';
  registerButtons(input, [{ id: 'sail', x: w / 2 - 130, y: 520, w: 260, h: 56 }]);
  panel(ctx, w / 2 - 130, 520, 260, 56);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SET SAIL', w / 2, 557);
  ctx.textAlign = 'left';
}

// ---- Port: pick 1 of 3. Every tradeoff on a card is a live preview from
// the state machine — heel, speed, reload and gold after the pick.
function paintPort(ctx, state, input) {
  const w = CANVAS.width;
  const port = state.port;
  ctx.fillStyle = 'rgba(20, 35, 43, 0.62)';
  ctx.fillRect(0, 0, w, 800);
  ctx.fillStyle = 'rgba(20, 35, 43, 0.35)';
  ctx.fillRect(0, 0, w, 220);
  ctx.fillStyle = PALETTE.parch;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(port.name.toUpperCase(), w / 2, 118);
  ctx.font = '20px Georgia, serif';
  ctx.fillText(portBlurb(port), w / 2, 150);
  ctx.fillStyle = PALETTE.sunGold;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('PICK 1 OF 3 — GOLD ' + state.gold.toLocaleString('en-US'), w / 2, 192);
  const cacaoPrev = previewBuy(state, 'cacao', 12);
  const powderPrev = previewBuy(state, 'powder', 8);
  const crewPrev = previewBuy(state, 'crew', 6);
  const reloadNow = reloadSeconds(state);
  const reloadPowder = reloadSeconds({ crew: state.crew, cargo: { powder: state.cargo.powder + 8 } });
  const reloadCrew = reloadSeconds({ crew: state.crew + 6, cargo: { powder: state.cargo.powder } });
  const cards = [
    {
      id: 'cacao', title: 'CACAO', big: '+12 crates', price: '−' + Math.round(12 * port.cacaoBuy) + 'g',
      lines: ['HEEL ' + cacaoPrev.heelNow + '° → ' + cacaoPrev.heel + '°', 'SPEED ' + cacaoPrev.speedNow.toFixed(1) + ' → ' + cacaoPrev.speed.toFixed(1) + ' kn', 'GOLD → ' + (state.gold - Math.round(12 * port.cacaoBuy)).toLocaleString('en-US')],
    },
    {
      id: 'powder', title: 'POWDER', big: '+8 kegs', price: '−' + Math.round(8 * port.powderBuy) + 'g',
      lines: ['RELOAD ' + reloadNow.toFixed(1) + 's → ' + reloadPowder.toFixed(1) + 's', 'HEEL ' + powderPrev.heelNow + '° → ' + powderPrev.heel + '°', 'AMMO FOR 8 MORE VOLLEYS'],
    },
    {
      id: 'crew', title: 'CREW', big: '+6 hands', price: '−' + (6 * 25 + port.crewWage) + 'g',
      lines: ['RELOAD ' + reloadNow.toFixed(1) + 's → ' + reloadCrew.toFixed(1) + 's', 'SPEED ' + crewPrev.speedNow.toFixed(1) + ' → ' + crewPrev.speed.toFixed(1) + ' kn', 'WAGES +60g A VOYAGE'],
    },
  ];
  const btns = [];
  cards.forEach((c, i) => {
    const picked = state.picked === c.id;
    const x = 110 + i * 380;
    const y = picked ? 224 : 230;
    panel(ctx, x, y, 340, 320);
    if (picked) {
      ctx.save();
      ctx.strokeStyle = PALETTE.sunGold;
      ctx.lineWidth = 5;
      roundRect(ctx, x - 3, y - 3, 346, 326, 12);
      ctx.stroke();
      ctx.restore();
      chip(ctx, '✓ PICKED', x + 272, y + 26, 'bold 18px Georgia, serif', '#14232b', '#f2a33c');
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.title, x + 170, y + 52);
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(c.big, x + 170, y + 100);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(c.price, x + 170, y + 146);
    ctx.font = '20px system-ui, sans-serif';
    c.lines.forEach((line, li) => ctx.fillText(line, x + 170, y + 188 + li * 30));
    ctx.fillStyle = '#8a6b45';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press ' + (i + 1) + ' to select · ENTER to buy', x + 170, y + 292);
    btns.push({ id: 'buy-' + c.id, x, y, w: 340, h: 320 });
  });
  ctx.textAlign = 'left';
  const g = ballastGauge(state);
  panel(ctx, w / 2 - 300, 580, 600, 64);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BALLAST ' + cacaoPrev.heelNow + '° → ' + cacaoPrev.heel + '°', w / 2, 606);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('HOLD NOW — CACAO ' + state.cargo.cacao + ' crates · POWDER ' + state.cargo.powder + ' kegs · CREW ' + state.crew + ' hands', w / 2, 632);
  ctx.textAlign = 'left';
  btns.push({ id: 'leave', x: w / 2 - 130, y: 668, w: 260, h: 56 });
  panel(ctx, w / 2 - 130, 668, 260, 56);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SAIL ON', w / 2, 705);
  ctx.textAlign = 'left';
  registerButtons(input, btns);
}

// ---- Debrief: the tally, summed from the real ledger. No headline
// number exists here that the ledger does not already contain.
function paintTally(ctx, state, input) {
  const w = CANVAS.width;
  panel(ctx, 70, 40, 1140, 720, 1);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE TALLY', w / 2, 96);
  ctx.fillStyle = '#8a6b45';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('GOLD ' + state.gold.toLocaleString('en-US'), w / 2, 140);
  chip(ctx, '★ NEW BEST', w / 2, 182, 'bold 30px Georgia, serif', '#14232b', '#f2a33c');
  // Left: the voyage chart, ports and the gold route.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('THE VOYAGE', 100, 208);
  drawMiniChart(ctx, 100, 220, 520, 280, state.route);
  ctx.fillStyle = '#8a6b45';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Copperlaw Reach → Gullrest → Saltspire', 100, 524);
  // Right: the ledger, line by line, then the final.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('LEDGER', 660, 208);
  const rows = [['START GOLD', state.startGold, true]];
  for (const r of state.ledger) {
    if (r.gold === 0) continue;
    if (r.kind === 'buy') rows.push(['PORT: CACAO', r.gold]);
    else if (r.kind === 'loot') rows.push(['PRIZE', r.gold]);
    else if (r.kind === 'sell') rows.push(['CARGO SOLD ' + r.cacao + ' crates', r.gold]);
    else if (r.kind === 'wages') rows.push(['CREW WAGES ' + r.hands + ' hands', r.gold]);
    else rows.push([r.text.toUpperCase(), r.gold]);
  }
  ctx.font = '22px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const y = 244 + i * 36;
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'left';
    ctx.fillText(row[0], 660, y);
    ctx.textAlign = 'right';
    const sign = row[2] ? '' : (row[1] >= 0 ? '+' : '−');
    ctx.fillText(sign + Math.abs(row[1]).toLocaleString('en-US'), 1180, y);
    ctx.textAlign = 'left';
  });
  const fy = 244 + rows.length * 36 + 6;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(660, fy - 12); ctx.lineTo(1180, fy - 12); ctx.stroke();
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('FINAL GOLD', 660, fy + 18);
  ctx.textAlign = 'right';
  ctx.fillText(state.gold.toLocaleString('en-US'), 1180, fy + 18);
  ctx.textAlign = 'left';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#8a6b45';
  ctx.fillText('HULL ' + state.hull + '%  ·  HEEL ' + (state.preDumpHeel || Math.round(state.heel)) + '° → ' + Math.round(state.heel) + '°  ·  WIND NW 14 → W 18', 660, fy + 52);
  // Bottom left: heel and wind graphs, the run's own history.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('HEEL °', 100, 566);
  ctx.fillText('WIND kt', 380, 566);
  paintSeries(ctx, state.heelHistory, 100, 580, 240, 120, '#c0392b', 24);
  paintSeries(ctx, state.windHistory, 380, 580, 240, 120, '#14655f', 24);
  // Bottom right: the next voyage.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('NEXT VOYAGE — PICK 1 OF 3', 660, 566);
  ctx.font = '20px system-ui, sans-serif';
  NEXT_VOYAGES.forEach((v, i) => ctx.fillText((i + 1) + ' · ' + v, 660, 600 + i * 32));
  registerButtons(input, [{ id: 'again', x: w / 2 - 130, y: 716, w: 260, h: 0 }]);
}

function paintSeries(ctx, values, x, y, w, h, color, max) {
  if (!values || values.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 35, 43, 0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  values.forEach((v, i) => {
    const px = x + (i / (values.length - 1)) * w;
    const py = y + h - (Math.min(max, v) / max) * (h - 12) - 6;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  values.forEach((v, i) => {
    const px = Math.max(x + 14, Math.min(x + w - 14, x + (i / (values.length - 1)) * w));
    const py = y + h - (Math.min(max, v) / max) * (h - 12) - 6;
    ctx.fillText(String(v), px, py - 8);
  });
  ctx.textAlign = 'left';
  ctx.restore();
}

function paintBattleCallout(ctx, state) {
  if (state.hull > 45 || state.mode !== 'play') return;
  ctx.save();
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.textAlign = 'center';
  const text = 'DUMP CARGO TO LEVEL GUNS';
  const tw = ctx.measureText(text).width;
  ctx.fillRect(CANVAS.width / 2 - tw / 2 - 20, 180, tw + 40, 50);
  ctx.fillStyle = '#f3e6c8';
  ctx.fillText(text, CANVAS.width / 2, 215);
  if (state.preDumpHeel > 0) {
    ctx.font = '26px Georgia, serif';
    const before = (state.preDumpSpeed || 7.8).toFixed(1);
    const sub = 'HEEL ' + state.preDumpHeel + '° → ' + Math.round(state.heel) + '°  ·  SPEED ' + before + ' → ' + state.speedKn.toFixed(1) + ' kn  ·  WIND W ' + Math.round(state.wind.speed) + ' kt';
    const sw = ctx.measureText(sub).width;
    ctx.fillStyle = 'rgba(20, 35, 43, 0.88)';
    ctx.fillRect(CANVAS.width / 2 - sw / 2 - 16, 236, sw + 32, 38);
    ctx.fillStyle = '#f3e6c8';
    ctx.fillText(sub, CANVAS.width / 2, 263);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

function nearestShown(state) {
  // What the render draws the arc at: the nearest enemy still afloat,
  // struck ones included — a struck sloop is still the duel, and the
  // battle shot's arcs and damage numbers hang off her.
  let best = null;
  let bestD = 1e9;
  for (const e of state.enemies) {
    if (e.sunk) continue;
    const d = Math.hypot(e.x - state.ship.x, e.y - state.ship.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return bestD < 560 ? best : null;
}

export function render(ctx, state, input) {
  const w = CANVAS.width;
  const h = CANVAS.height;
  const time = state.clock;
  paintSky(ctx, w, time);
  paintSea(ctx, w, h, time);
  drawChart(ctx, w, h, state.route, time);
  const foe = nearestShown(state);
  if (foe && state.mode === 'play') paintBattleFxFoe(ctx, state, foe);
  if (state.mode !== 'port') {
    for (const e of state.enemies) paintRaider(ctx, e, time, 1);
  }
  if (foe && state.mode === 'play') {
    const arc = aimArc(state.ship, state.heel, foe.x, foe.y);
    const distNm = (Math.hypot(foe.x - state.ship.x, foe.y - state.ship.y) / 196).toFixed(1);
    if (state.preDumpArc && state.mode === 'play' && state.hull <= 45) {
      paintArc(ctx, state.ship.x, state.ship.y, state.preDumpArc, {
        color: '#c0392b', width: 5, alpha: 0.5, label: 'BEFORE — HEEL ' + state.preDumpHeel + '° · WIDE', labelFont: 'bold 20px Georgia, serif',
      });
      paintArc(ctx, state.ship.x, state.ship.y, state.lastArc || arc, {
        color: '#f2a33c', width: 7, label: 'AFTER DUMP — HEEL ' + Math.round(state.heel) + '° · ON TARGET', labelFont: 'bold 20px Georgia, serif',
      });
    } else if (!foe.struck) {
      paintArc(ctx, state.ship.x, state.ship.y, arc, {
        color: state.heel > 12 ? '#c0392b' : '#f2a33c', width: 7, labelDx: -140,
        label: arc.wide ? 'ARC BENDS WITH HEEL — MISS' : 'CANNON ARC — ' + Math.round(arc.dist) + ' yd',
      });
      chip(ctx, 'ENEMY ' + distNm + ' nm', foe.x, foe.y + 118, 'bold 22px Georgia, serif');
    } else {
      chip(ctx, 'ENEMY ' + distNm + ' nm', foe.x, foe.y + 118, 'bold 22px Georgia, serif');
    }
  }
  paintBrig(ctx, state.ship, state.heel, state.swellLift, time, state.recoil || 0, state.mode === 'play');
  paintWake(ctx, state.ship, time, state.hull <= 45);
  if (state.mode === 'play') paintBattleFx(ctx, state, foe);
  paintBalls(ctx, state.guns);
  if (state.mode === 'title') { paintTitle(ctx, state, input); return; }
  if (state.mode === 'port') {
    paintPort(ctx, state, input);
    // The threat stays on the horizon even at anchor: the port screen
    // draws its own small raider above the dim, so R3 never leaves.
    const horizon = state.enemies[0];
    if (horizon) {
      const hx = 1010;
      const hy = 170;
      paintRaider(ctx, { ...horizon, x: hx, y: hy }, time, 0.55);
      const dnm = (Math.hypot(hx - state.ship.x, hy - state.ship.y) / 196).toFixed(1);
      chip(ctx, 'ENEMY ' + dnm + ' nm', hx, hy - 92, 'bold 20px Georgia, serif');
    }
    return;
  }
  if (state.mode === 'over') { paintTally(ctx, state, input); return; }
  if (state.mode === 'win') { paintTally(ctx, state, input); return; }
  paintBattleCallout(ctx, state);
  paintHud(ctx, state, input);
}
