// The chart is the sea's skin: a faint inked grid, a compass rose, the six
// ports as islands, and the sailed route drawn in gold. The game is played
// on a chart, so the chart is drawn first and everything sails on top of
// it — and the debrief's big chart is the same drawing, larger.
import { PORTS, PALETTE } from './config.js';

export function drawChart(ctx, w, h, route, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(243, 230, 200, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 80; x < w; x += 160) {
    ctx.beginPath(); ctx.moveTo(x, 90); ctx.lineTo(x, h - 10); ctx.stroke();
  }
  for (let y = 140; y < h; y += 140) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // Contour rings: the sea has depth lines, not just a flat wash.
  ctx.strokeStyle = 'rgba(243, 230, 200, 0.07)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(640, 460, 420 + i * 90, 220 + i * 60, 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(243, 230, 200, 0.35)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHART OF THE SIX PORTS — TIDEWRAKE', 16, 786);
  if (route && route.length > 1) drawRoute(ctx, route);
  for (const p of PORTS) drawPortMark(ctx, p, time);
  ctx.restore();
}

export function drawRoute(ctx, route) {
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 163, 60, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(route[0].x, route[0].y);
  for (let i = 1; i < route.length; i += 1) ctx.lineTo(route[i].x, route[i].y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawPortMark(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = '#d9c48f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 20, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6b45';
  ctx.beginPath(); ctx.arc(-8, -4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, 5, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(243, 230, 200, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.arc(0, 0, 78 + Math.sin(time * 0.8) * 3, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), 0, 44);
  ctx.restore();
}

// A small chart inset: the same six ports and the same route, shrunk into
// a parchment box for the gameplay HUD.
export function drawMiniChart(ctx, x, y, w, h, route) {
  ctx.save();
  ctx.fillStyle = '#0e3a40';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.parch;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const sx = w / 1280;
  const sy = h / 800;
  ctx.strokeStyle = 'rgba(243, 230, 200, 0.16)';
  ctx.lineWidth = 1;
  for (let gx = x + 20; gx < x + w; gx += 34) {
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
  }
  for (let gy = y + 18; gy < y + h; gy += 30) {
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
  }
  if (route && route.length > 1) {
    ctx.strokeStyle = PALETTE.sunGold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + route[0].x * sx, y + route[0].y * sy);
    for (let i = 1; i < route.length; i += 1) ctx.lineTo(x + route[i].x * sx, y + route[i].y * sy);
    ctx.stroke();
  }
  for (const p of PORTS) {
    ctx.fillStyle = '#d9c48f';
    ctx.beginPath(); ctx.arc(x + p.x * sx, y + p.y * sy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.parch;
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase().split(' ')[0], x + p.x * sx, y + p.y * sy + 16);
  }
  ctx.fillStyle = PALETTE.sunGold;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHART — 6 PORTS', x + 8, y + 16);
  ctx.restore();
}

export function drawCompassRose(ctx, cx, cy, r, windFrom) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(243, 230, 200, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -r - 10);
  ctx.fillText('S', 0, r + 10);
  ctx.fillText('E', r + 10, 0);
  ctx.fillText('W', -r - 10, 0);
  const a = windFrom;
  ctx.strokeStyle = '#f2a33c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * -r * 0.8, Math.sin(a) * -r * 0.8);
  ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
  ctx.stroke();
  ctx.fillStyle = '#f2a33c';
  ctx.beginPath();
  ctx.arc(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}
