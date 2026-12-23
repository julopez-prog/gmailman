/* ============================================================
   G-MAILMAN - SEASONAL & HOLIDAY EMAIL TEMPLATES
   Twenty-four occasion templates with their own palette, card theme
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
    midAutumn: { outerBg: '#171226', cardBg: '#211a3a', border: '#3b2f63', top: '#f6c453', ink: '#fff8e8', body: '#e8dff5', muted: '#b8abc9', accent: '#f6c453', accentText: '#241536', detailBg: '#2c2148', detailInk: '#ffe6a8', detailLine: '#443469', tagBg: '#f6c453', tagInk: '#241536', footerTop: '#b8abc9' },
    holi: { outerBg: '#fff5fb', cardBg: '#ffffff', border: '#f3cfe4', top: '#db2777', ink: '#3b1230', body: '#542a45', muted: '#856078', accent: '#db2777', accentText: '#ffffff', detailBg: '#5b1b52', detailInk: '#fff1c9', detailLine: '#7b3170', tagBg: '#f59e0b', tagInk: '#3b1230', footerTop: '#856078' },
    songkran: { outerBg: '#ecfbfb', cardBg: '#ffffff', border: '#bae6e8', top: '#0891b2', ink: '#0b3038', body: '#25515a', muted: '#5b7b82', accent: '#0891b2', accentText: '#ffffff', detailBg: '#0b4f60', detailInk: '#e6fbff', detailLine: '#187286', tagBg: '#facc15', tagInk: '#0b3038', footerTop: '#5b7b82' },
    oktoberfest: { outerBg: '#fbf3e4', cardBg: '#fffaf0', border: '#e8d2a8', top: '#b45309', ink: '#3b2612', body: '#543a1f', muted: '#81674e', accent: '#1d4ed8', accentText: '#ffffff', detailBg: '#4a2c12', detailInk: '#fff2d8', detailLine: '#6b4421', tagBg: '#facc15', tagInk: '#4a2c12', footerTop: '#81674e' },
    diaDeMuertos: { outerBg: '#1b1224', cardBg: '#241730', border: '#452a55', top: '#f97316', ink: '#fff5e9', body: '#eadcf2', muted: '#b6a4c4', accent: '#f97316', accentText: '#2b1230', detailBg: '#351c47', detailInk: '#ffd9a8', detailLine: '#4e2b66', tagBg: '#ec4899', tagInk: '#ffffff', footerTop: '#b6a4c4' },
    stPatricks: { outerBg: '#edf8f0', cardBg: '#f8fdf9', border: '#bfe3c9', top: '#15803d', ink: '#102b1b', body: '#294735', muted: '#5c7868', accent: '#15803d', accentText: '#ffffff', detailBg: '#0f4a2b', detailInk: '#f0fff5', detailLine: '#1e6841', tagBg: '#facc15', tagInk: '#17351f', footerTop: '#5c7868' },
    womensDay: { outerBg: '#fbf2fa', cardBg: '#fff9fe', border: '#eed0ea', top: '#9333ea', ink: '#331332', body: '#522a4f', muted: '#85637f', accent: '#9333ea', accentText: '#ffffff', detailBg: '#4c1d65', detailInk: '#fbe8ff', detailLine: '#6f378c', tagBg: '#f472b6', tagInk: '#331332', footerTop: '#85637f' },
    pride: { outerBg: '#f5f4fb', cardBg: '#ffffff', border: '#d9d5ef', top: '#e11d48', ink: '#1b1730', body: '#3a3457', muted: '#6d678b', accent: '#7c3aed', accentText: '#ffffff', detailBg: '#27214a', detailInk: '#f8f5ff', detailLine: '#403970', tagBg: '#e11d48', tagInk: '#ffffff', footerTop: '#6d678b' },
    remembrance: { outerBg: '#edf0f6', cardBg: '#f9fafc', border: '#cbd3e0', top: '#7f1d1d', ink: '#172033', body: '#33405a', muted: '#637089', accent: '#7f1d1d', accentText: '#ffffff', detailBg: '#1d2b45', detailInk: '#f4e9d3', detailLine: '#33456a', tagBg: '#b91c1c', tagInk: '#ffffff', footerTop: '#637089' },
    boxingDay: { outerBg: '#f7eef2', cardBg: '#fffafc', border: '#ead1dc', top: '#9f1239', ink: '#391322', body: '#5a2c3d', muted: '#8b6473', accent: '#9f1239', accentText: '#ffffff', detailBg: '#5c1630', detailInk: '#fff1e6', detailLine: '#7d2b4a', tagBg: '#f5b942', tagInk: '#391322', footerTop: '#8b6473' },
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
      highlights: ['Bring gloves, water and closed shoes that can get muddy.', 'Tools, bags and a refill station are provided at the east gate.', 'Tree planting starts at 10:30 AM; no experience is needed.'],
      note: 'The cleanup runs rain or shine. If severe weather is forecast, the rain date is Saturday, April 25 and an update goes out by 6:00 PM Friday.',
      rsvp: 'Wednesday, April 15',
      cta: 'Volunteer for Earth Day', closing: 'Thank you for helping keep the neighborhood green.',
    },
    midAutumn: {
      label: 'Mid-Autumn / Moon Festival', desc: 'Lantern glow, mooncake motif & reunion note', category: 'holidays', badge: '☾', accent: '#f6c453',
      subject: 'Mid-Autumn Festival: Join Our Lantern Night',
      eyebrow: 'MID-AUTUMN / MOON FESTIVAL', headline: 'Under the full moon, {{name}}',
      p1: 'We are gathering by the courtyard pond to light lanterns, share mooncakes and watch the full moon rise at 7:15 PM. Bring family and a blanket for the lawn.',
      p2: 'There will be lantern-making for kids, a tea table and a quiet seating area near the library steps for anyone who wants a calmer spot.',
      details: [['Date', 'Friday, September 25'], ['Time', '6:30 PM to 9:00 PM'], ['Venue', 'Harbor Courtyard, 14 Harbor Road']],
      highlights: ['Lantern-making starts at 6:45 PM; one lantern per guest while supplies last.', 'Mooncakes include lotus seed, red bean and a nut-free option.', 'The moonrise toast is at 7:15 PM on the east lawn.'],
      note: 'Paper lanterns use LED candles only. If it rains, the gathering moves to the Cedar Hall lobby and the lantern walk continues under the covered walkway.',
      rsvp: 'Monday, September 21',
      cta: 'RSVP for Mid-Autumn', closing: 'Wishing you a warm reunion under the full moon.',
    },
    holi: {
      label: 'Holi / Festival of Colors', desc: 'Powder splashes, marigold accents & a spring greeting', category: 'holidays', badge: '✿', accent: '#db2777',
      subject: 'Holi Celebration: Join Our Festival of Colors',
      eyebrow: 'HOLI / FESTIVAL OF COLORS', headline: 'Let’s welcome spring, {{name}}!',
      p1: 'We are hosting a Holi afternoon on the east lawn with music, dry color powder, snacks and a water refill station. Come in clothes you do not mind coloring.',
      p2: 'We will start with a short welcome and a group photo at 3:15 PM, then open the color stations in age-friendly zones so younger kids have space.',
      details: [['Date', 'Saturday, March 14'], ['Time', '2:00 PM to 5:00 PM'], ['Venue', 'East Lawn, Riverview Park']],
      highlights: ['Color powder is cornstarch-based and provided in small cups at each station.', 'Wear old clothes and bring a towel; a rinse station opens at 4:30 PM.', 'A quiet craft tent with dry colors is available for kids and anyone who prefers it.'],
      note: 'Please leave pets at home because colored powder can irritate their skin. The event is canceled for lightning and will move to Sunday, March 15 at the same time.',
      rsvp: 'Thursday, March 12',
      cta: 'RSVP for Holi', closing: 'May the spring bring you color, health and good company.',
    },
    songkran: {
      label: 'Songkran / Water Festival', desc: 'Water blessings, aqua gold & holiday hours', category: 'holidays', badge: '≈', accent: '#0891b2',
      subject: 'Songkran Blessings and Holiday Hours',
      eyebrow: 'SONGKRAN / WATER FESTIVAL', headline: 'Happy Songkran, {{name}}!',
      p1: 'We are welcoming the Thai New Year with a short water-blessing ceremony at the courtyard fountain on Saturday morning. Please bring a small bowl and a towel.',
      p2: 'After the blessing, the community team is hosting lunch with seasonal fruit and cool drinks. Our service desk runs reduced hours during the holiday week.',
      details: [['Blessing date', 'Saturday, April 11'], ['Time', '9:00 AM to 11:30 AM'], ['Venue', 'Harbor Courtyard and Fountain']],
      highlights: ['The water blessing starts at 9:15 AM and lasts about 30 minutes.', 'Please wear respectful, easy-dry clothing and bring a towel.', 'Community lunch follows at 11:00 AM under the canopy.'],
      note: 'Nature Park service hours are 10:00 AM to 4:00 PM on April 13 to 15. The emergency line stays open around the clock.',
      rsvp: 'Thursday, April 9',
      cta: 'RSVP for the Blessing', closing: 'Wishing you a fresh start and a joyful new year.',
    },
    oktoberfest: {
      label: 'Oktoberfest / Harvest Social', desc: 'Pretzel amber crest, blue check & seating RSVP', category: 'holidays', badge: '❖', accent: '#b45309',
      subject: 'Oktoberfest Social: Save Your Seat',
      eyebrow: 'OKTOBERFEST / HARVEST SOCIAL', headline: 'Raise a glass with us, {{name}}',
      p1: 'Our harvest social returns to the Cedar Hall beer garden with pretzels, a warm meal and a two-piece band. Seating is at long shared tables, so arrive early to pick a spot.',
      p2: 'The kitchen serves vegetarian, gluten-free and alcohol-free options. A shuttle runs from Harbor Station every 20 minutes between 5:30 PM and 9:30 PM.',
      details: [['Date', 'Friday, October 16'], ['Time', '6:00 PM to 10:00 PM'], ['Venue', 'Cedar Hall Garden, 14 Harbor Road']],
      highlights: ['Doors and food service open at 6:00 PM.', 'The band plays two sets at 6:45 PM and 8:15 PM.', 'Meal tickets are $18 and include one drink; extra drinks are sold separately.'],
      note: 'The event is for adults 21 and older unless a family table is requested when you RSVP. The garden is covered if it rains and the shuttle still runs.',
      rsvp: 'Friday, October 9',
      cta: 'RSVP for the Social', closing: 'Prost to good neighbors and a full harvest table.',
    },
    diaDeMuertos: {
      label: 'Dia de los Muertos / Remembrance', desc: 'Marigold, candlelight & a tribute invitation', category: 'holidays', badge: '✿', accent: '#f97316',
      subject: 'Dia de los Muertos: Join Our Remembrance Evening',
      eyebrow: 'DIA DE LOS MUERTOS / REMEMBRANCE', headline: 'A night to remember, {{name}}',
      p1: 'We are building a community ofrenda at the Cedar Hall patio to remember people we have lost. Bring a photo or a small keepsake if you would like to add it to the table.',
      p2: 'The evening begins with a short welcome, followed by marigold crafts and a quiet candle lighting. We will close with poetry and shared stories.',
      details: [['Date', 'Sunday, November 1'], ['Time', '5:30 PM to 8:00 PM'], ['Venue', 'Cedar Hall Patio, 14 Harbor Road']],
      highlights: ['The ofrenda opens at 5:30 PM and remains up through November 2.', 'Photos can be collected at the end of the evening; label the back with your name.', 'Marigold crafts and pan dulce are available while supplies last.'],
      note: 'The patio is lit with LED candles only. Please keep stories and photos respectful, and ask before photographing another person’s ofrenda.',
      rsvp: 'Friday, October 30',
      cta: 'RSVP for the Remembrance', closing: 'We remember them together.',
    },
    stPatricks: {
      label: 'St. Patrick’s Day', desc: 'Clover emblem, emerald accents & community social', category: 'holidays', badge: '☘', accent: '#15803d',
      subject: 'St. Patrick’s Day Community Social',
      eyebrow: 'ST. PATRICK’S DAY / COMMUNITY SOCIAL', headline: 'Join the St. Patrick’s social, {{name}}',
      p1: 'We are hosting a community social at the Harbor Library hall to mark St. Patrick’s Day with short readings, traditional music and a warm supper.',
      p2: 'Wear green if you like, but there is no costume requirement. Donations at the door go to the library reading kits, and a vegetarian stew is on the menu.',
      details: [['Date', 'Tuesday, March 17'], ['Time', '5:30 PM to 8:00 PM'], ['Venue', 'Harbor Library Hall, 22 King Street']],
      highlights: ['Doors open at 5:30 PM with tea and soda bread.', 'The musicians start at 6:00 PM; supper is served at 6:45 PM.', 'A quiet room is open next door for anyone who needs a break from the music.'],
      note: 'The hall is a five-minute walk from Harbor Station and has step-free access from King Street. Please RSVP so the kitchen knows how many suppers to prepare.',
      rsvp: 'Sunday, March 15',
      cta: 'RSVP for the Social', closing: 'Thanks for keeping the library hall warm with good company.',
    },
    womensDay: {
      label: 'International Women’s Day', desc: 'Spotlight grid, panel invite & theme note', category: 'holidays', badge: '♀', accent: '#9333ea',
      subject: 'International Women’s Day Panel and Community Event',
      eyebrow: 'INTERNATIONAL WOMEN’S DAY', headline: 'Honor the work and stories around you, {{name}}',
      p1: 'Join a panel of four local leaders for a plain, honest conversation about pay, care work and career changes. The panel is followed by a community lunch and resource tables.',
      p2: 'We will share the 2026 theme and a list of books, film screenings and volunteer openings. Bring a question for the Q&A or send one ahead when you RSVP.',
      details: [['Date', 'Sunday, March 8'], ['Time', '1:00 PM to 4:00 PM'], ['Venue', 'Cedar Hall, 14 Harbor Road']],
      highlights: ['Doors open at 12:30 PM; the panel starts at 1:00 PM sharp.', 'Accessible seating and a live captionist are available in the first three rows.', 'Community lunch and resource tables follow at 2:30 PM.'],
      note: 'Childcare for children over three is available if you note it on the RSVP by March 4. The event is open to people of every gender.',
      rsvp: 'Wednesday, March 4',
      cta: 'RSVP for the Panel', closing: 'Thank you for showing up for the people around you.',
    },
    pride: {
      label: 'Pride Month Community Note', desc: 'Spectrum accent bar, ally resources & events', category: 'holidays', badge: '✦', accent: '#7c3aed',
      subject: 'Pride Month: Community Events and Ally Resources',
      eyebrow: 'PRIDE MONTH / COMMUNITY NOTE', headline: 'Celebrate and show up, {{name}}',
      p1: 'Pride Month starts next week. We are sharing the local calendar, a list of youth groups and a short guide for anyone who wants to be a steadier ally at work or at home.',
      p2: 'The community events list includes the library story hour, the Saturday art workshop and the closing march at Harbor Park. A quiet social table is planned after each event.',
      details: [['Month', 'June 1 to June 30'], ['Opening social', 'Thursday, June 4, 6:30 PM at the Harbor Library'], ['Closing march', 'Saturday, June 27, 10:00 AM at Harbor Park'], ['Resource list', 'Updated on the community page every Monday']],
      highlights: ['Events are free and open to everyone; bring a friend.', 'The closing march is loud and crowded, with a quieter side lane for anyone who needs less noise.', 'The resource list marks which local groups are accepting volunteers or donations.'],
      note: 'If your business or group would like to share an event, send it through the community form by June 15. We check every listing before it goes on the page.',
      rsvp: 'Tuesday, June 2 for the opening social',
      cta: 'See the Pride Month Events', closing: 'Wishing you a month of good company and steady care.',
    },
    remembrance: {
      label: 'Veterans / Remembrance Day', desc: 'Respectful navy gold card & ceremony details', category: 'holidays', badge: '❖', accent: '#7f1d1d',
      subject: 'Remembrance Day Ceremony and Community Gathering',
      eyebrow: 'VETERANS / REMEMBRANCE DAY', headline: 'A time to remember, {{name}}',
      p1: 'We are holding a short remembrance ceremony at the north garden wall on Friday morning to honor veterans and community members who served. The program is quiet and lasts forty minutes.',
      p2: 'After the ceremony, tea and coffee are available in the Cedar Hall lobby. A small historical display and a list of local support services are set up for anyone who wants more information.',
      details: [['Date', 'Wednesday, November 11'], ['Time', '10:30 AM to 11:15 AM'], ['Venue', 'North Garden Wall, Riverview Park']],
      highlights: ['Seating is available for veterans, older guests and anyone who cannot stand.', 'Tea and coffee follow in the Cedar Hall lobby at 11:15 AM.', 'A short list of local support services is available at the welcome table.'],
      note: 'Please keep quiet during the reading of names. If weather is severe, the ceremony moves to Cedar Hall and an update goes out by 8:00 AM on the day.',
      rsvp: 'Monday, November 9',
      cta: 'RSVP for the Ceremony', closing: 'Thank you for remembering with us.',
    },
    boxingDay: {
      label: 'Boxing Day / Post-Holiday Hours', desc: 'Winter crest, support coverage & year-end thanks', category: 'holidays', badge: '✧', accent: '#9f1239',
      subject: 'Boxing Day Hours and Year-End Support',
      eyebrow: 'BOXING DAY / POST-HOLIDAY HOURS', headline: 'Year-end hours and a thank-you, {{name}}',
      p1: 'After a busy month, our team is taking a short winter break. The office is closed on Boxing Day, December 26, and the support desk runs reduced hours through January 2.',
      p2: 'There is a small gift box and a hot drink at the front desk for anyone who stops by before the break. We are also collecting canned goods for the local pantry until December 23.',
      details: [['Holiday closure', 'Friday, December 26'], ['Reduced hours', 'December 27 to January 2, 10:00 AM to 3:00 PM'], ['Normal hours resume', 'Monday, January 5, 2026'], ['Urgent support line', 'Open around the clock through the break']],
      highlights: ['Use the urgent support line for anything that cannot wait until normal hours.', 'The food drive collects canned goods and unopened dry goods until December 23.', 'Gift boxes at the front desk are available while supplies last.'],
      note: 'The office and community studio are closed on December 25 and January 1. If you need to collect something before the break, email the front desk by December 23 at noon.',
      rsvp: 'No RSVP needed',
      cta: 'View Holiday Support Hours', closing: 'Thank you for everything you shared with the community this year.',
    },
  };

  /* Extra detail for every existing seasonal template: what to expect, a practical note and an RSVP date */
  const EXTRA_COPY = {
    christmas: {
      highlights: ['Doors open at 5:30 PM for warm drinks and coat check.', 'Dinner is served at 6:30 PM with vegetarian and gluten-free options.', 'Bring a wrapped ornament under $10 for the table exchange if you would like to join.'],
      note: 'Parking is on Harbor Road and the east lot. If you bring children, tell us their ages when you RSVP so the craft table has enough supplies.',
      rsvp: 'Friday, December 18',
    },
    halloween: {
      highlights: ['Costume contest judging starts at 8:00 PM in the main hall.', 'Treat bags are available at the door for kids and designated drivers.', 'The upper porch stays quiet for anyone who prefers a calmer seat.'],
      note: 'Please keep decorations and costumes respectful of younger guests. The event runs indoors if it rains and the porch stays open for fresh air.',
      rsvp: 'Monday, October 26',
    },
    newyear: {
      highlights: ['Doors and coat check open at 8:30 PM.', 'Dinner is served at 9:15 PM; the dance floor opens at 10:30 PM.', 'Midnight toast at 11:55 PM with a non-alcoholic option.'],
      note: 'The last shuttle to Harbor Station leaves at 12:45 AM. Coat check closes 30 minutes after the final toast.',
      rsvp: 'Friday, December 25',
    },
    valentine: {
      highlights: ['Doors open at 6:15 PM with a welcome drink.', 'Dinner is served at 6:45 PM; add dietary notes when you RSVP.', 'Bring a short note for the appreciation wall if you would like to.'],
      note: 'The Garden Room is step-free from Harbor Road. Seating is at small tables for two to four people; reply with your group size so we can hold one together.',
      rsvp: 'Monday, February 9',
    },
    lunar: {
      highlights: ['Doors open at 4:30 PM for tea and lantern crafts.', 'Dinner is served at 5:30 PM with vegetarian options.', 'Red envelopes for the children are handed out before the closing lion dance.'],
      note: 'Bring a dish to share if you can; the sign-up is on the RSVP page. The hall has step-free access and a quiet room beside the stage.',
      rsvp: 'Wednesday, February 11',
    },
    easter: {
      highlights: ['Egg hunt starts at 10:30 AM and is split by age group.', 'Brunch is served at 11:15 AM with vegetarian and gluten-free choices.', 'Bring a basket for the hunt; a few spare baskets are available at the gate.'],
      note: 'The garden path is gravel and may be damp. If it rains, the hunt moves to the Willow Garden pavilion and the schedule stays the same.',
      rsvp: 'Friday, March 27',
    },
    summer: {
      highlights: ['Doors open at 2:30 PM for cold drinks and shaded seating.', 'The launch talk starts at 3:15 PM; sunset photos on the terrace at 5:30 PM.', 'Bring a hat and a reusable bottle. Sunscreen is available at the welcome table.'],
      note: 'The terrace has a shaded tent and step-free access from the bay walk. Boat parking is limited, so the shuttle from Harbor Station runs every 15 minutes.',
      rsvp: 'Wednesday, June 10',
    },
    autumn: {
      highlights: ['Doors open at 5:00 PM with warm cider.', 'Dinner is served at 5:45 PM; vegetarian and gluten-free options are on the table.', 'Bring a favorite harvest recipe card for the community board if you would like to.'],
      note: 'The barn is heated and has step-free access from the east drive. Please carpool if you can; parking is on the grass and may be soft after rain.',
      rsvp: 'Friday, November 13',
    },
    school: {
      highlights: ['Check-in starts at 3:30 PM in the Campus Commons lobby.', 'A short welcome and club tour begins at 4:00 PM.', 'Pick up a supply bag and a printed map at the sign-in table.'],
      note: 'Students and families are both welcome. The tour uses stairs in one building; tell us when you RSVP if you need the step-free route.',
      rsvp: 'Tuesday, August 11',
    },
    eid: {
      highlights: ['Doors open at 5:30 PM for evening prayers and tea.', 'Dinner is served at 6:15 PM with halal and vegetarian options.', 'Bring a dish to share if you can; a sign-up is available when you RSVP.'],
      note: 'Prayer space is available in the Cedar Room from 5:30 PM. The hall has step-free access and a family room beside the dining area.',
      rsvp: 'Wednesday, March 11',
    },
    diwali: {
      highlights: ['Doors open at 5:30 PM for rangoli and lamp lighting.', 'Dinner and sweets are served at 6:30 PM with vegetarian options.', 'The firework display is at 8:00 PM in the back garden.'],
      note: 'The front steps are lit for the evening and the hall is step-free from the side entrance. Please leave pets at home because of the fireworks.',
      rsvp: 'Friday, October 30',
    },
    hanukkah: {
      highlights: ['Doors open at 5:15 PM for candle lighting at sunset.', 'Dinner is served at 6:00 PM with latkes, sufganiyot and vegetarian options.', 'Bring your own menorah if you have one; candles are provided.'],
      note: 'The Maple Room is step-free from Northstar Center’s main entrance. If you can bring a dish, add it to the sign-up on the RSVP page.',
      rsvp: 'Monday, November 30',
    },
    graduation: {
      highlights: ['Guests should arrive by 9:45 AM for seating.', 'The ceremony runs from 10:00 AM to 11:00 AM followed by group photos.', 'Lunch is served at 11:30 AM in the North Hall dining room.'],
      note: 'Each graduate can reserve up to four guest seats; extra seats open the week before if the hall is not full. The auditorium has step-free access and hearing loop coverage.',
      rsvp: 'Friday, June 5',
    },
  };
  Object.keys(EXTRA_COPY).forEach((key) => {
    if (COPY[key]) Object.assign(COPY[key], EXTRA_COPY[key]);
  });

  function buildHtml(key, neutral) {
    const c = COPY[key];
    const pal = neutral ? NEUTRAL : PALETTES[key];
    const art = neutral
      ? { banner: GM.assets.bannerWide, footer: GM.assets.footerStrip }
      : GM.seasonalAssets.get(key);
    const detailRowsData = c.rsvp ? [...c.details, ['RSVP by', c.rsvp]] : c.details;
    const detailRows = detailRowsData.map(([label, value], i) =>
      `<tr><td width="94" valign="top" style="padding:10px 12px 10px 16px; border-bottom:${i === detailRowsData.length - 1 ? '0' : `1px solid ${pal.detailLine}`}; font-size:14px; color:${pal.detailInk};"><strong style="letter-spacing:0.4px;">${label}:</strong></td><td valign="top" style="padding:10px 16px 10px 0; border-bottom:${i === detailRowsData.length - 1 ? '0' : `1px solid ${pal.detailLine}`}; font-size:14px; line-height:1.55; color:${pal.detailInk};">${value}</td></tr>`
    ).join('');
    const highlightItems = (c.highlights || []).map((item) => `<li style="margin:0 0 6px 0;">${item}</li>`).join('');
    const noteText = c.note || 'Doors open 15 minutes before the start time. Reply to this email if you need an accessibility accommodation or have a question about the venue.';
    const contactLine = c.contact ? `Questions? Reply to this email or write ${c.contact}.` : 'Questions? Reply to this email and the host team will help.';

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
          `<tr><td style="padding:0 28px 22px 28px;">` +
            `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${pal.detailBg}; border-radius:12px; border-collapse:separate;">${detailRows}</table>` +
          `</td></tr>` +
          `<tr><td style="padding:0 28px 20px 28px;">` +
            `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:${pal.accent};">WHAT TO EXPECT</div>` +
            `<ul style="margin:8px 0 0 0; padding-left:19px; font-size:14px; line-height:1.7; color:${pal.body};">${highlightItems}</ul>` +
          `</td></tr>` +
          `<tr><td style="padding:0 28px 22px 28px;">` +
            `<div style="background-color:${pal.detailBg}; border-left:4px solid ${pal.accent}; border-radius:8px; padding:12px 14px; font-size:13px; line-height:1.65; color:${pal.detailInk};"><strong>Good to know:</strong> ${noteText}</div>` +
          `</td></tr>` +
          `<tr><td align="center" style="padding:0 28px 26px 28px;">` +
            `<a href="https://example.com/rsvp" target="_blank" style="display:inline-block; background-color:${pal.accent}; color:${pal.accentText}; font-size:14px; font-weight:700; letter-spacing:0.5px; text-decoration:none; padding:13px 30px; border-radius:8px;">${c.cta} →</a>` +
          `</td></tr>` +
          `<tr><td style="padding:0 20px 18px 20px;"><img src="${art.footer}" alt="Email footer" width="560" style="width:100%; max-width:560px; border-radius:10px; display:block;"${GM.IMG_ONERROR}></td></tr>` +
          `<tr><td align="center" style="padding:0 28px 24px 28px; font-size:12px; line-height:1.65; color:${pal.muted};">${c.closing}<br />${contactLine}<br /><a href="{{unsubscribe_url}}" style="color:${pal.muted}; text-decoration:underline;">Unsubscribe</a></td></tr>` +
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
