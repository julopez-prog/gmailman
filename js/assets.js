/* ============================================================
   G-MAILMAN - GENERIC INLINE ARTWORK (Canvas to PNG/JPEG data URIs)
   Self-contained raster images for the editor, preview, exported
   HTML and Gmail messages. One dark editorial style across all
   generic banners, cards, footer and fallback images.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const FONT_SANS = 'Arial, Helvetica, sans-serif';
  const FONT_BLACK = '"Arial Black", Arial, Helvetica, sans-serif';

  const C = {
    bg: '#0d0d11',
    panel: '#15151a',
    panel2: '#17171d',
    red: '#CA3535',
    redSoft: '#D87878',
    redDeep: 'rgba(143, 38, 38, 0.82)',
    redMain: 'rgba(202, 53, 53, 0.88)',
    ink: '#f5f5f5',
    body: '#b9b9c2',
    muted: '#73737d',
    faint: 'rgba(255, 255, 255, 0.07)',
  };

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

  /* Draw text with custom letter spacing */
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
    ctx.strokeStyle = color || C.faint;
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

  /* Small red rule above a label */
  function accent(ctx, x, y, w = 48, h = 3) {
    ctx.fillStyle = C.red;
    ctx.fillRect(x, y, w, h);
  }

  /* Hero banner used by article headers, launch emails and newsletter openings */
  const bannerWide = paint(1200, 380, (ctx, w, h) => {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);
    verticalLines(ctx, [80, 300, 520, 740], 0, h);

    poly(ctx, [[860, 0], [1200, 0], [1200, 380], [1020, 380]], C.panel2);
    poly(ctx, [[930, 0], [1010, 0], [1140, 380], [1060, 380]], C.redMain);
    poly(ctx, [[1030, 0], [1070, 0], [1200, 380], [1160, 380]], C.redDeep);

    accent(ctx, 72, 56);
    ctx.fillStyle = C.redSoft;
    ctx.font = `700 15px ${FONT_SANS}`;
    spaced(ctx, 'FROM THE TEAM', 72, 102, 5);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 64px ${FONT_BLACK}`;
    spaced(ctx, 'UPDATES & DATES', 68, 192, 2);

    ctx.fillStyle = C.body;
    ctx.font = `500 19px ${FONT_SANS}`;
    ctx.fillText('Announcements, reminders, and event details.', 72, 240);

    ctx.fillStyle = C.muted;
    ctx.font = `600 12px ${FONT_SANS}`;
    spaced(ctx, 'G-MAILMAN', 72, 332, 4);
    spaced(ctx, 'EMAIL UPDATE', 1000, 332, 4, 'right');
  });

  /* In-email section banner */
  const bannerIntro = paint(1200, 360, (ctx, w, h) => {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);
    verticalLines(ctx, [80, 300, 520, 740], 0, h);

    poly(ctx, [[860, 0], [1200, 0], [1200, 360], [1040, 360]], C.panel2);
    poly(ctx, [[930, 0], [1010, 0], [1140, 360], [1060, 360]], C.redMain);
    poly(ctx, [[1030, 0], [1070, 0], [1200, 360], [1160, 360]], C.redDeep);

    accent(ctx, 72, 56);
    ctx.fillStyle = C.redSoft;
    ctx.font = `700 15px ${FONT_SANS}`;
    spaced(ctx, 'IN THIS ISSUE', 72, 102, 5);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 64px ${FONT_BLACK}`;
    spaced(ctx, 'NEWS & UPDATES', 68, 192, 2);

    ctx.fillStyle = C.body;
    ctx.font = `500 19px ${FONT_SANS}`;
    ctx.fillText('Announcements, dates, and reminders.', 72, 240);

    ctx.fillStyle = C.muted;
    ctx.font = `600 12px ${FONT_SANS}`;
    spaced(ctx, 'G-MAILMAN', 72, 326, 4);
    spaced(ctx, 'NEWSLETTER', 1000, 326, 4, 'right');
  });

  /* Shared layout for the two story cards */
  function drawStoryCard(ctx, w, h, kicker, lines, caption) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);
    verticalLines(ctx, [120, 320, 500], 0, h);

    poly(ctx, [[520, 0], [640, 0], [640, 400], [492, 400]], C.panel2);
    poly(ctx, [[536, 0], [580, 0], [640, 196], [640, 258]], C.redMain);
    poly(ctx, [[604, 0], [626, 0], [640, 42], [640, 82]], C.redDeep);

    accent(ctx, 40, 48, 44, 3);
    ctx.fillStyle = C.redSoft;
    ctx.font = `700 16px ${FONT_SANS}`;
    spaced(ctx, kicker, 40, 96, 4);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 48px ${FONT_BLACK}`;
    lines.forEach((line, index) => {
      spaced(ctx, line, 38, 168 + index * 52, 1.5);
    });

    ctx.fillStyle = C.body;
    ctx.font = `500 19px ${FONT_SANS}`;
    ctx.fillText(caption, 40, 278);

    ctx.fillStyle = C.muted;
    ctx.font = `600 11px ${FONT_SANS}`;
    spaced(ctx, 'G-MAILMAN', 40, 356, 3.5);
  }

  const cardA = paint(640, 400, (ctx, w, h) => {
    drawStoryCard(ctx, w, h, 'UPDATE 01', ['PRODUCT', 'NEWS'], 'New features, fixes, and release notes.');
  });

  const cardB = paint(640, 400, (ctx, w, h) => {
    drawStoryCard(ctx, w, h, 'UPDATE 02', ['COMMUNITY', 'SPOTLIGHT'], 'People, projects, and local updates.');
  });

  /* Footer panel */
  const footerStrip = paint(1200, 230, (ctx, w, h) => {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);
    verticalLines(ctx, [300, 600], 0, h);

    accent(ctx, 72, 48, 44, 3);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 40px ${FONT_BLACK}`;
    spaced(ctx, 'G-MAILMAN', 70, 116, 4);

    ctx.fillStyle = C.body;
    ctx.font = `500 16px ${FONT_SANS}`;
    ctx.fillText('News, updates, and event reminders.', 72, 156);

    ctx.textAlign = 'right';
    ctx.fillStyle = C.muted;
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText('You are receiving this email because', 1128, 104);
    ctx.fillText('you joined our mailing list.', 1128, 128);
    ctx.textAlign = 'left';
  });

  /* Default background for the Text-Over-Image banner */
  const overlayDefault = paint(1200, 560, (ctx, w, h) => {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);
    verticalLines(ctx, [200, 400, 600, 800, 1000], 0, h);

    poly(ctx, [[900, 0], [1200, 0], [1200, 560], [1040, 560]], C.panel2);
    poly(ctx, [[972, 0], [1052, 0], [1200, 420], [1200, 512]], C.redMain);
    poly(ctx, [[1080, 0], [1120, 0], [1200, 240], [1200, 306]], C.redDeep);

    ctx.fillStyle = C.muted;
    ctx.font = `600 12px ${FONT_SANS}`;
    spaced(ctx, 'G-MAILMAN', 52, 54, 4);
  });

  /* Fallback for unreachable remote images */
  const fallback = paint(600, 220, (ctx) => {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, 600, 220);
    verticalLines(ctx, [150, 300, 450], 0, 220);

    poly(ctx, [[486, 0], [600, 0], [600, 220], [540, 220]], C.panel2);
    poly(ctx, [[520, 0], [552, 0], [600, 128], [600, 176]], 'rgba(202, 53, 53, 0.55)');

    ctx.fillStyle = C.red;
    ctx.fillRect(26, 30, 68, 68);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(43, 52, 34, 24);
    ctx.beginPath();
    ctx.moveTo(43, 53);
    ctx.lineTo(60, 67);
    ctx.lineTo(77, 53);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 21px ${FONT_BLACK}`;
    spaced(ctx, 'G-MAILMAN', 114, 62, 2);

    ctx.fillStyle = '#d5d9e2';
    ctx.font = `600 14px ${FONT_SANS}`;
    ctx.fillText('Image unavailable', 114, 88);

    ctx.fillStyle = C.body;
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.fillText('Replace it in the message editor.', 114, 112);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(26, 154, 548, 1);

    ctx.fillStyle = C.muted;
    ctx.font = `600 10px ${FONT_SANS}`;
    spaced(ctx, 'G-MAILMAN', 26, 184, 3);
    spaced(ctx, 'IMAGE PLACEHOLDER', 574, 184, 3, 'right');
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
