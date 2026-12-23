/* ============================================================
   G-MAILMAN - EXPANDED TEMPLATE KIT
   Builders that turn category data into full email HTML with
   clear headers, detail tables, checklists and one action button.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const A = GM.assets || {};
  const ONERR = GM.IMG_ONERROR || '';

  const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const SERIF = "Georgia,'Times New Roman',serif";

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shell(inner, def, accent) {
    const outerBg = def.outerBg || '#ffffff';
    const cardBg = def.cardBg || '#f6f6f7';
    const border = def.cardBorder || '#e5e5e5';
    return (
      `<div style="margin:0; padding:20px 10px; background-color:${outerBg}; font-family:${SANS}; color:#171717;">` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:${cardBg}; border:1px solid ${border}; border-radius:16px; border-collapse:separate;">` +
          `<tr><td style="padding:24px 26px 24px 26px; border-top:4px solid ${accent}; border-radius:16px 16px 0 0;">${inner}</td></tr>` +
        `</table>` +
      `</div>`
    );
  }

  function eyebrowTag(text, accent, accentText) {
    return `<div style="display:inline-block; background-color:${accent}; color:${accentText}; font-size:10.5px; font-weight:700; letter-spacing:1.5px; line-height:1.35; text-transform:uppercase; padding:5px 10px; border-radius:5px;">${esc(text)}</div>`;
  }

  function header(def, accent, accentText) {
    return (
      eyebrowTag(def.eyebrow || def.label, accent, accentText) +
      `<h1 style="margin:12px 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">${esc(def.headline)}</h1>`
    );
  }

  function paragraph(text) {
    if (!text) return '';
    return `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.67; color:#404040;">${esc(text)}</p>`;
  }

  function sectionTitle(text) {
    if (!text) return '';
    return `<h2 style="margin:20px 0 8px 0; font-size:16.5px; line-height:1.3; font-weight:800; color:#171717;">${esc(text)}</h2>`;
  }

  function detailsTable(details) {
    const rows = Array.isArray(details) ? details : [];
    if (rows.length === 0) return '';
    const body = rows.map(([label, value], index) => {
      const border = index === rows.length - 1 ? '0' : '1px solid #efefef';
      return `<tr><td width="36%" valign="top" style="padding:10px 12px; border-bottom:${border}; font-size:13.5px; font-weight:700; color:#171717;">${esc(label)}</td><td valign="top" style="padding:10px 12px; border-bottom:${border}; font-size:13.5px; line-height:1.55; color:#404040;">${esc(value)}</td></tr>`;
    }).join('');
    return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; border-collapse:separate; margin:0 0 16px 0;">${body}</table>`;
  }

  function pointsBlock(title, points) {
    const items = Array.isArray(points) ? points : [];
    if (items.length === 0) return '';
    const list = items.map((point) => {
      const lead = Array.isArray(point) ? point[0] : '';
      const text = Array.isArray(point) ? point[1] : point;
      return `<li style="margin:0 0 6px 0;">${lead ? `<strong>${esc(lead)}</strong> ` : ''}${esc(text)}</li>`;
    }).join('');
    return (
      sectionTitle(title || 'What to know') +
      `<ul style="margin:0 0 16px 0; padding-left:19px; font-size:14px; line-height:1.7; color:#404040;">${list}</ul>`
    );
  }

  function noteBox(def, accent) {
    if (!def.note) return '';
    return (
      `<div style="background-color:#ffffff; border:1px solid #e5e5e5; border-left:4px solid ${accent}; border-radius:8px; padding:12px 14px; margin:0 0 16px 0; font-size:13px; line-height:1.65; color:#404040;">` +
        `<strong style="color:#171717;">${esc(def.noteTitle || 'Good to know')}:</strong> ${esc(def.note)}` +
      `</div>`
    );
  }

  function ctaBlock(def, accent, accentText) {
    if (!def.ctaLabel) return '';
    const url = esc(def.ctaUrl || 'https://example.com');
    return (
      `<div style="margin:20px 0 0 0;">` +
        `<a href="${url}" target="_blank" style="display:inline-block; background-color:${accent}; color:${accentText}; font-size:14px; font-weight:700; line-height:1.3; text-decoration:none; padding:12px 26px; border-radius:8px;">${esc(def.ctaLabel)} →</a>` +
      `</div>`
    );
  }

  function signoff(def) {
    return (
      `<div style="margin-top:20px; padding-top:12px; border-top:1px solid #e5e5e5; font-size:12px; line-height:1.65; color:#6b7280;">` +
        `${esc(def.contact || 'Questions? Reply to this email and the team will follow up.')}<br />` +
        `<a href="{{unsubscribe_url}}" style="color:#6b7280; text-decoration:underline;">Unsubscribe</a>` +
      `</div>`
    );
  }

  function statsBand(stats, accent) {
    const items = Array.isArray(stats) ? stats : [];
    if (items.length === 0) return '';
    const statCell = ([value, label], paddingStyle) => (
      `<td valign="top" align="center" style="${paddingStyle} background-color:#ffffff; border:1px solid #e5e5e5;">` +
        `<div style="width:24px; height:3px; background-color:${accent}; margin:0 auto 7px auto;"></div>` +
        `<div style="font-size:22px; line-height:1.2; font-weight:800; color:#171717;">${esc(value)}</div>` +
        `<div style="font-size:11px; line-height:1.4; color:#6b7280; margin-top:3px;">${esc(label)}</div>` +
      `</td>`
    );
    if (items.length === 4) {
      return (
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 16px 0;">` +
          `<tr>${statCell(items[0], 'width:50%; padding:12px 10px;')}${statCell(items[1], 'width:50%; padding:12px 10px;')}</tr>` +
          `<tr>${statCell(items[2], 'width:50%; padding:8px 10px 12px 10px;')}${statCell(items[3], 'width:50%; padding:8px 10px 12px 10px;')}</tr>` +
        `</table>`
      );
    }
    const width = Math.floor(100 / items.length);
    const cells = items.map((item) => statCell(item, 'padding:12px 6px;').replace('<td ', `<td width="${width}%" `)).join('');
    return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 16px 0;"><tr>${cells}</tr></table>`;
  }

  function quoteBlock(quote, accent) {
    if (!Array.isArray(quote) || !quote[0]) return '';
    return (
      `<div style="border-left:4px solid ${accent}; padding:4px 0 4px 14px; margin:0 0 16px 0;">` +
        `<p style="margin:0; font-family:${SERIF}; font-size:15px; line-height:1.65; color:#262626;">&ldquo;${esc(quote[0])}&rdquo;</p>` +
        (quote[1] ? `<div style="margin-top:5px; font-size:12px; font-weight:700; color:#6b7280;">${esc(quote[1])}</div>` : '') +
      `</div>`
    );
  }

  function cardsGrid(cards, accent) {
    const items = Array.isArray(cards) ? cards : [];
    if (items.length === 0) return '';
    const cell = ([title, text]) => (
      `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ffffff; border:1px solid #e5e5e5; border-top:3px solid ${accent}; border-radius:8px; border-collapse:separate;">` +
        `<tr><td style="padding:13px 14px;"><h3 style="margin:0 0 5px 0; font-size:14px; font-weight:800; color:#171717;">${esc(title)}</h3><p style="margin:0; font-size:12.5px; line-height:1.6; color:#525252;">${esc(text)}</p></td></tr>` +
      `</table>`
    );
    let rows = '';
    for (let i = 0; i < items.length; i += 2) {
      const pair = items.slice(i, i + 2);
      rows += `<tr>` +
        `<td valign="top" width="50%" style="padding:0 6px 10px 0;">${pair[0] ? cell(pair[0]) : ''}</td>` +
        `<td valign="top" width="50%" style="padding:0 0 10px 6px;">${pair[1] ? cell(pair[1]) : ''}</td>` +
      `</tr>`;
    }
    return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 8px 0;">${rows}</table>`;
  }

  function itemsList(items, accent) {
    const list = Array.isArray(items) ? items : [];
    if (list.length === 0) return '';
    return list.map(([title, text], index) => (
      `<div style="padding:12px 0; border-top:1px solid #e5e5e5;">` +
        `<div style="font-size:10px; font-weight:700; letter-spacing:1.4px; color:${accent};">${String(index + 1).padStart(2, '0')}</div>` +
        `<h3 style="margin:4px 0 5px 0; font-size:15.5px; line-height:1.35; font-weight:800; color:#171717;">${esc(title)}</h3>` +
        `<p style="margin:0; font-size:13.5px; line-height:1.65; color:#525252;">${esc(text)}</p>` +
      `</div>`
    )).join('') + '<div style="height:4px;"></div>';
  }

  function agendaTable(agenda, accent) {
    const list = Array.isArray(agenda) ? agenda : [];
    if (list.length === 0) return '';
    const rows = list.map(([time, title, detail], index) => {
      const border = index === list.length - 1 ? '0' : '1px solid #efefef';
      return (
        `<tr>` +
          `<td width="84" valign="top" style="padding:10px 12px; border-bottom:${border}; font-size:13px; font-weight:800; color:${accent};">${esc(time)}</td>` +
          `<td valign="top" style="padding:10px 12px; border-bottom:${border}; font-size:13.5px; color:#404040;"><strong style="color:#171717;">${esc(title)}</strong>${detail ? `<br /><span style="font-size:12.5px; line-height:1.55; color:#6b7280;">${esc(detail)}</span>` : ''}</td>` +
        `</tr>`
      );
    }).join('');
    return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; border-collapse:separate; margin:0 0 16px 0;">${rows}</table>`;
  }

  function photoCell(photo, accent, bottomGap) {
    if (!Array.isArray(photo)) return '';
    const [assetKey, caption, credit] = photo;
    const src = A[assetKey];
    if (!src) return '';
    return (
      `<div style="margin:0 0 ${bottomGap}px 0;">` +
        `<img src="${src}" alt="${esc(caption || 'Event photo')}" width="260" style="width:100%; height:auto; border-radius:8px; display:block;"${ONERR}>` +
        `<div style="font-size:11.5px; font-weight:700; color:#171717; margin-top:5px;">${esc(caption || '')}</div>` +
        `<div style="font-size:9px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:${accent}; margin-top:2px;">${esc(credit || 'Photo credit')}</div>` +
      `</div>`
    );
  }

  function galleryGrid(photos, accent) {
    const list = Array.isArray(photos) ? photos : [];
    if (list.length < 2) return '';
    const left = [list[0], list[2]].filter(Boolean).map((p, i) => photoCell(p, accent, 12)).join('');
    const right = [list[1], list[3]].filter(Boolean).map((p, i) => photoCell(p, accent, 12)).join('');
    return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 10px 0;"><tr><td valign="top" width="50%" style="padding-right:6px;">${left}</td><td valign="top" width="50%" style="padding-left:6px;">${right}</td></tr></table>`;
  }

  function buildBrief(def, accent, accentText) {
    return shell(
      header(def, accent, accentText) +
      paragraph(def.intro) +
      detailsTable(def.details) +
      pointsBlock(def.pointsTitle, def.points) +
      noteBox(def, accent) +
      ctaBlock(def, accent, accentText) +
      signoff(def),
      def, accent
    );
  }

  function buildStats(def, accent, accentText) {
    return shell(
      header(def, accent, accentText) +
      paragraph(def.intro) +
      statsBand(def.stats, accent) +
      paragraph(def.body) +
      pointsBlock(def.pointsTitle, def.points) +
      quoteBlock(def.quote, accent) +
      noteBox(def, accent) +
      ctaBlock(def, accent, accentText) +
      signoff(def),
      def, accent
    );
  }

  function buildAgenda(def, accent, accentText) {
    return shell(
      header(def, accent, accentText) +
      paragraph(def.intro) +
      detailsTable(def.details) +
      sectionTitle(def.agendaTitle || 'Run of show') +
      agendaTable(def.agenda, accent) +
      pointsBlock(def.pointsTitle, def.points) +
      noteBox(def, accent) +
      ctaBlock(def, accent, accentText) +
      signoff(def),
      def, accent
    );
  }

  function buildDigest(def, accent, accentText) {
    return shell(
      header(def, accent, accentText) +
      paragraph(def.intro) +
      itemsList(def.items, accent) +
      pointsBlock(def.pointsTitle, def.points) +
      noteBox(def, accent) +
      ctaBlock(def, accent, accentText) +
      signoff(def),
      def, accent
    );
  }

  function buildSplit(def, accent, accentText) {
    return shell(
      header(def, accent, accentText) +
      paragraph(def.intro) +
      cardsGrid(def.cards, accent) +
      detailsTable(def.details) +
      pointsBlock(def.pointsTitle, def.points) +
      noteBox(def, accent) +
      ctaBlock(def, accent, accentText) +
      signoff(def),
      def, accent
    );
  }

  function buildShowcase(def, accent, accentText) {
    const imageHtml = def.imageKey && A[def.imageKey]
      ? `<div style="margin:0 0 16px 0; text-align:center;"><img src="${A[def.imageKey]}" alt="${esc(def.imageAlt || def.label)}" width="520" style="width:100%; max-width:520px; height:auto; border-radius:10px; display:block; margin:0 auto;"${ONERR}></div>`
      : '';
    return shell(
      header(def, accent, accentText) +
      paragraph(def.intro) +
      imageHtml +
      statsBand(def.stats, accent) +
      pointsBlock(def.pointsTitle, def.points) +
      quoteBlock(def.quote, accent) +
      noteBox(def, accent) +
      ctaBlock(def, accent, accentText) +
      signoff(def),
      def, accent
    );
  }

  function buildGallery(def, accent, accentText) {
    return shell(
      header(def, accent, accentText) +
      paragraph(def.intro) +
      galleryGrid(def.photos, accent) +
      pointsBlock(def.pointsTitle || 'Photo notes', def.points) +
      noteBox(def, accent) +
      ctaBlock(def, accent, accentText) +
      signoff(def),
      def, accent
    );
  }

  function buildMemo(def, accent, accentText) {
    const paragraphList = (Array.isArray(def.paragraphs) ? def.paragraphs : []).map(paragraph).join('');
    const inner =
      `<div style="font-family:${SERIF}; font-size:21px; font-weight:700; color:#171717;">${esc(def.org || 'Northstar Office')}</div>` +
      `<div style="font-size:10px; font-weight:700; letter-spacing:1.3px; color:#6b7280; margin:4px 0 16px 0;">${esc(def.orgLine || 'INTERNAL MEMO / OPERATIONS')}</div>` +
      header(def, accent, accentText) +
      paragraph(def.intro) +
      detailsTable(def.memo || def.details) +
      paragraphList +
      pointsBlock(def.pointsTitle, def.points) +
      noteBox(def, accent) +
      ctaBlock(def, accent, accentText) +
      `<div style="margin:18px 0 0 0; padding-top:14px; border-top:1px solid #e5e5e5; font-size:13px; line-height:1.6; color:#404040;">` +
        `${esc(def.signoff || 'Thank you,')}<br /><strong style="color:#171717;">${esc(def.signer || 'Operations Team')}</strong>` +
        (def.signerRole ? `<br /><span style="font-size:12px; color:#6b7280;">${esc(def.signerRole)}</span>` : '') +
      `</div>` +
      signoff(def);
    return (
      `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:620px; margin:0 auto; background-color:#ffffff; border:1px solid #d4d4d4; border-top:4px solid ${accent}; border-radius:12px; border-collapse:separate;">` +
          `<tr><td style="padding:26px 30px 24px 30px;">${inner}</td></tr>` +
        `</table>` +
      `</div>`
    );
  }

  function build(def, accent) {
    const accentText = def.accentText || '#ffffff';
    switch (def.layout) {
      case 'stats': return buildStats(def, accent, accentText);
      case 'agenda': return buildAgenda(def, accent, accentText);
      case 'digest': return buildDigest(def, accent, accentText);
      case 'split': return buildSplit(def, accent, accentText);
      case 'showcase': return buildShowcase(def, accent, accentText);
      case 'gallery': return buildGallery(def, accent, accentText);
      case 'memo': return buildMemo(def, accent, accentText);
      default: return buildBrief(def, accent, accentText);
    }
  }

  function addAll(category, defs) {
    (Array.isArray(defs) ? defs : []).forEach((def) => {
      if (!def || !def.key) return;
      const accent = def.accent || '#CA3535';
      GM.SAMPLE_TEMPLATES[def.key] = {
        label: def.label,
        desc: def.desc,
        category: def.category || category,
        subject: def.subject,
        theme: {
          key: def.key,
          className: `tpl-${def.key}`,
          badge: def.badge || '✦',
          accent,
        },
        html: build(def, accent),
      };
    });
  }

  GM.templateKit = { addAll, build, esc };
})();
