// The chart is the sea's skin: a faint inked grid, a compass rose, the six
// ports as islands, and the sailed route drawn in gold. The game is played
// on a chart, so the chart is drawn first and everything sails on top of
// it — and the debrief's big chart is the same drawing, larger.
import { PORTS, PALETTE as PAL } from './config.js';

export function chart(g, w, h, route, time) {
  g.save();
  g.strokeStyle = 'rgba(243, 230, 200, 0.10)';
  g.lineWidth = 1;
  for (let x = 80; x < w; x += 160) {
    g.beginPath(); g.moveTo(x, 90); g.lineTo(x, h - 10); g.stroke();
  }
  for (let y = 140; y < h; y += 140) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
  }
  // Contour rings: the sea has depth lines, not just a flat wash.
  g.strokeStyle = 'rgba(243, 230, 200, 0.07)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    g.beginPath();
    g.ellipse(640, 460, 420 + i * 90, 220 + i * 60, 0.2, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = 'rgba(243, 230, 200, 0.35)';
  g.font = '11px system-ui, sans-serif';
  g.textAlign = 'left';
  g.fillText('CHART OF THE SIX PORTS — TIDEWRAKE', 16, 786);
  if (route && route.length > 1) routeLine(g, route);
  for (const p of PORTS) portMark(g, p, time);
  g.restore();
}

export function routeLine(g, route) {
  g.save();
  g.strokeStyle = 'rgba(242, 163, 60, 0.85)';
  g.lineWidth = 2;
  g.setLineDash([7, 5]);
  g.beginPath();
  g.moveTo(route[0].x, route[0].y);
  for (let i = 1; i < route.length; i += 1) g.lineTo(route[i].x, route[i].y);
  g.stroke();
  g.setLineDash([]);
  g.restore();
}

export function portMark(g, p, time) {
  g.save();
  g.translate(p.x, p.y);
  g.fillStyle = '#d9c48f';
  g.beginPath();
  g.ellipse(0, 0, 34, 20, 0.3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#8a6b45';
  g.beginPath(); g.arc(-8, -4, 7, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(10, 5, 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(243, 230, 200, 0.9)';
  g.lineWidth = 1.5;
  g.setLineDash([4, 4]);
  g.beginPath(); g.arc(0, 0, 78 + Math.sin(time * 0.8) * 3, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#f3e6c8';
  g.font = 'bold 13px Georgia, serif';
  g.textAlign = 'center';
  g.fillText(p.name.toUpperCase(), 0, 44);
  g.restore();
}

// A small chart inset: the same six ports and the same route, shrunk into
// a parchment box for the gameplay HUD.
export function miniChart(g, x, y, w, h, route) {
  g.save();
  g.fillStyle = '#0e3a40';
  g.fillRect(x, y, w, h);
  g.strokeStyle = PAL.parch;
  g.lineWidth = 2;
  g.strokeRect(x, y, w, h);
  const sx = w / 1280;
  const sy = h / 800;
  g.strokeStyle = 'rgba(243, 230, 200, 0.16)';
  g.lineWidth = 1;
  for (let gx = x + 20; gx < x + w; gx += 34) {
    g.beginPath(); g.moveTo(gx, y); g.lineTo(gx, y + h); g.stroke();
  }
  for (let gy = y + 18; gy < y + h; gy += 30) {
    g.beginPath(); g.moveTo(x, gy); g.lineTo(x + w, gy); g.stroke();
  }
  if (route && route.length > 1) {
    g.strokeStyle = PAL.sunGold;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + route[0].x * sx, y + route[0].y * sy);
    for (let i = 1; i < route.length; i += 1) g.lineTo(x + route[i].x * sx, y + route[i].y * sy);
    g.stroke();
  }
  for (const p of PORTS) {
    g.fillStyle = '#d9c48f';
    g.beginPath(); g.arc(x + p.x * sx, y + p.y * sy, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = PAL.parch;
    g.font = 'bold 10px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(p.name.toUpperCase().split(' ')[0], x + p.x * sx, y + p.y * sy + 16);
  }
  g.fillStyle = PAL.sunGold;
  g.font = 'bold 12px Georgia, serif';
  g.textAlign = 'left';
  g.fillText('CHART — 6 PORTS', x + 8, y + 16);
  g.restore();
}

export function rose(g, cx, cy, r, windFrom) {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = 'rgba(243, 230, 200, 0.75)';
  g.lineWidth = 1.5;
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#f3e6c8';
  g.font = 'bold 12px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('N', 0, -r - 10);
  g.fillText('S', 0, r + 10);
  g.fillText('E', r + 10, 0);
  g.fillText('W', -r - 10, 0);
  const a = windFrom;
  g.strokeStyle = '#f2a33c';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(Math.cos(a) * -r * 0.8, Math.sin(a) * -r * 0.8);
  g.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
  g.stroke();
  g.fillStyle = '#f2a33c';
  g.beginPath();
  g.arc(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, 5, 0, Math.PI * 2);
  g.fill();
  g.textBaseline = 'alphabetic';
  g.restore();
}
