/* ============================================================
   G-MAILMAN - SEASONAL & HOLIDAY EMAIL TEMPLATES
   Fourteen occasion templates with their own palette, card theme
   metadata, themed canvas artwork and visual identity.
   Each template exposes:
     .html        → full holiday-styled email HTML (lazy)
     .neutralHtml → neutral brand-palette variant ("Card theme only")
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  if (!GM.SAMPLE_TEMPLATES) return;

  const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const MONO = "Arial,Helvetica,sans-serif";

  const NEUTRAL = {
    outerBg: '#ffffff', cardBg: '#f6f6f7', border: '#e5e5e5', top: '#CA3535',
    ink: '#171717', body: '#404040', muted: '#6b7280', accent: '#CA3535', accentText: '#ffffff',
    detailBg: '#ffffff', detailInk: '#262626', detailLine: '#e5e5e5', tagBg: '#171717', tagInk: '#ffffff', footerTop: '#8a8a92',
  };

  const PALETTES = {
    christmas: { outerBg: '#f3ede2', cardBg: '#fffaf0', border: '#e6d4ae', top: '#f2c14e', ink: '#1b2a22', body: '#3b4a41', muted: '#6b7a70', accent: '#b02a2a', accentText: '#ffffff', detailBg: '#0f3a2c', detailInk: '#fff7e6', detailLine: '#245a48', tagBg: '#b02a2a', tagInk: '#fff5dd', footerTop: '#6b7a70' },
    halloween: { outerBg: '#efe9fb', cardBg: '#fbf7ff', border: '#d8c6f5', top: '#ff8c1a', ink: '#1e1230', body: '#3d2f55', muted: '#6f5f8a', accent: '#6d28d9', accentText: '#ffffff', detailBg: '#1b0f2e', detailInk: '#ffe8cf', detailLine: '#3c2a5c', tagBg: '#ff8c1a', tagInk: '#1b0f2e', footerTop: '#6f5f8a' },
    newyear: { outerBg: '#080d26', cardBg: '#111a45', border: '#2c3a7a', top: '#f5d06f', ink: '#f5f7ff', body: '#d5dcff', muted: '#9fabdc', accent: '#f5d06f', accentText: '#141a3a', detailBg: '#0a1030', detailInk: '#f5d06f', detailLine: '#2c3a7a', tagBg: '#f5d06f', tagInk: '#141a3a', footerTop: '#9fabdc' },
    valentine: { outerBg: '#fff0f3', cardBg: '#fff8fa', border: '#ffc9d6', top: '#d94a6a', ink: '#4a1226', body: '#5c2a3a', muted: '#8a5a6a', accent: '#c2255c', accentText: '#ffffff', detailBg: '#7a1430', detailInk: '#ffe4ea', detailLine: '#9c2a4a', tagBg: '#c2255c', tagInk: '#ffffff', footerTop: '#8a5a6a' },
    lunar: { outerBg: '#fdf1ea', cardBg: '#fff8f2', border: '#f0c9a8', top: '#b91c1c', ink: '#3d120f', body: '#52251f', muted: '#8a5d52', accent: '#b91c1c', accentText: '#ffe9a8', detailBg: '#7f1010', detailInk: '#f7c948', detailLine: '#a52020', tagBg: '#f7c948', tagInk: '#7a1010', footerTop: '#8a5d52' },
    easter: { outerBg: '#f1fbff', cardBg: '#ffffff', border: '#d5ecf5', top: '#ffb5c8', ink: '#3b2245', body: '#4d3458', muted: '#7d6488', accent: '#7c4dff', accentText: '#ffffff', detailBg: '#eef9f4', detailInk: '#2f5a4c', detailLine: '#cfe9df', tagBg: '#7c4dff', tagInk: '#ffffff', footerTop: '#7d6488' },
    summer: { outerBg: '#e9fbf9', cardBg: '#ffffff', border: '#bfe9e2', top: '#0a6f80', ink: '#0d2f36', body: '#2c4a50', muted: '#5d7b80', accent: '#ff7a59', accentText: '#ffffff', detailBg: '#0b5f6b', detailInk: '#fff3d6', detailLine: '#1a7e8a', tagBg: '#0a6f80', tagInk: '#ffffff', footerTop: '#5d7b80' },
    autumn: { outerBg: '#fbf1e4', cardBg: '#fffaf3', border: '#ecd2b3', top: '#8a3d16', ink: '#3a1e0e', body: '#52301c', muted: '#866451', accent: '#b45309', accentText: '#ffffff', detailBg: '#5b2c12', detailInk: '#fff3dc', detailLine: '#7a4426', tagBg: '#b45309', tagInk: '#fff3dc', footerTop: '#866451' },
    school: { outerBg: '#f1f4f2', cardBg: '#fbfbf8', border: '#d6ddd8', top: '#f5b942', ink: '#1e2f2a', body: '#374a44', muted: '#647a73', accent: '#1e6b52', accentText: '#ffffff', detailBg: '#1e3a33', detailInk: '#f6f3e8', detailLine: '#34564d', tagBg: '#f5b942', tagInk: '#1e2a26', footerTop: '#647a73' },
    eid: { outerBg: '#eef7f2', cardBg: '#f9fcfa', border: '#c8e2d5', top: '#0f6b52', ink: '#0d2c24', body: '#2e4f45', muted: '#5f7f75', accent: '#0f6b52', accentText: '#ffffff', detailBg: '#063b2f', detailInk: '#f2c94c', detailLine: '#155a48', tagBg: '#0f6b52', tagInk: '#f2c94c', footerTop: '#5f7f75' },
    diwali: { outerBg: '#170d22', cardBg: '#221330', border: '#3d2852', top: '#f6a623', ink: '#fff6e8', body: '#e9d9f2', muted: '#b9a3c9', accent: '#f6a623', accentText: '#2a1206', detailBg: '#2d193d', detailInk: '#ffe4b8', detailLine: '#462a5c', tagBg: '#f6a623', tagInk: '#2a1206', footerTop: '#b9a3c9' },
    hanukkah: { outerBg: '#eef3fb', cardBg: '#ffffff', border: '#c9d8ef', top: '#1d4ed8', ink: '#14213d', body: '#33415c', muted: '#64748b', accent: '#1d4ed8', accentText: '#ffffff', detailBg: '#102a56', detailInk: '#e8f0ff', detailLine: '#24457f', tagBg: '#f2c14e', tagInk: '#102a56', footerTop: '#64748b' },
    graduation: { outerBg: '#eef1f6', cardBg: '#ffffff', border: '#cfd6e4', top: '#1e3a8a', ink: '#101828', body: '#344054', muted: '#667085', accent: '#b45309', accentText: '#ffffff', detailBg: '#101f3d', detailInk: '#fef3c7', detailLine: '#24376a', tagBg: '#f5b942', tagInk: '#101f3d', footerTop: '#667085' },
    earthDay: { outerBg: '#eefaf4', cardBg: '#ffffff', border: '#c5e7d6', top: '#0f766e', ink: '#0b2b24', body: '#23483f', muted: '#5d7c73', accent: '#15803d', accentText: '#ffffff', detailBg: '#0b3b32', detailInk: '#e9fbf4', detailLine: '#1b5a4d', tagBg: '#bbf7d0', tagInk: '#0b3b32', footerTop: '#5d7c73' },
  };

  const COPY = {
    christmas: {
      label: 'Christmas & Winter Holiday', desc: 'Pine boughs, snow, warm ornaments & gold accents', category: 'holidays', badge: '❄', accent: '#f2c14e',
      subject: "Merry & Bright: You're Invited to Our Christmas Party",
      eyebrow: 'CHRISTMAS & WINTER HOLIDAY', headline: 'Merry Christmas, {{name}}!',
      p1: "Tis the season to gather, celebrate, and make warm memories together. Join us for an evening of festive lights, music, and holiday treats.",
      p2: "Wear your coziest sweater and bring your favorite holiday spirit. We can't wait to celebrate with you.",
      details: [['Date', 'Friday, December 25'], ['Time', '6:00 PM onwards'], ['Dress code', 'Festive red, green & gold']],
      cta: 'RSVP for Christmas', closing: 'Wishing you a season full of joy and warmth.',
    },
    halloween: {
      label: 'Halloween Spooktacular', desc: 'Spooky twilight, glowing pumpkins & bat silhouettes', category: 'holidays', badge: '☾', accent: '#ff8c1a',
      subject: "You're Invited to Our Halloween Spooktacular",
      eyebrow: 'HALLOWEEN SPECIAL', headline: "Boo! You're on the list, {{name}}!",
      p1: 'Something wicked this way comes... Join us for a night of costumes, glowing pumpkins, spooky tunes, and treats (maybe a trick or two).',
      p2: 'Come in your best costume. The most creative look wins a prize!',
      details: [['Date', 'Saturday, October 31'], ['Time', '7:00 PM to 11:00 PM'], ['Venue', 'The Old Town Hall']],
      cta: 'Join the Boo Bash', closing: 'Enter if you dare. See you there!',
    },
    newyear: {
      label: "New Year's Eve Countdown", desc: 'Midnight fireworks, champagne gold & confetti', category: 'holidays', badge: '✦', accent: '#f5d06f',
      subject: 'Countdown Night: Ring In the New Year with Us',
      eyebrow: "NEW YEAR'S EVE CELEBRATION", headline: 'Countdown to midnight, {{name}}!',
      p1: "Another year is wrapping up and we're celebrating in style. Join us for fireworks, music, and a toast to new beginnings.",
      p2: "Let's make the last night of the year one to remember together.",
      details: [['Date', 'Thursday, December 31'], ['Time', '9:00 PM to 12:30 AM'], ['Dress code', 'Black tie & gold accents']],
      cta: 'Save My Spot', closing: "Here's to a bright and joyful new year!",
    },
    valentine: {
      label: "Valentine's Day", desc: 'Roses, hearts & soft crimson-blush gradients', category: 'holidays', badge: '♥', accent: '#d94a6a',
      subject: 'Be Our Valentine: A Special Evening for You',
      eyebrow: "VALENTINE'S DAY", headline: 'Be our Valentine, {{name}}?',
      p1: "Love is in the air! We've planned a lovely evening of sweet treats, soft music, and thoughtful little surprises.",
      p2: "Bring a friend or someone special. We would love to see you there.",
      details: [['Date', 'Sunday, February 14'], ['Time', '6:30 PM onwards'], ['Venue', 'The Garden Room']],
      cta: 'RSVP with Love', closing: 'With love and appreciation.',
    },
    lunar: {
      label: 'Lunar New Year', desc: 'Lanterns, plum blossoms & vermilion gold', category: 'holidays', badge: '❖', accent: '#b91c1c',
      subject: 'Happy Lunar New Year: Celebrate With Us',
      eyebrow: 'LUNAR NEW YEAR / SPRING FESTIVAL', headline: 'Happy Lunar New Year, {{name}}!',
      p1: 'Wishing you prosperity, good health, and happiness in the new year. Join our community gathering for lanterns, traditional treats, and warm wishes.',
      p2: 'Come share a meal and celebrate new beginnings with the people around you.',
      details: [['Date', 'Saturday, February 17'], ['Time', '5:00 PM to 9:00 PM'], ['Venue', 'Golden Lantern Hall']],
      cta: 'Join the Celebration', closing: 'Wishing you abundance and joy all year long.',
    },
    easter: {
      label: 'Easter & Spring Bloom', desc: 'Pastels, tulips & watercolor eggs', category: 'seasons', badge: '✿', accent: '#ff8fab',
      subject: 'Spring Has Sprung: Join Our Easter Celebration',
      eyebrow: 'EASTER & SPRING BLOOM', headline: 'Spring has sprung, {{name}}!',
      p1: 'Fresh blooms, pastel colors, and a little bit of magic are in the air. Hop on over for an afternoon of egg hunts, brunch, and garden games.',
      p2: "Bring the whole family. There's something for everyone to enjoy.",
      details: [['Date', 'Sunday, April 5'], ['Time', '10:00 AM to 1:00 PM'], ['Venue', 'Willow Garden']],
      cta: 'Join the Spring Hunt', closing: 'Wishing you a bright and blooming season.',
    },
    summer: {
      label: 'Summer Tropical Launch', desc: 'Palm silhouettes, sunset rays & teal coral', category: 'seasons', badge: '☀', accent: '#ff7a59',
      subject: "Hello Sunshine: You're Invited to Our Summer Launch",
      eyebrow: 'SUMMER / TROPICAL EDITION', headline: 'Hello sunshine, {{name}}!',
      p1: "Grab your sunglasses and leave the everyday behind. We're celebrating our summer launch with a tropical afternoon of music, fresh bites, and good company.",
      p2: 'Come for the sunset, stay for the launch surprises.',
      details: [['Date', 'Saturday, June 20'], ['Time', '3:00 PM to sunset'], ['Venue', 'Coral Bay Pavilion']],
      cta: 'Dive In', closing: "Stay sunny. We can't wait to see you.",
    },
    autumn: {
      label: 'Autumn & Thanksgiving', desc: 'Maple leaves, harvest tones & terracotta', category: 'seasons', badge: '❧', accent: '#b45309',
      subject: 'Grateful for You: Join Our Autumn Harvest Dinner',
      eyebrow: 'AUTUMN HARVEST / THANKSGIVING', headline: 'Grateful for you, {{name}}!',
      p1: "As the leaves turn gold, we're gathering around the table to celebrate the harvest season and the people who make it special.",
      p2: 'Come hungry. There will be warm dishes, sweet pies, and plenty of gratitude to go around.',
      details: [['Date', 'Thursday, November 26'], ['Time', '5:30 PM onwards'], ['Venue', 'Maple Barn']],
      cta: 'Reserve a Seat', closing: 'With gratitude and warm wishes.',
    },
    school: {
      label: 'Back-to-School Recruitment', desc: 'Chalkboard motifs with slate & amber accents', category: 'seasons', badge: '✎', accent: '#f5b942',
      subject: 'Welcome Back: Orientation & Recruitment Night',
      eyebrow: 'BACK TO SCHOOL / RECRUITMENT', headline: 'Welcome back, {{name}}!',
      p1: "A new term means new friends, fresh goals, and exciting opportunities. Join our orientation and recruitment night to discover what's ahead.",
      p2: 'Meet the team, explore the activities, and grab a few school supplies on us.',
      details: [['Date', 'Friday, August 21'], ['Time', '4:00 PM to 7:00 PM'], ['Venue', 'Campus Commons']],
      cta: 'Sign Up Now', closing: "Here's to a focused and fantastic term.",
    },
    eid: {
      label: 'Ramadan & Eid Celebration', desc: 'Crescent stars, geometric filigree & emerald gold', category: 'holidays', badge: '☪', accent: '#0f6b52',
      subject: "Eid Mubarak: You're Invited to Our Celebration",
      eyebrow: 'RAMADAN & EID CELEBRATION', headline: 'Eid Mubarak, {{name}}!',
      p1: 'May this festive season bring peace, blessings, and joy to you and your loved ones. Join us for a warm community gathering filled with food, gratitude, and giving.',
      p2: 'Your presence would make the celebration complete.',
      details: [['Date', 'Friday, March 20'], ['Time', '6:00 PM onwards'], ['Venue', 'Crescent Hall']],
      cta: 'Join the Gathering', closing: 'Peace, blessings, and warm wishes.',
    },
    diwali: {
      label: 'Diwali / Festival of Lights', desc: 'Lit lamps, marigold gold & rangoli arcs', category: 'holidays', badge: '✦', accent: '#f6a623',
      subject: 'Diwali Celebration: Join Us for the Festival of Lights',
      eyebrow: 'DIWALI / FESTIVAL OF LIGHTS', headline: 'Happy Diwali, {{name}}!',
      p1: 'We are lighting lamps on the porch and setting up rangoli by the front steps. Join us for an evening of sweets, music, and time with neighbors.',
      p2: 'Bring the kids and a friend. We will have a small firework display at 8:00 PM.',
      details: [['Date', 'Saturday, November 7'], ['Time', '6:00 PM to 9:00 PM'], ['Venue', 'Cedar Community Hall']],
      cta: 'RSVP for Diwali', closing: 'Wishing you light, peace, and good fortune.',
    },
    hanukkah: {
      label: 'Hanukkah Celebration', desc: 'Menorah lights, midnight blue & gold stars', category: 'holidays', badge: '✡', accent: '#1d4ed8',
      subject: 'Hanukkah Celebration: Eight Nights of Light',
      eyebrow: 'HANUKKAH / FESTIVAL OF LIGHTS', headline: 'Happy Hanukkah, {{name}}!',
      p1: 'We are hosting a latke dinner on the first night. Bring a menorah if you have one; we will light the candles together at sunset.',
      p2: 'There will be applesauce, sufganiyot, and a table for the kids. Let us know if you can bring a dish.',
      details: [['Date', 'Friday, December 4'], ['Time', '5:30 PM to 8:00 PM'], ['Venue', 'Maple Room, Northstar Center']],
      cta: 'RSVP for Hanukkah', closing: 'Wishing you a bright and peaceful holiday season.',
    },
    graduation: {
      label: 'Graduation & Year-End', desc: 'Mortarboards, confetti & gold on deep navy', category: 'seasons', badge: '✦', accent: '#f5b942',
      subject: 'Congratulations, Class of 2026: Celebration Details',
      eyebrow: 'GRADUATION / YEAR-END', headline: 'Congratulations, {{name}}!',
      p1: 'You finished the coursework, the late nights, and the final projects. Join us for a short ceremony and lunch with faculty and guests.',
      p2: 'Bring your family. We will take group photos after the ceremony and hand out the printed certificates.',
      details: [['Date', 'Saturday, June 13'], ['Time', '10:00 AM to 1:00 PM'], ['Venue', 'North Hall Auditorium']],
      cta: 'RSVP for Graduation', closing: 'We are proud of the work you put in this year.',
    },
    earthDay: {
      label: 'Earth Day & Green Week', desc: 'Leaves, a globe & fresh teal green', category: 'seasons', badge: '❧', accent: '#86efac',
      subject: 'Earth Day Cleanup and Tree Planting',
      eyebrow: 'EARTH DAY / GREEN WEEK', headline: 'Care for the place we share, {{name}}',
      p1: 'Meet us at the east gate for a morning cleanup. We will clear the creek path, sort recycling, and plant twelve trees along the fence.',
      p2: 'Gloves, bags, and water are provided. Wear shoes you do not mind getting muddy and bring a refillable bottle.',
      details: [['Date', 'Saturday, April 18'], ['Time', '8:00 AM to 12:00 PM'], ['Venue', 'East Gate, Riverview Park']],
      cta: 'Volunteer for Earth Day', closing: 'Thank you for helping keep the neighborhood green.',
    },
  };

  function buildHtml(key, neutral) {
    const c = COPY[key];
    const pal = neutral ? NEUTRAL : PALETTES[key];
    const art = neutral
      ? { banner: GM.assets.bannerWide, footer: GM.assets.footerStrip }
      : GM.seasonalAssets.get(key);
    const detailRows = c.details.map(([label, value], i) =>
      `<tr><td style="padding:10px 16px; border-bottom:${i === c.details.length - 1 ? '0' : `1px solid ${pal.detailLine}`}; font-size:14px; color:${pal.detailInk};"><strong style="letter-spacing:0.4px;">${label}:</strong> ${value}</td></tr>`
    ).join('');

    return (
      `<div style="margin:0; padding:20px 10px; background-color:${pal.outerBg}; font-family:${FONT}; color:${pal.ink};">` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:${pal.cardBg}; border:1px solid ${pal.border}; border-radius:16px; border-collapse:separate;">` +
          `<tr><td style="padding:0;"><img src="${art.banner}" alt="${c.label} banner" width="600" style="width:100%; max-width:598px; border-radius:15px 15px 0 0; display:block;"${GM.IMG_ONERROR}></td></tr>` +
          `<tr><td style="padding:26px 28px 8px 28px;">` +
            `<span style="display:inline-block; background-color:${pal.tagBg}; color:${pal.tagInk}; font-family:${MONO}; font-size:11px; font-weight:700; letter-spacing:2px; padding:6px 12px; border-radius:6px;">${c.eyebrow}</span>` +
            `<h1 style="margin:14px 0 10px 0; font-size:28px; line-height:1.22; font-weight:800; color:${pal.ink};">${c.headline}</h1>` +
            `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.68; color:${pal.body};">${c.p1}</p>` +
            `<p style="margin:0 0 20px 0; font-size:15px; line-height:1.68; color:${pal.body};">${c.p2}</p>` +
          `</td></tr>` +
          `<tr><td style="padding:0 28px 24px 28px;">` +
            `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${pal.detailBg}; border-radius:12px; border-collapse:separate;">${detailRows}</table>` +
          `</td></tr>` +
          `<tr><td align="center" style="padding:0 28px 28px 28px;">` +
            `<a href="https://example.com/rsvp" target="_blank" style="display:inline-block; background-color:${pal.accent}; color:${pal.accentText}; font-size:14px; font-weight:700; letter-spacing:0.5px; text-decoration:none; padding:13px 30px; border-radius:8px;">${c.cta} →</a>` +
          `</td></tr>` +
          `<tr><td style="padding:0 20px 18px 20px;"><img src="${art.footer}" alt="Email footer" width="560" style="width:100%; max-width:560px; border-radius:10px; display:block;"${GM.IMG_ONERROR}></td></tr>` +
          `<tr><td align="center" style="padding:0 28px 24px 28px; font-size:12px; line-height:1.6; color:${pal.muted};">${c.closing}<br /><a href="{{unsubscribe_url}}" style="color:${pal.muted}; text-decoration:underline;">Unsubscribe</a></td></tr>` +
        `</table>` +
      `</div>`
    );
  }

  const htmlCache = {};
  function getHtml(key, neutral) {
    const cacheKey = `${key}:${neutral ? 'n' : 't'}`;
    if (!htmlCache[cacheKey]) htmlCache[cacheKey] = buildHtml(key, neutral);
    return htmlCache[cacheKey];
  }

  Object.keys(COPY).forEach((key) => {
    const c = COPY[key];
    const pal = PALETTES[key];
    GM.SAMPLE_TEMPLATES[key] = {
      label: c.label,
      desc: c.desc,
      category: c.category,
      subject: c.subject,
      seasonal: true,
      theme: {
        key,
        className: `tpl-${key}`,
        badge: c.badge,
        accent: c.accent,
        palette: pal,
      },
      get html() { return getHtml(key, false); },
      get neutralHtml() { return getHtml(key, true); },
    };
  });

  GM.SEASONAL_PALETTES = PALETTES;
})();
