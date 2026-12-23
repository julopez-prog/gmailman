/* ============================================================
   G-MAILMAN - LAZY SEASONAL / HOLIDAY CANVAS ARTWORK
   Generates themed banner + footer JPEG data URIs on demand
   (cached per theme) for the seasonal email templates.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  if (!GM.art) return;
  const { paint, spaced, poly, FONT_SANS, FONT_BLACK } = GM.art;

  /* ---------- Small motif helpers ---------- */
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function vGrad(ctx, w, h, stops) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    stops.forEach(([p, c]) => g.addColorStop(p, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function star(ctx, x, y, r, color, points = 5, inner = 0.45, rot = -Math.PI / 2) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const rad = i % 2 === 0 ? r : r * inner;
      const a = rot + (i * Math.PI) / points;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function heart(ctx, x, y, s, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x, y, x - s * 0.55, y - s * 0.1, x - s * 0.55, y - s * 0.38);
    ctx.bezierCurveTo(x - s * 0.55, y - s * 0.68, x - s * 0.12, y - s * 0.72, x, y - s * 0.38);
    ctx.bezierCurveTo(x + s * 0.12, y - s * 0.72, x + s * 0.55, y - s * 0.68, x + s * 0.55, y - s * 0.38);
    ctx.bezierCurveTo(x + s * 0.55, y - s * 0.1, x, y, x, y + s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function leaf(ctx, x, y, s, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    const pts = [[0, -1], [0.32, -0.42], [0.85, -0.5], [0.5, -0.05], [0.9, 0.25], [0.3, 0.25], [0.12, 0.85], [0, 0.55], [-0.12, 0.85], [-0.3, 0.25], [-0.9, 0.25], [-0.5, -0.05], [-0.85, -0.5], [-0.32, -0.42]];
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0] * s, p[1] * s) : ctx.lineTo(p[0] * s, p[1] * s)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.55);
    ctx.lineTo(0, -s * 0.7);
    ctx.stroke();
    ctx.restore();
  }

  function ovalLeaf(ctx, x, y, rx, ry, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(6, 45, 39, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.78, 0);
    ctx.lineTo(rx * 0.78, 0);
    ctx.stroke();
    ctx.restore();
  }

  function bat(ctx, x, y, s, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.6, x - s, y - s * 0.15);
    ctx.quadraticCurveTo(x - s * 0.7, y - s * 0.1, x - s * 0.62, y + s * 0.12);
    ctx.quadraticCurveTo(x - s * 0.42, y - s * 0.08, x - s * 0.3, y + s * 0.25);
    ctx.quadraticCurveTo(x - s * 0.1, y + s * 0.12, x, y + s * 0.4);
    ctx.quadraticCurveTo(x + s * 0.1, y + s * 0.12, x + s * 0.3, y + s * 0.25);
    ctx.quadraticCurveTo(x + s * 0.42, y - s * 0.08, x + s * 0.62, y + s * 0.12);
    ctx.quadraticCurveTo(x + s * 0.7, y - s * 0.1, x + s, y - s * 0.15);
    ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.6, x, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function pumpkin(ctx, x, y, r, color, stem) {
    ctx.save();
    ctx.fillStyle = color;
    for (const dx of [-0.58, 0, 0.58]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * r, y, r * 0.62, r * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = stem || '#3f6b2f';
    ctx.fillRect(x - r * 0.1, y - r * 1.08, r * 0.2, r * 0.32);
    ctx.fillStyle = '#1b0f28';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r * 0.18); ctx.lineTo(x - r * 0.2, y - r * 0.02); ctx.lineTo(x - r * 0.5, y + r * 0.06); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + r * 0.5, y - r * 0.18); ctx.lineTo(x + r * 0.2, y - r * 0.02); ctx.lineTo(x + r * 0.5, y + r * 0.06); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.42, y + r * 0.28); ctx.lineTo(x - r * 0.16, y + r * 0.42); ctx.lineTo(x, y + r * 0.28);
    ctx.lineTo(x + r * 0.16, y + r * 0.42); ctx.lineTo(x + r * 0.42, y + r * 0.28); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function lantern(ctx, x, y, w, h, body, gold) {
    ctx.save();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - h / 2); ctx.stroke();
    ctx.fillStyle = gold;
    ctx.fillRect(x - w * 0.3, y - h / 2 - 4, w * 0.6, 5);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, y, w * 0.24, h / 2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = gold;
    ctx.fillRect(x - w * 0.26, y + h / 2 - 1, w * 0.52, 5);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.5;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + h / 2 + 4); ctx.lineTo(x + dx * 1.4, y + h / 2 + 26); ctx.stroke();
    }
    ctx.restore();
  }

  function egg(ctx, x, y, rx, ry, base, stripe, dot) {
    ctx.save();
    ctx.fillStyle = base;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = stripe; ctx.lineWidth = ry * 0.2;
    for (const dy of [-0.4, 0.35]) { ctx.beginPath(); ctx.moveTo(x - rx, y + dy * ry); ctx.lineTo(x + rx, y + dy * ry); ctx.stroke(); }
    ctx.fillStyle = dot;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(x + i * rx * 0.45, y - ry * 0.02 + (i === 0 ? -ry * 0.16 : 0), rx * 0.1, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.restore();
  }

  function palm(ctx, x, baseY, height, lean, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + lean * 0.35, baseY - height * 0.55, x + lean, baseY - height);
    ctx.stroke();
    const topX = x + lean;
    const topY = baseY - height;
    ctx.lineWidth = 8;
    const fronds = [[-1, -0.25], [-0.75, -0.7], [0, -0.95], [0.75, -0.7], [1, -0.25], [0.62, 0.18], [-0.62, 0.18]];
    for (const [fx, fy] of fronds) {
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + fx * 70, topY + fy * 78 - 26, topX + fx * 116, topY + fy * 96 + 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  function crescent(ctx, cx, cy, r, color, cutColor) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cutColor;
    ctx.beginPath(); ctx.arc(cx + r * 0.36, cy - r * 0.1, r * 0.86, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function firework(ctx, x, y, r, color, rays = 14) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      const r1 = r * 0.28, r2 = r * (i % 2 ? 0.82 : 1);
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r2, y + Math.sin(a) * r2, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function starOfDavid(ctx, cx, cy, r, color, lineWidth = 2) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    for (const start of [-Math.PI / 2, Math.PI / 2]) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = start + (i * Math.PI * 2) / 3;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  function title(ctx, x, y, main, sub, color, subColor, size = 64) {
    ctx.fillStyle = color;
    ctx.font = `900 ${size}px ${FONT_BLACK}`;
    spaced(ctx, main, x, y, 3);
    ctx.fillStyle = subColor;
    ctx.font = `700 15px ${FONT_SANS}`;
    spaced(ctx, sub, x + 2, y + 40, 4);
  }

  function footerBase(ctx, w, h, bg, label, main, sub) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    const parts = String(label || '').split(' / ');
    const heading = parts[0] || '';
    const caption = parts.slice(1).join(' / ');
    ctx.fillStyle = main;
    ctx.font = `900 36px ${FONT_BLACK}`;
    spaced(ctx, heading, w / 2, 104, 6, 'center');
    if (caption) {
      ctx.fillStyle = sub;
      ctx.font = `700 15px ${FONT_SANS}`;
      spaced(ctx, caption, w / 2, 140, 4, 'center');
    }
    ctx.fillStyle = sub;
    ctx.font = `600 11px ${FONT_SANS}`;
    spaced(ctx, 'You are receiving this email because you subscribed.', w / 2, 198, 2.4, 'center');
  }

  /* ---------- Theme drawers ---------- */
  const THEMES = {
    christmas(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#0a2119'], [1, '#12382a']]);
      const r = rng(7);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 110; i++) { ctx.beginPath(); ctx.arc(r() * w, r() * h, 1 + r() * 2.4, 0, Math.PI * 2); ctx.fill(); }
      /* pine boughs */
      for (const [bx, dir] of [[0, 1], [w, -1]]) {
        ctx.fillStyle = 'rgba(26, 92, 68, 0.85)';
        for (let layer = 0; layer < 3; layer++) {
          poly(ctx, [[bx, 40 + layer * 56], [bx + dir * (210 - layer * 42), 118 + layer * 46], [bx, 190 + layer * 40]], layer === 1 ? '#1e6a4f' : '#17513d');
        }
      }
      /* ornaments */
      const orn = [[870, 58, 46, '#f2c14e'], [958, 40, 32, '#c0392b'], [1034, 62, 24, '#fff5e0'], [1102, 44, 34, '#f2c14e']];
      for (const [ox, oy, or, c] of orn) {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, oy); ctx.stroke();
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ox, oy + or, or, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(ox - or * 0.32, oy + or * 0.68, or * 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d9a52b'; ctx.fillRect(ox - or * 0.18, oy - 2, or * 0.36, 6);
      }
      /* snow drift */
      ctx.fillStyle = 'rgba(244, 250, 255, 0.92)';
      ctx.beginPath(); ctx.ellipse(w * 0.5, h + 40, w * 0.62, 62, 0, 0, Math.PI * 2); ctx.fill();
      title(ctx, 72, 178, 'MERRY & BRIGHT', 'CHRISTMAS & WINTER HOLIDAY', '#fff5dd', '#f2c14e', 64);
    },

    halloween(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#120722'], [0.65, '#2a1246'], [1, '#3a1a5e']]);
      const mx = 960, my = 128;
      const glow = ctx.createRadialGradient(mx, my, 20, mx, my, 190);
      glow.addColorStop(0, 'rgba(255, 154, 60, 0.5)'); glow.addColorStop(1, 'rgba(255, 154, 60, 0)');
      ctx.fillStyle = glow; ctx.fillRect(mx - 200, my - 200, 400, 400);
      ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(mx, my, 96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(210, 110, 20, 0.4)';
      [[-32, -22, 22], [26, 22, 16], [38, -30, 12], [-20, 34, 10]].forEach(([dx, dy, rr]) => { ctx.beginPath(); ctx.arc(mx + dx, my + dy, rr, 0, Math.PI * 2); ctx.fill(); });
      /* cobweb */
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) { const a = (i / 5) * (Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 190, Math.sin(a) * 190); ctx.stroke(); }
      for (const rr of [60, 110, 160]) { ctx.beginPath(); ctx.arc(0, 0, rr, 0.06, Math.PI / 2 - 0.06); ctx.stroke(); }
      bat(ctx, 720, 84, 44, '#0a0514'); bat(ctx, 800, 150, 28, '#0a0514'); bat(ctx, 1100, 64, 30, '#0a0514');
      pumpkin(ctx, 1020, 322, 44, '#ff7a1a'); pumpkin(ctx, 1110, 334, 28, '#e05f0c');
      title(ctx, 72, 168, 'SPOOKY NIGHTS', 'HALLOWEEN SPECIAL', '#ffb057', '#d9c2ff', 66);
    },

    newyear(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#070b26'], [0.6, '#101a4a'], [1, '#1c2a6b']]);
      const r = rng(21);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc(r() * w, r() * h * 0.8, 1 + r() * 1.6, 0, Math.PI * 2); ctx.fill(); }
      firework(ctx, 900, 110, 94, '#f5d06f'); firework(ctx, 1060, 170, 70, '#ff6ba9', 12); firework(ctx, 780, 58, 52, '#5ee6ff', 10);
      /* skyline */
      const sky = [[0, 300, 70], [75, 268, 52], [132, 314, 84], [220, 286, 48], [272, 250, 60], [338, 308, 96], [438, 276, 54], [498, 300, 76], [580, 262, 46], [630, 308, 88], [724, 284, 52], [782, 312, 70], [858, 262, 50], [912, 296, 84], [1002, 274, 54], [1060, 302, 76], [1138, 268, 62]];
      ctx.fillStyle = '#060a1f';
      sky.forEach(([x, y, ww]) => ctx.fillRect(x, y, ww, 80));
      ctx.fillStyle = '#f5d06f';
      for (let i = 0; i < 42; i++) ctx.fillRect(8 + r() * (w - 24), 286 + r() * 62, 3, 4);
      /* confetti */
      const cols = ['#f5d06f', '#ff6ba9', '#5ee6ff', '#ffffff'];
      for (let i = 0; i < 46; i++) {
        ctx.save(); ctx.translate(r() * w, 30 + r() * 250); ctx.rotate(r() * 3); ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.85; ctx.fillRect(-4, -2, 9, 5); ctx.restore();
      }
      title(ctx, 72, 176, 'COUNTDOWN NIGHT', "NEW YEAR'S EVE CELEBRATION", '#f5d06f', '#cfe0ff', 62);
    },

    valentine(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#5e1028'], [0.55, '#b13054'], [1, '#e26988']]);
      const r = rng(31);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.arc(r() * w, r() * h, 80 + r() * 120, 0, Math.PI * 2); ctx.fill(); }
      const hs = [[850, 150, 110, '#ffd0da', 0.9], [960, 250, 64, '#ff8fa8', 0.95], [1040, 110, 58, '#ffffff', 0.85], [1110, 230, 84, '#ff9db4', 0.9], [760, 80, 40, '#ffb3c4', 0.85], [720, 290, 34, '#ffd0da', 0.8]];
      for (const [x, y, s, c, a] of hs) heart(ctx, x, y, s, c, a);
      title(ctx, 72, 176, 'BE MY VALENTINE', "VALENTINE'S DAY", '#fff0f3', '#ffd0da', 64);
    },

    lunar(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#6a0d0d'], [0.6, '#9d1616'], [1, '#c22020']]);
      ctx.strokeStyle = 'rgba(247, 201, 72, 0.16)'; ctx.lineWidth = 1.5;
      for (let x = -40; x < w + 40; x += 96) for (let y = 20; y < h; y += 84) {
        ctx.beginPath(); ctx.arc(x + ((y / 84) % 2 ? 48 : 0), y, 34, 0, Math.PI * 2); ctx.stroke();
      }
      lantern(ctx, 700, 88, 56, 74, '#f7c948', '#7a1010');
      lantern(ctx, 800, 128, 46, 60, '#ff9db5', '#7a1010');
      lantern(ctx, 1080, 92, 62, 84, '#f7c948', '#7a1010');
      lantern(ctx, 990, 56, 34, 44, '#e53e3e', '#7a1010');
      /* blossom branch */
      ctx.strokeStyle = '#2a1208'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(w, 300); ctx.quadraticCurveTo(1010, 250, 880, 262); ctx.stroke();
      ctx.lineWidth = 3;
      for (const [bx, by, rr] of [[1120, 280, 11], [1080, 262, 9], [1040, 244, 10], [990, 258, 8], [950, 262, 9], [900, 262, 8]]) {
        ctx.fillStyle = '#ff9db5'; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(bx + Math.cos(a) * rr * 0.7, by + Math.sin(a) * rr * 0.7, rr * 0.62, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#f7c948'; ctx.beginPath(); ctx.arc(bx, by, rr * 0.34, 0, Math.PI * 2); ctx.fill();
      }
      title(ctx, 72, 176, 'LUNAR NEW YEAR', 'SPRING FESTIVAL', '#f7c948', '#ffd9df', 64);
    },

    easter(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#cdefff'], [0.5, '#ffe6f1'], [1, '#fff3d9']]);
      const r = rng(41);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = ['rgba(139,224,196,0.35)', 'rgba(255,180,138,0.35)', 'rgba(204,180,255,0.35)'][i % 3]; ctx.beginPath(); ctx.arc(r() * w, r() * h, 50 + r() * 85, 0, Math.PI * 2); ctx.fill(); }
      egg(ctx, 850, 280, 40, 52, '#ffb5c8', '#ffffff', '#ff7aa2');
      egg(ctx, 930, 296, 32, 42, '#a8e6cf', '#fff6d6', '#2fa58a');
      egg(ctx, 1004, 276, 36, 48, '#cdb4ff', '#ffffff', '#7c4dff');
      egg(ctx, 1080, 292, 30, 40, '#ffd88a', '#ffffff', '#e08a1e');
      /* tulips */
      for (const tx of [700, 736, 772]) {
        ctx.strokeStyle = '#3f9e6e'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(tx, h); ctx.lineTo(tx, 230); ctx.stroke();
        ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.ellipse(tx, 222, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e85d80'; ctx.beginPath(); ctx.ellipse(tx - 10, 218, 9, 17, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(tx + 10, 218, 9, 17, 0.3, 0, Math.PI * 2); ctx.fill();
      }
      title(ctx, 72, 172, 'SPRING BLOOM', 'EASTER & SPRING CELEBRATION', '#4a2454', '#7a4a86', 66);
    },

    summer(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#0a6f80'], [0.45, '#37b3ab'], [0.78, '#ffb36b'], [1, '#ff7a59']]);
      ctx.fillStyle = 'rgba(255, 246, 214, 0.95)';
      ctx.beginPath(); ctx.arc(880, 170, 82, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 214, 0.22)';
      ctx.beginPath(); ctx.arc(880, 170, 128, 0, Math.PI * 2); ctx.fill();
      /* sea */
      ctx.fillStyle = '#0b5f6b';
      ctx.beginPath(); ctx.moveTo(0, 320); ctx.quadraticCurveTo(260, 296, 560, 322); ctx.quadraticCurveTo(880, 344, w, 310); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      for (const [yy, xx] of [[340, 240], [356, 620], [346, 980]]) { ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + 40, yy - 8, xx + 82, yy); ctx.stroke(); }
      palm(ctx, 150, 350, 235, 56, '#06383d');
      palm(ctx, 1120, 356, 250, -64, '#06383d');
      title(ctx, 72, 168, 'SUMMER LAUNCH', 'TROPICAL EDITION', '#fff7e6', '#ffe7c2', 66);
    },

    autumn(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#3f1c0c'], [0.55, '#8a3d16'], [1, '#c2641f']]);
      ctx.fillStyle = 'rgba(255, 233, 194, 0.92)';
      ctx.beginPath(); ctx.arc(930, 168, 84, 0, Math.PI * 2); ctx.fill();
      const r = rng(53);
      const cols = ['#f59e0b', '#ef4444', '#fbbf24', '#b45309', '#dc2626'];
      for (let i = 0; i < 16; i++) leaf(ctx, 690 + r() * 490, 30 + r() * 300, 16 + r() * 20, r() * 6, cols[i % 5]);
      title(ctx, 72, 176, 'AUTUMN HARVEST', 'THANKSGIVING EDITION', '#fff3dc', '#ffcf8f', 64);
    },

    school(ctx, w, h) {
      ctx.fillStyle = '#1e3a33';
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
      for (let y = 60; y < h; y += 46) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      /* chalk doodles */
      ctx.strokeStyle = 'rgba(244,241,230,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(920, 170, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(886, 170); ctx.lineTo(954, 170); ctx.moveTo(920, 136); ctx.lineTo(920, 204); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(1040, 280, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f8a5a'; ctx.beginPath(); ctx.ellipse(1062, 236, 16, 8, -0.5, 0, Math.PI * 2); ctx.fill();
      /* pencil */
      ctx.save(); ctx.translate(800, 300); ctx.rotate(-0.5);
      ctx.fillStyle = '#f5b942'; ctx.fillRect(-70, -11, 118, 22);
      ctx.fillStyle = '#f4d9a0'; poly(ctx, [[48, -11], [80, 0], [48, 11]], '#f4d9a0');
      ctx.fillStyle = '#2b2b2b'; poly(ctx, [[70, -4], [80, 0], [70, 4]], '#2b2b2b');
      ctx.fillStyle = '#ef8a8a'; ctx.fillRect(-82, -11, 12, 22);
      ctx.restore();
      title(ctx, 72, 176, 'BACK TO SCHOOL', 'RECRUITMENT & ORIENTATION', '#f6f3e8', '#f5b942', 62);
    },

    eid(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#042c24'], [0.6, '#0b4d3d'], [1, '#0f6b52']]);
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.18)'; ctx.lineWidth = 1.5;
      for (let x = 0; x < w + 60; x += 64) for (let y = 0; y < h + 60; y += 64) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.strokeRect(-22, -22, 44, 44); ctx.restore();
      }
      crescent(ctx, 960, 150, 92, '#f2c94c', '#0b4a3a');
      star(ctx, 1030, 104, 20, '#f2c94c');
      lantern(ctx, 760, 110, 44, 58, '#f2c94c', '#f7e6b0');
      lantern(ctx, 1110, 120, 38, 50, '#f2c94c', '#f7e6b0');
      title(ctx, 72, 176, 'EID MUBARAK', 'RAMADAN & EID CELEBRATION', '#f2c94c', '#d9f2e6', 66);
    },

    diwali(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#1a0c2b'], [0.55, '#3a1754'], [1, '#7a2818']]);
      /* rangoli arcs */
      ctx.strokeStyle = 'rgba(246, 166, 35, 0.32)'; ctx.lineWidth = 2;
      for (const rr of [70, 126, 182]) { ctx.beginPath(); ctx.arc(1006, 386, rr, Math.PI, Math.PI * 2); ctx.stroke(); }
      /* string lights */
      ctx.strokeStyle = 'rgba(255, 228, 168, 0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 34); ctx.quadraticCurveTo(300, 92, 600, 42); ctx.quadraticCurveTo(900, 4, 1200, 74); ctx.stroke();
      for (let i = 0; i < 17; i++) {
        const x = 36 + i * 70;
        const y = 46 + Math.sin(i * 0.8) * 22;
        const glow = ctx.createRadialGradient(x, y, 2, x, y, 24);
        glow.addColorStop(0, 'rgba(255, 211, 110, 0.9)'); glow.addColorStop(1, 'rgba(255, 211, 110, 0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe3a8'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      }
      /* diya lamps */
      for (const [dx, dy, s] of [[850, 320, 1], [978, 336, 0.82], [1094, 312, 0.92]]) {
        ctx.fillStyle = '#f6a623'; ctx.beginPath(); ctx.ellipse(dx, dy, 42 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b45a12'; ctx.beginPath(); ctx.ellipse(dx, dy + 6 * s, 32 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd56a'; ctx.beginPath();
        ctx.moveTo(dx, dy - 12 * s);
        ctx.quadraticCurveTo(dx + 17 * s, dy - 40 * s, dx, dy - 60 * s);
        ctx.quadraticCurveTo(dx - 17 * s, dy - 40 * s, dx, dy - 12 * s);
        ctx.fill();
      }
      title(ctx, 72, 176, 'FESTIVAL OF LIGHTS', 'DIWALI CELEBRATION', '#ffe3a8', '#f6a623', 60);
    },

    hanukkah(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#071a3c'], [0.58, '#15336a'], [1, '#0d2350']]);
      const r = rng(67);
      ctx.fillStyle = 'rgba(242, 193, 78, 0.6)';
      for (let i = 0; i < 34; i++) { ctx.beginPath(); ctx.arc(r() * w, r() * 250, 1 + r() * 1.8, 0, Math.PI * 2); ctx.fill(); }
      starOfDavid(ctx, 760, 96, 34, 'rgba(242, 193, 78, 0.5)', 2.5);
      starOfDavid(ctx, 1110, 70, 26, 'rgba(242, 193, 78, 0.42)', 2);
      /* menorah */
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(984, 330); ctx.lineTo(984, 214); ctx.stroke();
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(930, 328, 108, 7);
      for (let i = -4; i <= 4; i++) {
        const x = 984 + i * 28;
        const y = i === 0 ? 170 : 194;
        ctx.beginPath(); ctx.moveTo(984, 280); ctx.quadraticCurveTo(x, 272, x, y + 14); ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 4, y, 8, 16);
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(x, y - 10, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 209, 102, 0.25)'; ctx.beginPath(); ctx.arc(x, y - 10, 15, 0, Math.PI * 2); ctx.fill();
      }
      title(ctx, 72, 176, 'EIGHT NIGHTS', 'HANUKKAH CELEBRATION', '#ffffff', '#f2c14e', 62);
    },

    graduation(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#0b1535'], [0.55, '#1d3273'], [1, '#5a223c']]);
      const r = rng(73);
      const cols = ['#f5b942', '#ffffff', '#ca3535', '#93c5fd'];
      for (let i = 0; i < 42; i++) {
        ctx.save(); ctx.translate(620 + r() * 540, 24 + r() * 310); ctx.rotate(r() * 3); ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.78; ctx.fillRect(-5, -3, 11, 6); ctx.restore();
      }
      /* mortarboard */
      ctx.save(); ctx.translate(932, 164); ctx.rotate(-0.08);
      ctx.fillStyle = '#0a1230'; ctx.beginPath(); ctx.ellipse(0, 44, 86, 26, 0, 0, Math.PI * 2); ctx.fill();
      poly(ctx, [[-128, -4], [0, -64], [128, -4], [0, 56]], '#111c3f');
      poly(ctx, [[-102, -3], [0, -50], [102, -3], [0, 43]], '#1f336b');
      ctx.strokeStyle = '#f5b942'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(92, -4); ctx.quadraticCurveTo(118, 32, 108, 78); ctx.stroke();
      ctx.fillStyle = '#f5b942'; ctx.beginPath(); ctx.arc(108, 84, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      /* diploma scroll */
      ctx.save(); ctx.translate(760, 292); ctx.rotate(-0.32);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-88, -18, 176, 36);
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.ellipse(-88, 0, 9, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ca3535'; ctx.fillRect(22, -18, 18, 36);
      ctx.restore();
      title(ctx, 72, 176, 'CONGRATULATIONS', 'GRADUATION & YEAR-END', '#fff7e6', '#f5b942', 60);
    },

    earthDay(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#062d27'], [0.6, '#0d5848'], [1, '#1f7a4c']]);
      /* globe */
      const gx = 966, gy = 176, gr = 92;
      const halo = ctx.createRadialGradient(gx, gy, gr * 0.7, gx, gy, gr * 1.7);
      halo.addColorStop(0, 'rgba(134, 239, 172, 0.35)'); halo.addColorStop(1, 'rgba(134, 239, 172, 0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(gx, gy, gr * 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0e7490'; ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#86efac';
      ctx.beginPath(); ctx.ellipse(gx - 38, gy - 34, 34, 22, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(gx + 22, gy + 22, 40, 24, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(gx - 48, gy + 44, 18, 12, 0.2, 0, Math.PI * 2); ctx.fill();
      /* leaves */
      ovalLeaf(ctx, 700, 250, 22, 11, -0.55, '#86efac');
      ovalLeaf(ctx, 760, 290, 16, 8, 0.35, '#4ade80');
      ovalLeaf(ctx, 1108, 286, 22, 11, 0.5, '#bbf7d0');
      ovalLeaf(ctx, 1058, 306, 15, 8, -0.3, '#86efac');
      title(ctx, 72, 176, 'FOR THE PLANET', 'EARTH DAY & GREEN WEEK', '#f0fdf4', '#86efac', 62);
    },
  };

  /* Footer art generated from a shared template + small per-theme motif */
  const FOOTERS = {
    christmas: ['#0f3125', 'MERRY & BRIGHT / SEASON\'S GREETINGS', '#fff5dd', '#f2c14e', (ctx) => { const r = rng(3); ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 46; i++) { ctx.beginPath(); ctx.arc(r() * 1200, r() * 230, 1 + r() * 2, 0, Math.PI * 2); ctx.fill(); } }],
    halloween: ['#1c0c30', 'SPOOKY NIGHTS / TRICK OR TREAT', '#ffb057', '#d9c2ff', (ctx) => { bat(ctx, 140, 130, 28, '#0a0514'); bat(ctx, 1070, 100, 24, '#0a0514'); pumpkin(ctx, 1080, 170, 22, '#ff7a1a'); }],
    newyear: ['#0c1438', 'COUNTDOWN NIGHT / DECEMBER 31', '#f5d06f', '#cfe0ff', (ctx) => { firework(ctx, 130, 120, 44, '#f5d06f', 10); firework(ctx, 1070, 110, 40, '#ff6ba9', 10); }],
    valentine: ['#8c1f3c', 'BE MY VALENTINE / FEBRUARY 14', '#fff0f3', '#ffd0da', (ctx) => { heart(ctx, 130, 128, 40, '#ffd0da', 0.85); heart(ctx, 1070, 112, 34, '#ffd0da', 0.8); heart(ctx, 210, 170, 20, '#ffffff', 0.6); }],
    lunar: ['#7a1010', 'LUNAR NEW YEAR / SPRING FESTIVAL', '#f7c948', '#ffd9df', (ctx) => { lantern(ctx, 130, 110, 44, 58, '#f7c948', '#7a1010'); lantern(ctx, 1070, 104, 44, 58, '#ff9db5', '#7a1010'); }],
    easter: ['#ffe9f2', 'SPRING BLOOM / EASTER EVENT', '#4a2454', '#7a4a86', (ctx) => { egg(ctx, 130, 130, 26, 34, '#ffb5c8', '#ffffff', '#ff7aa2'); egg(ctx, 190, 146, 20, 26, '#a8e6cf', '#fff6d6', '#2fa58a'); egg(ctx, 1054, 132, 24, 32, '#cdb4ff', '#ffffff', '#7c4dff'); }],
    summer: ['#0b5f6b', 'SUMMER LAUNCH / EVENT DETAILS', '#fff7e6', '#ffe7c2', (ctx) => { palm(ctx, 110, 250, 150, 34, '#06383d'); palm(ctx, 1090, 250, 150, -34, '#06383d'); }],
    autumn: ['#4a220e', 'AUTUMN HARVEST / DINNER DETAILS', '#fff3dc', '#ffcf8f', (ctx) => { leaf(ctx, 130, 130, 40, 0.5, '#f59e0b'); leaf(ctx, 1070, 120, 36, -0.6, '#ef4444'); leaf(ctx, 200, 180, 22, 1.2, '#fbbf24'); }],
    school: ['#1e3a33', 'BACK TO SCHOOL / ORIENTATION', '#f6f3e8', '#f5b942', (ctx) => { ctx.strokeStyle = 'rgba(244,241,230,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(130, 130, 26, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(112, 130); ctx.lineTo(148, 130); ctx.moveTo(130, 112); ctx.lineTo(130, 148); ctx.stroke(); ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(1070, 140, 24, 0, Math.PI * 2); ctx.fill(); }],
    eid: ['#05342a', 'EID MUBARAK / RAMADAN & EID', '#f2c94c', '#d9f2e6', (ctx) => { crescent(ctx, 140, 120, 40, '#f2c94c', '#05342a'); star(ctx, 186, 90, 11, '#f2c94c'); crescent(ctx, 1060, 120, 40, '#f2c94c', '#05342a'); star(ctx, 1106, 90, 11, '#f2c94c'); }],
    diwali: ['#200e30', 'DIWALI / FESTIVAL OF LIGHTS', '#ffe3a8', '#f6a623', (ctx) => {
      for (const dx of [128, 1076]) {
        ctx.fillStyle = '#f6a623'; ctx.beginPath(); ctx.ellipse(dx, 146, 34, 13, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.moveTo(dx, 134); ctx.quadraticCurveTo(dx + 15, 110, dx, 92); ctx.quadraticCurveTo(dx - 15, 110, dx, 134); ctx.fill();
      }
    }],
    hanukkah: ['#0c2350', 'HANUKKAH / FESTIVAL OF LIGHTS', '#ffffff', '#f2c14e', (ctx) => { starOfDavid(ctx, 136, 124, 32, 'rgba(242, 193, 78, 0.8)', 3); starOfDavid(ctx, 1066, 114, 28, 'rgba(242, 193, 78, 0.8)', 3); }],
    graduation: ['#14204a', 'CONGRATULATIONS / CLASS OF 2026', '#fff7e6', '#f5b942', (ctx) => {
      for (const [cx, cy] of [[132, 118], [1074, 138]]) {
        poly(ctx, [[cx - 44, cy], [cx, cy - 24], [cx + 44, cy], [cx, cy + 24]], '#f5b942');
        ctx.strokeStyle = '#fff7e6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 30, cy + 2); ctx.lineTo(cx + 36, cy + 34); ctx.stroke();
      }
      const r = rng(83);
      for (let i = 0; i < 24; i++) { ctx.fillStyle = i % 2 ? '#f5b942' : '#ffffff'; ctx.fillRect(60 + r() * 1080, 30 + r() * 170, 6, 4); }
    }],
    earthDay: ['#0b3b32', 'EARTH DAY / GREEN WEEK', '#f0fdf4', '#86efac', (ctx) => {
      ctx.fillStyle = '#0e7490'; ctx.beginPath(); ctx.arc(136, 116, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#86efac'; ctx.beginPath(); ctx.ellipse(126, 108, 14, 9, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(144, 128, 15, 9, -0.3, 0, Math.PI * 2); ctx.fill();
      ovalLeaf(ctx, 1072, 118, 22, 11, -0.6, '#86efac');
      ovalLeaf(ctx, 1020, 152, 15, 8, 0.4, '#bbf7d0');
    }],
  };

  const cache = {};

  function build(themeKey) {
    const draw = THEMES[themeKey];
    const f = FOOTERS[themeKey];
    if (!draw || !f) return { banner: '', footer: '' };
    const banner = paint(1200, 380, (ctx, w, h) => draw(ctx, w, h), 'image/jpeg', 0.88);
    const [bg, label, main, sub, motif] = f;
    const footer = paint(1200, 230, (ctx, w, h) => {
      footerBase(ctx, w, h, bg, label, main, sub);
      try { motif(ctx, w, h); } catch { /* motif failure should never break artwork */ }
    }, 'image/jpeg', 0.88);
    return { banner, footer };
  }

  GM.seasonalAssets = {
    get(themeKey) {
      if (!cache[themeKey]) cache[themeKey] = build(themeKey);
      return cache[themeKey];
    },
    has(themeKey) {
      return Boolean(THEMES[themeKey]);
    },
  };
})();
