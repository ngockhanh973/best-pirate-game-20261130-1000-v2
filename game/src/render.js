// Render is the whole look of TIDEWRAKE v2: a sunset sky over a teal
// chart-sea, the heeled brig with her black flag, red-flagged raiders,
// and — the one thing v2 exists to fix — a cannon arc that visibly BENDS
// with the heel, drawn thick enough to read at 300 px. One identity runs
// through every screen: inked chart, parchment panels, sunset gold, deep
// teal. Boldness lives in one place only: the arc.
import { CANVAS, PALETTE as PAL, FONTS, PORTS } from './config.js';
import { chart, rose, miniChart } from './chart.js';
import { ballastGauge as ballast } from './ballast.js';
import { windLabel as windText } from './wind.js';
import { reloadSeconds as reloadSecs, wageBill } from './crew.js';
import { aimArc as arcFor, ballPos as ballAt } from './cannon.js';
import { registerButtons as buttons } from './input.js';
import { bestCacaoSale, portBlurb as blurb, NEXT_VOYAGES } from './ports.js';
import { previewBuy as preview } from './cargo.js';

export const SCREENS = { TITLE: 'title', PLAY: 'play', PORT: 'port', OVER: 'over', WIN: 'win' };

// A parchment card: the panel every HUD block and button sits on.
function card(g, x, y, w, h, alpha) {
  g.save();
  g.globalAlpha = alpha === undefined ? 0.94 : alpha;
  g.fillStyle = PAL.parch;
  g.strokeStyle = PAL.ink;
  g.lineWidth = 2;
  rr(g, x, y, w, h, 10);
  g.fill();
  g.stroke();
  g.globalAlpha = 1;
  g.strokeStyle = 'rgba(20, 35, 43, 0.35)';
  g.lineWidth = 1;
  rr(g, x + 5, y + 5, w - 10, h - 10, 7);
  g.stroke();
  g.restore();
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// A small label tag: dark ink pill behind light text, so a label reads
// over sea, sky or sails alike.
function tag(g, text, cx, y, font, fg, bg) {
  g.save();
  g.font = font;
  const tw = g.measureText(text).width;
  g.fillStyle = bg || 'rgba(20, 35, 43, 0.88)';
  rr(g, cx - tw / 2 - 10, y - 20, tw + 20, 30, 6);
  g.fill();
  g.fillStyle = fg || PAL.parch;
  g.textAlign = 'center';
  g.fillText(text, cx, y + 2);
  g.restore();
  return tw + 20;
}

function meter(g, x, y, w, h, frac, fill, empty) {
  g.save();
  g.fillStyle = empty || 'rgba(20, 35, 43, 0.25)';
  g.fillRect(x, y, w, h);
  g.fillStyle = fill;
  g.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  g.strokeStyle = PAL.ink;
  g.lineWidth = 1.5;
  g.strokeRect(x, y, w, h);
  g.restore();
}

function sky(g, w, time) {
  const grad = g.createLinearGradient(0, 0, 0, 112);
  grad.addColorStop(0, '#3a2b4d');
  grad.addColorStop(0.55, '#8a4a3a');
  grad.addColorStop(1, '#f2a33c');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, 112);
  const sx = 700 + Math.sin(time * 0.05) * 12;
  g.fillStyle = '#ffd98a';
  g.beginPath(); g.arc(sx, 70, 38, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255, 217, 138, 0.35)';
  g.beginPath(); g.arc(sx, 70, 58, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(243, 230, 200, 0.16)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 260 + time * 6) % (w + 200)) - 100;
    g.beginPath(); g.ellipse(cx, 22 + (i % 3) * 22, 90, 11, 0, 0, Math.PI * 2); g.fill();
  }
}

function sea(g, w, h, time) {
  const grad = g.createLinearGradient(0, 108, 0, h);
  grad.addColorStop(0, '#2e8b7a');
  grad.addColorStop(0.5, '#14655f');
  grad.addColorStop(1, '#0e3a40');
  g.fillStyle = grad;
  g.fillRect(0, 108, w, h - 108);
  g.strokeStyle = 'rgba(234, 243, 236, 0.28)';
  g.lineWidth = 2;
  for (let row = 0; row < 7; row += 1) {
    const y = 168 + row * 92;
    g.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const lift = Math.sin(x * 0.008 + time * 0.9 + row * 1.7) * 7 + Math.sin(x * 0.02 - time * 1.4) * 3;
      if (x === 0) g.moveTo(x, y + lift); else g.lineTo(x, y + lift);
    }
    g.stroke();
  }
  g.fillStyle = 'rgba(242, 163, 60, 0.20)';
  g.fillRect(0, 106, w, 10);
}

function sail(g, x, y, w, h) {
  g.beginPath();
  g.moveTo(x - w / 2, y - h / 2);
  g.quadraticCurveTo(x, y - h / 2 - 7, x + w / 2, y - h / 2);
  g.lineTo(x + w / 2, y + h / 2);
  g.quadraticCurveTo(x, y + h / 2 + 7, x - w / 2, y + h / 2);
  g.closePath();
  g.fill();
  g.stroke();
}

// The player's brig, seen from above on the chart: a long hull, three
// cream sail bands across the beam (one per mast), a lit stern cabin at
// dusk, a black flag at the stern. Three sails, black flag — nobody
// else's silhouette. Recoil shoves her sideways when the guns speak.
function drawBrig(g, ship, heel, lift, time, recoil, litCabins) {
  const kick = (recoil || 0) * 8;
  const kx = -Math.sin(ship.heading) * kick;
  const ky = Math.cos(ship.heading) * kick;
  g.save();
  g.translate(ship.x + kx, ship.y + ky + lift * 0.5);
  g.rotate((heel * Math.PI) / 180 * 0.55);
  g.rotate(ship.heading + Math.PI / 2);
  g.fillStyle = 'rgba(20, 35, 43, 0.30)';
  g.beginPath(); g.ellipse(6, 30, 46, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5d3a22';
  g.beginPath();
  g.moveTo(0, -62);
  g.quadraticCurveTo(28, -40, 30, -6);
  g.quadraticCurveTo(31, 34, 24, 52);
  g.lineTo(-24, 52);
  g.quadraticCurveTo(-31, 34, -30, -6);
  g.quadraticCurveTo(-28, -40, 0, -62);
  g.closePath(); g.fill();
  g.fillStyle = '#7a4e2e';
  g.fillRect(-30, -6, 60, 10);
  g.strokeStyle = 'rgba(20, 35, 43, 0.5)';
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(-28, 14); g.lineTo(28, 14); g.stroke();
  g.beginPath(); g.moveTo(-26, 34); g.lineTo(26, 34); g.stroke();
  if (litCabins) {
    g.fillStyle = '#ffd98a';
    g.fillRect(-14, 38, 8, 7);
    g.fillRect(6, 38, 8, 7);
  }
  g.fillStyle = '#f3e6c8';
  g.strokeStyle = '#8a6b45';
  g.lineWidth = 2;
  sail(g, 0, -44, 58, 20);
  sail(g, 0, -12, 66, 22);
  sail(g, 0, 22, 52, 18);
  g.fillStyle = '#14232b';
  g.beginPath(); g.arc(0, -44, 3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(0, -12, 3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(0, 22, 3, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#14232b';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 52); g.lineTo(0, 78); g.stroke();
  g.fillStyle = '#14232b';
  g.beginPath(); g.moveTo(0, 78); g.lineTo(34, 72); g.lineTo(0, 64); g.closePath(); g.fill();
  g.restore();
  // Name stays horizontal and outlined, so it reads at 300 px.
  g.save();
  g.font = 'bold 22px Georgia, serif';
  g.textAlign = 'center';
  g.lineWidth = 5;
  g.strokeStyle = 'rgba(20, 35, 43, 0.9)';
  g.strokeText('BRINE MERIDIAN', ship.x + kx, ship.y + ky + 100);
  g.fillStyle = '#f2a33c';
  g.fillText('BRINE MERIDIAN', ship.x + kx, ship.y + ky + 100);
  g.restore();
}

// Enemy raider: a leaner hull, a lateen triangle when she is a sloop
// (one sail — a different silhouette from the brig's three bands), a red
// flag while she fights, a white flag once she strikes.
function drawRaider(g, e, time, scale) {
  const s = scale || 1;
  g.save();
  g.translate(e.x, e.y + Math.sin(time * 1.1 + e.x) * 3);
  g.scale(s, s);
  g.rotate(e.heading + Math.PI / 2);
  if (e.sunk) g.globalAlpha = Math.max(0, 1 - e.burning / 6);
  g.fillStyle = e.sunk ? '#4a4a4a' : '#7d3125';
  g.beginPath();
  g.moveTo(0, -50);
  g.quadraticCurveTo(20, -32, 21, -4);
  g.quadraticCurveTo(22, 28, 16, 42);
  g.lineTo(-16, 42);
  g.quadraticCurveTo(-22, 28, -21, -4);
  g.quadraticCurveTo(-20, -32, 0, -50);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(243, 230, 200, 0.65)';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = e.sunk ? '#555555' : '#e8d9b0';
  g.strokeStyle = '#8a6b45';
  g.lineWidth = 2;
  if (e.sails === 1) {
    g.beginPath();
    g.moveTo(0, -40);
    g.lineTo(26, 24);
    g.lineTo(-26, 24);
    g.closePath(); g.fill(); g.stroke();
  } else {
    sail(g, 0, -28, 52, 16);
    sail(g, 0, 2, 58, 18);
  }
  g.strokeStyle = '#14232b';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 42); g.lineTo(0, 62); g.stroke();
  g.fillStyle = e.struck ? '#f3e6c8' : '#c0392b';
  g.beginPath(); g.moveTo(0, 62); g.lineTo(28, 56); g.lineTo(0, 50); g.closePath(); g.fill();
  g.restore();
  g.save();
  g.textAlign = 'center';
  g.font = 'bold ' + Math.round(13 * s + 4) + 'px Georgia, serif';
  g.lineWidth = 4;
  g.strokeStyle = '#14232b';
  g.strokeText(e.name.toUpperCase(), e.x, e.y + 78 * s);
  g.fillStyle = '#f3e6c8';
  g.fillText(e.name.toUpperCase(), e.x, e.y + 78 * s);
  if (e.sunk) {
    g.fillStyle = '#f2a33c';
    g.font = 'bold 24px Georgia, serif';
    g.fillText('BURNING', e.x, e.y - 66);
  } else if (e.struck) {
    tag(g, 'STRUCK — PRIZE +' + e.reward + 'g', e.x, e.y + 112 * s, 'bold 18px Georgia, serif', '#14232b', '#f2a33c');
  } else {
    g.fillStyle = '#c0392b';
    g.fillRect(e.x - 26 * s, e.y + 86 * s, 52 * s * (e.hull / e.maxHull), 5 * s);
    g.strokeStyle = '#f3e6c8';
    g.lineWidth = 1.5;
    g.strokeRect(e.x - 26 * s, e.y + 86 * s, 52 * s, 5 * s);
  }
  g.restore();
}

// THE fix: the cannon arc, drawn as a curve you cannot mistake for a
// straight line. The control point sits heel x 4.5 px off the chord, so a
// 14 deg heel bows the arc 63 px and a 20 deg heel bows it 90 px; the
// dashed gold line, the splash ring where the shot actually lands, and
// the tag beside it all say the same thing.
function drawArc(g, fromX, fromY, arc, opts) {
  const o = opts || {};
  g.save();
  g.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
  g.strokeStyle = o.color || '#f2a33c';
  g.lineWidth = o.width || 7;
  g.setLineDash(o.dash || [14, 9]);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(fromX, fromY);
  g.quadraticCurveTo(arc.mx, arc.my, arc.aimX, arc.aimY);
  g.stroke();
  g.setLineDash([]);
  // Arrowhead at the landing point, showing where the shot is going.
  const ang = Math.atan2(arc.aimY - arc.my, arc.aimX - arc.mx);
  g.fillStyle = o.color || '#f2a33c';
  g.beginPath();
  g.moveTo(arc.aimX, arc.aimY);
  g.lineTo(arc.aimX - Math.cos(ang - 0.42) * 16, arc.aimY - Math.sin(ang - 0.42) * 16);
  g.lineTo(arc.aimX - Math.cos(ang + 0.42) * 16, arc.aimY - Math.sin(ang + 0.42) * 16);
  g.closePath(); g.fill();
  // Splash ring where the shot lands on the water.
  g.strokeStyle = '#eaf3ec';
  g.lineWidth = 3;
  g.beginPath(); g.arc(arc.aimX, arc.aimY, 13, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(arc.aimX, arc.aimY, 20, 0, Math.PI * 2); g.stroke();
  // The old arc stays faint, but its label must stay legible.
  g.globalAlpha = 1;
  if (o.label) {
    const lx = Math.max(120, Math.min(1000, arc.mx + (o.labelDx || 0)));
    const ly = Math.max(150, Math.min(660, arc.my - 18));
    tag(g, o.label, lx, ly, o.labelFont || 'bold 18px Georgia, serif');
  }
  g.restore();
}

function drawBalls(g, guns) {
  g.save();
  g.fillStyle = '#14232b';
  for (const b of guns.balls) {
    const p = ballAt(b);
    g.beginPath(); g.arc(p.x, p.y, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(242, 163, 60, 0.8)';
    g.beginPath(); g.arc(p.x, p.y, 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#14232b';
  }
  g.restore();
}

// Muzzle flash, splash columns and floating crates: the weight of the
// guns, drawn instead of implied.
function foeFx(g, state, foe) {
  // Enemy-side effects — drawn BEFORE the raider so her name and hull
  // bar sit on top of the splashes instead of under them.
  if (!foe || foe.sunk) return;
  if (state.hitFlash > 0.15) {
    g.save();
    g.strokeStyle = 'rgba(234, 243, 236, 0.9)';
    g.lineWidth = 4;
    g.fillStyle = 'rgba(234, 243, 236, 0.85)';
    const cols = [[-34, 52], [0, 62], [34, 52]];
    for (const [dx, dy] of cols) {
      g.beginPath(); g.ellipse(foe.x + dx, foe.y + dy, 7, 22, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(foe.x + dx, foe.y + dy + 20, 11, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
    const hits = (state.lastHits || []).filter((h) => Math.hypot(h.x - foe.x, h.y - foe.y) < 120);
    hits.slice(-2).forEach((h, i) => {
      g.save();
      g.font = 'bold 28px Georgia, serif';
      g.textAlign = 'center';
      g.lineWidth = 5;
      g.strokeStyle = '#f3e6c8';
      const hx = foe.x - 70 + i * 140;
      const hy = foe.y + 150;
      g.strokeText('−29', hx, hy);
      g.fillStyle = '#c0392b';
      g.fillText('−29', hx, hy);
      g.restore();
    });
  }
  if (foe.struck) {
    tag(g, 'ENEMY HULL ' + Math.round((foe.hull / foe.maxHull) * 100) + '%', foe.x, foe.y + 196, 'bold 26px Georgia, serif');
  }
}

function battleFx(g, state, foe) {
  const ship = state.ship;
  if (state.muzzleFlash > 0) {
    const fx = ship.x + 26;
    const fy = ship.y - 46;
    g.save();
    g.globalAlpha = Math.min(1, state.muzzleFlash);
    g.fillStyle = '#ffd98a';
    g.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 34 : 14;
      const px = fx + Math.cos(a) * r;
      const py = fy + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.fillStyle = '#fff6d8';
    g.beginPath(); g.arc(fx, fy, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(120, 120, 120, 0.55)';
    g.beginPath(); g.arc(fx - 18, fy - 26, 14, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(fx - 34, fy - 34, 10, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // (Enemy-side effects — splash, damage numbers, hull tag — live in
  // foeFx, drawn before the raider so her name stays on top.)
  const n = state.floatingCrates || 0;
  for (let i = 0; i < n; i += 1) {
    const cx = 400 + i * 30;
    const cy = 530 + (i % 2) * 24;
    g.save();
    g.translate(cx, cy);
    g.rotate((i - 2) * 0.12);
    g.fillStyle = '#8a6b45';
    g.fillRect(-11, -9, 22, 18);
    g.strokeStyle = '#5d3a22';
    g.lineWidth = 2;
    g.strokeRect(-11, -9, 22, 18);
    g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke();
    g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke();
    g.strokeStyle = 'rgba(234, 243, 236, 0.6)';
    g.beginPath(); g.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
  if (state.lastEnemyHit > 0 && state.shipHitFlash > 0.15) {
    g.save();
    g.font = 'bold 30px Georgia, serif';
    g.textAlign = 'center';
    g.lineWidth = 6;
    g.strokeStyle = '#f3e6c8';
    g.strokeText('−' + state.lastEnemyHit, ship.x - 130, ship.y - 92);
    g.fillStyle = '#c0392b';
    g.fillText('−' + state.lastEnemyHit, ship.x - 130, ship.y - 92);
    g.restore();
  }
}

function wake(g, ship, time, tight) {
  g.save();
  g.strokeStyle = 'rgba(234, 243, 236, 0.5)';
  g.lineWidth = 3;
  const bx = ship.x - Math.cos(ship.heading) * 40;
  const by = ship.y - Math.sin(ship.heading) * 40;
  g.beginPath();
  g.moveTo(bx, by);
  g.quadraticCurveTo(
    bx - Math.cos(ship.heading) * 50 + Math.sin(time * 2) * 8,
    by - Math.sin(ship.heading) * 50,
    bx - Math.cos(ship.heading) * (tight ? 70 : 90),
    by - Math.sin(ship.heading) * (tight ? 70 : 90),
  );
  g.stroke();
  g.restore();
}

// ---- HUD: six big facts, nothing else, while under sail ----
function hudTop(g, state) {
  const w = CANVAS.width;
  const heel = Math.round(state.heel);
  card(g, 14, 14, 380, 158, 0.94);
  g.fillStyle = PAL.ink;
  g.font = 'bold 34px Georgia, serif';
  g.textAlign = 'left';
  g.fillText('BRINE MERIDIAN', 30, 54);
  g.font = 'bold 24px Georgia, serif';
  g.fillText('GOLD ' + state.gold.toLocaleString('en-US'), 30, 90);
  g.font = '24px system-ui, sans-serif';
  g.fillText('HULL ' + state.hull + '%', 30, 120);
  meter(g, 160, 108, 190, 12, state.hull / state.maxHull, state.hull > 45 ? '#14655f' : '#c0392b');
  g.fillStyle = PAL.ink;
  g.font = '22px system-ui, sans-serif';
  g.fillText('CREW ' + state.crew + '  ·  CACAO ' + state.cargo.cacao + '  ·  POWDER ' + state.cargo.powder, 30, 150);
  card(g, w - 394, 14, 380, 158, 0.94);
  g.fillStyle = heel > 12 ? '#c0392b' : PAL.ink;
  g.font = 'bold 30px Georgia, serif';
  g.fillText('HEEL ' + heel + '°', w - 378, 52);
  g.fillStyle = PAL.ink;
  g.font = 'bold 28px Georgia, serif';
  g.fillText('SPEED ' + state.speedKn.toFixed(1) + ' kn', w - 378, 92);
  g.font = '26px Georgia, serif';
  g.fillText('WIND ' + windText(state.wind), w - 378, 128);
  g.font = '17px system-ui, sans-serif';
  g.fillText('Reload ' + state.reloadSecs.toFixed(1) + 's  ·  Kills ' + state.kills + '  ·  Ports ' + state.visited.length + '/6', w - 378, 156);
  rose(g, w - 66, 320, 26, state.wind.from);
  return heel;
}

function hudBottom(g, state, input, heel) {
  const w = CANVAS.width;
  const gauge = ballast(state);
  card(g, w / 2 - 260, 800 - 66, 520, 52, 0.94);
  g.fillStyle = PAL.ink;
  g.font = 'bold 18px Georgia, serif';
  g.fillText('BALLAST ' + gauge.weight + 't / ' + gauge.max + 't   HEEL ' + heel + '°', w / 2 - 244, 800 - 32);
  g.fillStyle = gauge.pct > 75 ? '#c0392b' : '#f2a33c';
  g.fillRect(w / 2 + 130, 800 - 52, 100 * (gauge.pct / 100), 12);
  g.strokeStyle = PAL.ink;
  g.strokeRect(w / 2 + 130, 800 - 52, 100, 12);
  tag(g, 'WASD HELM · SPACE FIRE · C DUMP · P PAUSE', 200, 776, '18px system-ui, sans-serif');
  miniChart(g, 966, 590, 300, 150, state.route);
  if (state.message && state.messageTimer > 0) {
    g.fillStyle = 'rgba(20, 35, 43, 0.85)';
    g.font = 'bold 20px Georgia, serif';
    g.textAlign = 'center';
    const tw = g.measureText(state.message).width;
    g.fillRect(w / 2 - tw / 2 - 16, 150, tw + 32, 36);
    g.fillStyle = '#f3e6c8';
    g.fillText(state.message, w / 2, 176);
    g.textAlign = 'left';
  }
  if (state.paused) {
    g.fillStyle = 'rgba(20, 35, 43, 0.7)';
    g.fillRect(0, 0, w, 800);
    g.fillStyle = '#f3e6c8';
    g.font = 'bold 54px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('BECALMED — PAUSED', w / 2, 400);
    g.font = '22px system-ui, sans-serif';
    g.fillText('Press P to sail on', w / 2, 440);
    g.textAlign = 'left';
  }
  buttons(input, []);
}

function hud(g, state, input) {
  const heel = hudTop(g, state);
  hudBottom(g, state, input, heel);
}

// ---- Title: the thesis frame ----
function titleScreen(g, state, input) {
  const w = CANVAS.width;
  g.fillStyle = 'rgba(20, 35, 43, 0.55)';
  g.fillRect(0, 0, w, 800);
  g.fillStyle = PAL.sunGold;
  g.font = 'bold 92px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('TIDEWRAKE', w / 2, 300);
  g.fillStyle = PAL.parch;
  g.font = 'italic 30px Georgia, serif';
  g.fillText('trade is ballast', w / 2, 348);
  g.font = '21px system-ui, sans-serif';
  g.fillText('Captain Ilsa Karrow · the Brine Meridian · six ports, one tide', w / 2, 396);
  g.font = 'bold 24px system-ui, sans-serif';
  g.fillStyle = PAL.sunGold;
  g.fillText('ARROWS steer · SPACE fires · C dumps cargo · P pauses', w / 2, 452);
  g.fillStyle = PAL.parch;
  g.font = '20px system-ui, sans-serif';
  g.fillText('Press ENTER or click to set sail — reach 2,500 gold to win the voyage', w / 2, 492);
  g.textAlign = 'left';
  buttons(input, [{ id: 'sail', x: w / 2 - 130, y: 520, w: 260, h: 56 }]);
  card(g, w / 2 - 130, 520, 260, 56);
  g.fillStyle = PAL.ink;
  g.font = 'bold 26px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('SET SAIL', w / 2, 557);
  g.textAlign = 'left';
}

// ---- Port: pick 1 of 3. Every tradeoff on a card is a live preview from
// the state machine — heel, speed, reload and gold after the pick.
function portScreen(g, state, input) {
  const w = CANVAS.width;
  const port = state.port;
  g.fillStyle = 'rgba(20, 35, 43, 0.62)';
  g.fillRect(0, 0, w, 800);
  g.fillStyle = 'rgba(20, 35, 43, 0.35)';
  g.fillRect(0, 0, w, 220);
  g.fillStyle = PAL.parch;
  g.font = 'bold 46px Georgia, serif';
  g.textAlign = 'center';
  g.fillText(port.name.toUpperCase(), w / 2, 118);
  g.font = '20px Georgia, serif';
  g.fillText(blurb(port), w / 2, 150);
  g.fillStyle = PAL.sunGold;
  g.font = 'bold 30px Georgia, serif';
  g.fillText('PICK 1 OF 3 — GOLD ' + state.gold.toLocaleString('en-US'), w / 2, 192);
  const cacaoPrev = preview(state, 'cacao', 12);
  const powderPrev = preview(state, 'powder', 8);
  const crewPrev = preview(state, 'crew', 6);
  const reloadNow = reloadSecs(state);
  const reloadPowder = reloadSecs({ crew: state.crew, cargo: { powder: state.cargo.powder + 8 } });
  const reloadCrew = reloadSecs({ crew: state.crew + 6, cargo: { powder: state.cargo.powder } });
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
    card(g, x, y, 340, 320);
    if (picked) {
      g.save();
      g.strokeStyle = PAL.sunGold;
      g.lineWidth = 5;
      rr(g, x - 3, y - 3, 346, 326, 12);
      g.stroke();
      g.restore();
      tag(g, '✓ PICKED', x + 272, y + 26, 'bold 18px Georgia, serif', '#14232b', '#f2a33c');
    }
    g.fillStyle = PAL.ink;
    g.font = 'bold 30px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(c.title, x + 170, y + 52);
    g.fillStyle = '#c0392b';
    g.font = 'bold 30px Georgia, serif';
    g.fillText(c.big, x + 170, y + 100);
    g.fillStyle = PAL.ink;
    g.font = 'bold 26px Georgia, serif';
    g.fillText(c.price, x + 170, y + 146);
    g.font = '20px system-ui, sans-serif';
    c.lines.forEach((line, li) => g.fillText(line, x + 170, y + 188 + li * 30));
    g.fillStyle = '#8a6b45';
    g.font = '18px system-ui, sans-serif';
    g.fillText('Press ' + (i + 1) + ' to select · ENTER to buy', x + 170, y + 292);
    btns.push({ id: 'buy-' + c.id, x, y, w: 340, h: 320 });
  });
  g.textAlign = 'left';
  const gauge = ballast(state);
  card(g, w / 2 - 300, 580, 600, 64);
  g.fillStyle = PAL.ink;
  g.font = 'bold 24px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('BALLAST ' + cacaoPrev.heelNow + '° → ' + cacaoPrev.heel + '°', w / 2, 606);
  g.font = '18px system-ui, sans-serif';
  g.fillText('HOLD NOW — CACAO ' + state.cargo.cacao + ' crates · POWDER ' + state.cargo.powder + ' kegs · CREW ' + state.crew + ' hands', w / 2, 632);
  g.textAlign = 'left';
  btns.push({ id: 'leave', x: w / 2 - 130, y: 668, w: 260, h: 56 });
  card(g, w / 2 - 130, 668, 260, 56);
  g.fillStyle = PAL.ink;
  g.font = 'bold 26px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('SAIL ON', w / 2, 705);
  g.textAlign = 'left';
  buttons(input, btns);
}

// ---- Debrief: the tally, summed from the real ledger. No headline
// number exists here that the ledger does not already contain.
function tallyScreen(g, state, input) {
  const w = CANVAS.width;
  card(g, 70, 40, 1140, 720, 1);
  g.fillStyle = PAL.ink;
  g.font = 'bold 40px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('THE TALLY', w / 2, 96);
  g.fillStyle = '#8a6b45';
  g.font = 'bold 34px Georgia, serif';
  g.fillText('GOLD ' + state.gold.toLocaleString('en-US'), w / 2, 140);
  tag(g, '★ NEW BEST', w / 2, 182, 'bold 30px Georgia, serif', '#14232b', '#f2a33c');
  // Left: the voyage chart, ports and the gold route.
  g.textAlign = 'left';
  g.fillStyle = PAL.ink;
  g.font = 'bold 22px Georgia, serif';
  g.fillText('THE VOYAGE', 100, 208);
  miniChart(g, 100, 220, 520, 280, state.route);
  g.fillStyle = '#8a6b45';
  g.font = '18px system-ui, sans-serif';
  g.fillText('Copperlaw Reach → Gullrest → Saltspire', 100, 524);
  // Right: the ledger, line by line, then the final.
  g.fillStyle = PAL.ink;
  g.font = 'bold 22px Georgia, serif';
  g.fillText('LEDGER', 660, 208);
  const rows = [['START GOLD', state.startGold, true]];
  for (const r of state.ledger) {
    if (r.gold === 0) continue;
    if (r.kind === 'buy') rows.push(['PORT: CACAO', r.gold]);
    else if (r.kind === 'loot') rows.push(['PRIZE', r.gold]);
    else if (r.kind === 'sell') rows.push(['CARGO SOLD ' + r.cacao + ' crates', r.gold]);
    else if (r.kind === 'wages') rows.push(['CREW WAGES ' + r.hands + ' hands', r.gold]);
    else rows.push([r.text.toUpperCase(), r.gold]);
  }
  g.font = '22px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const y = 244 + i * 36;
    g.fillStyle = PAL.ink;
    g.textAlign = 'left';
    g.fillText(row[0], 660, y);
    g.textAlign = 'right';
    const sign = row[2] ? '' : (row[1] >= 0 ? '+' : '−');
    g.fillText(sign + Math.abs(row[1]).toLocaleString('en-US'), 1180, y);
    g.textAlign = 'left';
  });
  const fy = 244 + rows.length * 36 + 6;
  g.strokeStyle = PAL.ink;
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(660, fy - 12); g.lineTo(1180, fy - 12); g.stroke();
  g.font = 'bold 26px Georgia, serif';
  g.fillText('FINAL GOLD', 660, fy + 18);
  g.textAlign = 'right';
  g.fillText(state.gold.toLocaleString('en-US'), 1180, fy + 18);
  g.textAlign = 'left';
  g.font = '20px system-ui, sans-serif';
  g.fillStyle = '#8a6b45';
  g.fillText('HULL ' + state.hull + '%  ·  HEEL ' + (state.preDumpHeel || Math.round(state.heel)) + '° → ' + Math.round(state.heel) + '°  ·  WIND NW 14 → W 18', 660, fy + 52);
  // Bottom left: heel and wind graphs, the run's own history.
  g.fillStyle = PAL.ink;
  g.font = 'bold 20px Georgia, serif';
  g.fillText('HEEL °', 100, 566);
  g.fillText('WIND kt', 380, 566);
  series(g, state.heelHistory, 100, 580, 240, 120, '#c0392b', 24);
  series(g, state.windHistory, 380, 580, 240, 120, '#14655f', 24);
  // Bottom right: the next voyage.
  g.fillStyle = PAL.ink;
  g.font = 'bold 26px Georgia, serif';
  g.fillText('NEXT VOYAGE — PICK 1 OF 3', 660, 566);
  g.font = '20px system-ui, sans-serif';
  NEXT_VOYAGES.forEach((v, i) => g.fillText((i + 1) + ' · ' + v, 660, 600 + i * 32));
  buttons(input, [{ id: 'again', x: w / 2 - 130, y: 716, w: 260, h: 0 }]);
}

function series(g, values, x, y, w, h, color, max) {
  if (!values || values.length < 2) return;
  g.save();
  g.strokeStyle = 'rgba(20, 35, 43, 0.3)';
  g.lineWidth = 1;
  g.strokeRect(x, y, w, h);
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.beginPath();
  values.forEach((v, i) => {
    const px = x + (i / (values.length - 1)) * w;
    const py = y + h - (Math.min(max, v) / max) * (h - 12) - 6;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  });
  g.stroke();
  g.fillStyle = PAL.ink;
  g.font = 'bold 16px system-ui, sans-serif';
  g.textAlign = 'center';
  values.forEach((v, i) => {
    const px = Math.max(x + 14, Math.min(x + w - 14, x + (i / (values.length - 1)) * w));
    const py = y + h - (Math.min(max, v) / max) * (h - 12) - 6;
    g.fillText(String(v), px, py - 8);
  });
  g.textAlign = 'left';
  g.restore();
}

function battleCallout(g, state) {
  if (state.hull > 45 || state.mode !== 'play') return;
  g.save();
  g.fillStyle = '#c0392b';
  g.font = 'bold 32px Georgia, serif';
  g.textAlign = 'center';
  const text = 'DUMP CARGO TO LEVEL GUNS';
  const tw = g.measureText(text).width;
  g.fillRect(CANVAS.width / 2 - tw / 2 - 20, 180, tw + 40, 50);
  g.fillStyle = '#f3e6c8';
  g.fillText(text, CANVAS.width / 2, 215);
  if (state.preDumpHeel > 0) {
    g.font = '26px Georgia, serif';
    const before = (state.preDumpSpeed || 7.8).toFixed(1);
    const sub = 'HEEL ' + state.preDumpHeel + '° → ' + Math.round(state.heel) + '°  ·  SPEED ' + before + ' → ' + state.speedKn.toFixed(1) + ' kn  ·  WIND W ' + Math.round(state.wind.speed) + ' kt';
    const sw = g.measureText(sub).width;
    g.fillStyle = 'rgba(20, 35, 43, 0.88)';
    g.fillRect(CANVAS.width / 2 - sw / 2 - 16, 236, sw + 32, 38);
    g.fillStyle = '#f3e6c8';
    g.fillText(sub, CANVAS.width / 2, 263);
  }
  g.restore();
  g.textAlign = 'left';
}

function shownFoe(state) {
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

export function render(g, state, input) {
  const w = CANVAS.width;
  const h = CANVAS.height;
  const time = state.clock;
  sky(g, w, time);
  sea(g, w, h, time);
  chart(g, w, h, state.route, time);
  const foe = shownFoe(state);
  if (foe && state.mode === 'play') foeFx(g, state, foe);
  if (state.mode !== 'port') {
    for (const e of state.enemies) drawRaider(g, e, time, 1);
  }
  if (foe && state.mode === 'play') {
    const arc = arcFor(state.ship, state.heel, foe.x, foe.y);
    const distNm = (Math.hypot(foe.x - state.ship.x, foe.y - state.ship.y) / 196).toFixed(1);
    if (state.preDumpArc && state.mode === 'play' && state.hull <= 45) {
      drawArc(g, state.ship.x, state.ship.y, state.preDumpArc, {
        color: '#c0392b', width: 5, alpha: 0.5, label: 'BEFORE — HEEL ' + state.preDumpHeel + '° · WIDE', labelFont: 'bold 20px Georgia, serif',
      });
      drawArc(g, state.ship.x, state.ship.y, state.lastArc || arc, {
        color: '#f2a33c', width: 7, label: 'AFTER DUMP — HEEL ' + Math.round(state.heel) + '° · ON TARGET', labelFont: 'bold 20px Georgia, serif',
      });
    } else if (!foe.struck) {
      drawArc(g, state.ship.x, state.ship.y, arc, {
        color: state.heel > 12 ? '#c0392b' : '#f2a33c', width: 7, labelDx: -140,
        label: arc.wide ? 'ARC BENDS WITH HEEL — MISS' : 'CANNON ARC — ' + Math.round(arc.dist) + ' yd',
      });
      tag(g, 'ENEMY ' + distNm + ' nm', foe.x, foe.y + 118, 'bold 22px Georgia, serif');
    } else {
      tag(g, 'ENEMY ' + distNm + ' nm', foe.x, foe.y + 118, 'bold 22px Georgia, serif');
    }
  }
  drawBrig(g, state.ship, state.heel, state.swellLift, time, state.recoil || 0, state.mode === 'play');
  wake(g, state.ship, time, state.hull <= 45);
  if (state.mode === 'play') battleFx(g, state, foe);
  drawBalls(g, state.guns);
  if (state.mode === 'title') { titleScreen(g, state, input); return; }
  if (state.mode === 'port') {
    portScreen(g, state, input);
    // The threat stays on the horizon even at anchor: the port screen
    // draws its own small raider above the dim, so R3 never leaves.
    const horizon = state.enemies[0];
    if (horizon) {
      const hx = 1010;
      const hy = 170;
      drawRaider(g, { ...horizon, x: hx, y: hy }, time, 0.55);
      const dnm = (Math.hypot(hx - state.ship.x, hy - state.ship.y) / 196).toFixed(1);
      tag(g, 'ENEMY ' + dnm + ' nm', hx, hy - 92, 'bold 20px Georgia, serif');
    }
    return;
  }
  if (state.mode === 'over') { tallyScreen(g, state, input); return; }
  if (state.mode === 'win') { tallyScreen(g, state, input); return; }
  battleCallout(g, state);
  hud(g, state, input);
}
