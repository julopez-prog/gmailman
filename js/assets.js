/* ============================================================
   G-MAILMAN - GENERIC INLINE ARTWORK (Canvas → PNG/JPEG data URIs)
   Generates self-contained raster data URIs so artwork renders in
   the editor, the live preview, exported HTML and sent Gmail
   messages (Gmail converts base64 data URIs to inline CID images).
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const FONT_SANS = 'Arial, Helvetica, sans-serif';
  const FONT_BLACK = '"Arial Black", Arial, Helvetica, sans-serif';

  function paint(width, height, draw, mime = 'image/jpeg', quality = 0.9) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      draw(ctx, width, height);
      return canvas.toDataURL(mime, quality);
    } catch {
      return '';
    }
  }

  /* Draw text with custom letter spacing (SVG-like tracking) */
  function spaced(ctx, text, x, y, spacing = 0, align = 'left') {
    const chars = Array.from(String(text));
    let total = 0;
    for (const ch of chars) total += ctx.measureText(ch).width + spacing;
    total -= spacing;
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    ctx.save();
    ctx.textAlign = 'left';
    for (const ch of chars) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + spacing;
    }
    ctx.restore();
  }

  function verticalLines(ctx, xs, y1, y2, color) {
    ctx.save();
    ctx.strokeStyle = color || 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 1;
    for (const x of xs) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, y1);
      ctx.lineTo(x + 0.5, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function rings(ctx, cx, cy, radii, color, lineWidth = 1.2) {
    ctx.save();
    ctx.strokeStyle = color || 'rgba(234, 243, 255, 0.45)';
    ctx.lineWidth = lineWidth;
    for (const pair of radii) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, pair[0], pair[1], 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function poly(ctx, points, fill) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* Wide hero banner: dark grid + ice horizon glow + wordmark */
  const bannerWide = paint(1200, 380, (ctx, w, h) => {
    ctx.fillStyle = '#08080b';
    ctx.fillRect(0, 0, w, h);
    verticalLines(ctx, [200, 400, 600, 800, 1000], 0, h);

    const band = ctx.createRadialGradient(600, 448, 10, 600, 448, 660);
    band.addColorStop(0, '#f6faff');
    band.addColorStop(0.26, '#cfe1ff');
    band.addColorStop(0.5, '#7ea6e8');
    band.addColorStop(0.76, '#2b4275');
    band.addColorStop(1, 'rgba(8, 8, 11, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 212, w, h - 212);

    rings(ctx, 600, 470, [[620, 190], [470, 140], [330, 96]], 'rgba(234, 243, 255, 0.48)', 1.2);

    ctx.fillStyle = '#CA3535';
    ctx.fillRect(74, 54, 8, 26);
    ctx.fillStyle = '#9cc3ff';
    ctx.font = `600 15px ${FONT_SANS}`;
    spaced(ctx, 'PUBLICATION MATERIAL', 96, 75, 5);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 86px ${FONT_BLACK}`;
    spaced(ctx, 'G-MAILMAN', 70, 158, 4);

    ctx.fillStyle = '#CA3535';
    ctx.fillRect(74, 180, 112, 4);

    ctx.fillStyle = '#d5d9e2';
    ctx.font = `600 16px ${FONT_SANS}`;
    spaced(ctx, 'CHECK. COMPOSE. PERSONALIZE. SEND.', 76, 214, 4.5);

    ctx.fillStyle = '#6c7486';
    ctx.font = `600 12px ${FONT_SANS}`;
    spaced(ctx, 'DIRECT GMAIL PUB SENDER', 74, 352, 3.6);
    spaced(ctx, 'LIVE PREVIEW / SMART COMPOSE', 1126, 352, 3.6, 'right');
  });

  /* Intro banner: dark panel with red angular accents */
  const bannerIntro = paint(1200, 360, (ctx, w, h) => {
    ctx.fillStyle = '#0d0d11';
    ctx.fillRect(0, 0, w, h);
    poly(ctx, [[860, 0], [1200, 0], [1200, 360], [1040, 360]], '#17171d');
    poly(ctx, [[930, 0], [1010, 0], [1140, 360], [1060, 360]], 'rgba(202, 53, 53, 0.88)');
    poly(ctx, [[1030, 0], [1070, 0], [1200, 360], [1160, 360]], 'rgba(143, 38, 38, 0.82)');
    verticalLines(ctx, [80, 300, 520, 740], 0, h, 'rgba(255, 255, 255, 0.08)');

    ctx.fillStyle = '#CA3535';
    ctx.fillRect(72, 68, 72, 3);
    ctx.fillStyle = '#d87878';
    ctx.font = `700 14px ${FONT_SANS}`;
    spaced(ctx, 'HIGHLIGHTS / ANNOUNCEMENTS / REMINDERS', 72, 110, 4);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 64px ${FONT_BLACK}`;
    spaced(ctx, 'NEWS & UPDATES', 68, 196, 2);

    ctx.fillStyle = '#b9b9c2';
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText('Announcements, dates, and reminders in one email.', 72, 242);

    ctx.fillStyle = '#73737d';
    ctx.font = `600 12px ${FONT_SANS}`;
    spaced(ctx, 'G-MAILMAN', 72, 326, 4);
    spaced(ctx, 'PUBLICATIONS', 812, 326, 4, 'right');
  });

  /* Story card A */
  const cardA = paint(640, 400, (ctx, w, h) => {
    ctx.fillStyle = '#101014';
    ctx.fillRect(0, 0, w, h);
    poly(ctx, [[0, 300], [640, 180], [640, 400], [0, 400]], 'rgba(202, 53, 53, 0.92)');
    poly(ctx, [[0, 340], [640, 240], [640, 400], [0, 400]], 'rgba(85, 22, 22, 0.88)');
    verticalLines(ctx, [160, 320, 480], 0, h, 'rgba(255, 255, 255, 0.08)');

    ctx.fillStyle = '#f3b9b9';
    ctx.font = `700 14px ${FONT_SANS}`;
    spaced(ctx, 'UPDATE 01', 44, 66, 4.5);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 150px ${FONT_BLACK}`;
    ctx.fillText('01', 34, 212);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 20px ${FONT_SANS}`;
    spaced(ctx, 'PRODUCT NEWS', 44, 366, 2);
  });

  /* Story card B */
  const cardB = paint(640, 400, (ctx, w, h) => {
    ctx.fillStyle = '#08080b';
    ctx.fillRect(0, 0, w, h);

    const band = ctx.createRadialGradient(320, 470, 10, 320, 470, 480);
    band.addColorStop(0, '#f4f8ff');
    band.addColorStop(0.35, '#a9c8fa');
    band.addColorStop(0.68, '#2c4a85');
    band.addColorStop(1, 'rgba(8, 8, 11, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 150, w, 250);

    rings(ctx, 320, 470, [[360, 150], [250, 100]], 'rgba(255, 255, 255, 0.42)', 1.2);

    ctx.fillStyle = '#9cc3ff';
    ctx.font = `700 14px ${FONT_SANS}`;
    spaced(ctx, 'UPDATE 02', 44, 60, 4.5);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 22px ${FONT_SANS}`;
    spaced(ctx, 'COMMUNITY SPOTLIGHT', 44, 92, 2);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 148px ${FONT_BLACK}`;
    ctx.fillText('02', 34, 262);
  });

  /* Footer strip */
  const footerStrip = paint(1200, 230, (ctx, w, h) => {
    ctx.fillStyle = '#08080b';
    ctx.fillRect(0, 0, w, h);

    const band = ctx.createRadialGradient(600, 320, 10, 600, 320, 660);
    band.addColorStop(0, 'rgba(223, 234, 255, 0.95)');
    band.addColorStop(0.3, 'rgba(126, 166, 232, 0.85)');
    band.addColorStop(0.62, 'rgba(34, 52, 92, 0.72)');
    band.addColorStop(1, 'rgba(8, 8, 11, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 76, w, 154);

    rings(ctx, 600, 310, [[520, 130], [360, 90]], 'rgba(255, 255, 255, 0.38)', 1.2);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 38px ${FONT_BLACK}`;
    spaced(ctx, 'G-MAILMAN', 600, 104, 6, 'center');

    ctx.fillStyle = '#c3d2ec';
    ctx.font = `600 13px ${FONT_SANS}`;
    spaced(ctx, 'GMAIL PUB SENDER / YOU RECEIVED THIS EMAIL BECAUSE YOU ARE ON OUR LIST', 600, 138, 3.6, 'center');

    ctx.fillStyle = '#8691a8';
    ctx.font = `600 11px ${FONT_SANS}`;
    spaced(ctx, 'CHECK. COMPOSE. PERSONALIZE. SEND.', 600, 206, 4, 'center');
  });

  /* Default background for the Text-Over-Image banner */
  const overlayDefault = paint(1200, 560, (ctx, w, h) => {
    ctx.fillStyle = '#06070b';
    ctx.fillRect(0, 0, w, h);
    verticalLines(ctx, [200, 400, 600, 800, 1000], 0, h, 'rgba(255, 255, 255, 0.07)');

    const band = ctx.createRadialGradient(600, 700, 16, 600, 700, 720);
    band.addColorStop(0, '#ffffff');
    band.addColorStop(0.2, '#cfe1ff');
    band.addColorStop(0.46, '#6f9be6');
    band.addColorStop(0.74, '#1d315c');
    band.addColorStop(1, 'rgba(6, 7, 11, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 96, w, h - 96);

    rings(ctx, 600, 700, [[640, 240], [470, 170], [310, 108]], 'rgba(255, 255, 255, 0.45)', 1.4);

    ctx.fillStyle = '#8ea6cf';
    ctx.font = `600 13px ${FONT_SANS}`;
    spaced(ctx, 'G-MAILMAN', 48, 52, 4.5);
    spaced(ctx, 'PUBLICATION BANNER', 1152, 52, 4.5, 'right');
  });

  /* Branded fallback for unreachable remote images */
  const fallback = paint(600, 220, (ctx) => {
    ctx.fillStyle = '#0f0f13';
    ctx.fillRect(0, 0, 600, 220);

    ctx.fillStyle = '#CA3535';
    ctx.fillRect(26, 30, 74, 74);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 53, 38, 27);
    ctx.beginPath();
    ctx.moveTo(44, 54);
    ctx.lineTo(63, 69);
    ctx.lineTo(82, 54);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 21px ${FONT_BLACK}`;
    spaced(ctx, 'G-MAILMAN', 122, 64, 2);

    ctx.fillStyle = '#9cc3ff';
    ctx.font = `600 14px ${FONT_SANS}`;
    ctx.fillText('Image unavailable', 122, 90);

    ctx.fillStyle = '#8a8a92';
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.fillText('Replace it with + Image in the composer', 122, 114);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(26, 150, 548, 1);

    ctx.fillStyle = '#52525b';
    ctx.font = `600 10px ${FONT_SANS}`;
    spaced(ctx, 'PUBLICATION MATERIAL', 26, 180, 3);
  });

  GM.assets = {
    bannerWide,
    bannerIntro,
    cardA,
    cardB,
    footerStrip,
    overlayDefault,
    fallback,
  };

  GM.IMG_FALLBACK = fallback;
  GM.IMG_ONERROR = ` onerror="this.onerror=null;this.src='${fallback}'"`;

  /* Shared canvas helpers reused by seasonal artwork */
  GM.art = { paint, spaced, verticalLines, rings, poly, FONT_SANS, FONT_BLACK };
})();
