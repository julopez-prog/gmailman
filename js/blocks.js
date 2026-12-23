/* ============================================================
   G-MAILMAN - CONTENT BLOCKS, BRAND KIT, CONTRAST CHECK,
   INSPECT / CLEAN PASTED HTML & ALT-TEXT AUDIT
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const K = GM.STORAGE_KEYS;
  const { escapeHtml } = GM;

  /* ============================================================
     BRAND KIT
     ============================================================ */
  const BK_KEY = K.BRAND_KIT || 'gmailman_brandkit_v1';
  let brandState = loadBrand();
  let contrastCache = null;
  let contrastShown = false;

  function loadBrand() {
    const saved = GM.readJsonStorage(BK_KEY, null);
    return saved && typeof saved === 'object' ? { ...GM.DEFAULT_BRAND_KIT, ...saved } : { ...GM.DEFAULT_BRAND_KIT };
  }

  function getBrand() {
    return { ...GM.DEFAULT_BRAND_KIT, ...brandState };
  }

  function saveBrand(patch) {
    brandState = { ...getBrand(), ...(patch || {}) };
    GM.writeJsonStorage(BK_KEY, brandState);
    contrastCache = null;
    renderBrandKitForm();
    renderContrast();
    renderBrandStatus();
  }

  function resetBrand() {
    brandState = { ...GM.DEFAULT_BRAND_KIT };
    GM.writeJsonStorage(BK_KEY, brandState);
    contrastCache = null;
    renderBrandKitForm();
    renderContrast();
    renderBrandStatus();
  }

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function luminance(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0;
    const f = (v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(rgb.r) + 0.7152 * f(rgb.g) + 0.0722 * f(rgb.b);
  }

  function contrastRatio(a, b) {
    const la = luminance(a);
    const lb = luminance(b);
    const hi = Math.max(la, lb);
    const lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  function bestOn(hex) {
    return contrastRatio('#ffffff', hex) >= contrastRatio('#111111', hex) ? '#ffffff' : '#111111';
  }

  function computeContrast(bk = getBrand()) {
    const pairs = [
      { label: 'Body text on email background', fg: bk.ink, bg: bk.bg },
      { label: 'Muted text on email background', fg: bk.muted, bg: bk.bg },
      { label: 'Button label on accent', fg: bestOn(bk.accent), bg: bk.accent, note: `auto label ${bestOn(bk.accent)}` },
      { label: 'Accent color on email background', fg: bk.accent, bg: bk.bg },
    ];
    return pairs.map((p) => {
      const ratio = contrastRatio(p.fg, p.bg);
      return {
        ...p,
        ratio,
        aa: ratio >= 4.5,
        aaLarge: ratio >= 3,
        aaa: ratio >= 7,
      };
    });
  }

  function renderContrast() {
    const box = GM.el && GM.el.contrastResults;
    if (!box) return;
    contrastCache = computeContrast();
    if (!contrastShown) {
      box.classList.add('hidden');
      return;
    }
    const rows = contrastCache;
    box.classList.remove('hidden');
    box.innerHTML =
      `<div class="contrast-list">` +
        rows.map((r) => {
          const badge = r.aa ? 'AA PASS' : r.aaLarge ? 'AA LARGE' : 'FAIL';
          const cls = r.aa ? 'ok' : r.aaLarge ? 'warn' : 'err';
          return (
            `<div class="contrast-row">` +
              `<span class="contrast-swatch" style="background:${escapeHtml(r.bg)}; color:${escapeHtml(r.fg)};">Aa</span>` +
              `<div class="contrast-meta"><strong>${escapeHtml(r.label)}</strong><span class="mono">${escapeHtml(r.fg)} on ${escapeHtml(r.bg)} / ${r.ratio.toFixed(2)}:1${r.note ? ` / ${escapeHtml(r.note)}` : ''}</span></div>` +
              `<span class="contrast-badge contrast-badge--${cls}">${badge}${r.aaa ? ' + AAA' : ''}</span>` +
            `</div>`
          );
        }).join('') +
      `</div>` +
      `<p class="muted text-xs">Contrast targets: AA 4.5:1 for normal text, 3:1 for large text/UI, AAA 7:1. Values below AA are flagged. Dark email clients may invert or dim low-contrast colors further.</p>`;
  }

  function renderBrandStatus() {
    const elStatus = GM.el && GM.el.brandStatus;
    if (!elStatus) return;
    const bk = getBrand();
    elStatus.textContent = `ACCENT ${bk.accent.toUpperCase()} / BG ${bk.bg.toUpperCase()} / FOOTER ${bk.appendFooter ? 'ON' : 'OFF'}`;
  }

  function renderBrandKitForm() {
    const e = GM.el;
    if (!e || !e.bkAccent) return;
    const bk = getBrand();
    e.bkAccent.value = /^#[0-9a-f]{6}$/i.test(bk.accent) ? bk.accent : '#CA3535';
    e.bkBg.value = /^#[0-9a-f]{6}$/i.test(bk.bg) ? bk.bg : '#ffffff';
    e.bkInk.value = /^#[0-9a-f]{6}$/i.test(bk.ink) ? bk.ink : '#171717';
    e.bkMuted.value = /^#[0-9a-f]{6}$/i.test(bk.muted) ? bk.muted : '#525252';
    e.bkFont.value = bk.font;
    e.bkLogoUrl.value = bk.logoUrl || '';
    e.bkSenderName.value = bk.senderName || '';
    e.bkUnsubEmail.value = bk.unsubscribeEmail || '';
    e.bkFooterText.value = bk.footerText || '';
    e.bkAppendFooter.checked = Boolean(bk.appendFooter);
    renderBrandStatus();
    renderContrast();
  }

  /* Brand footer appended to every outgoing email when enabled */
  function getFooterHtml() {
    const bk = getBrand();
    if (!bk.appendFooter) return '';
    const logo = bk.logoUrl
      ? `<div style="margin-bottom:8px;"><img src="${escapeHtml(GM.resolveImageSource(bk.logoUrl))}" alt="${escapeHtml((bk.senderName || 'Brand') + ' logo')}" height="32" style="height:32px; width:auto; display:inline-block;"></div>`
      : '';
    return (
      '<!--gm-brand-footer-->' +
      `<div style="margin-top:18px; padding-top:12px; border-top:1px solid #e5e5e5; text-align:center; font-family:${escapeHtml(bk.font)}; font-size:12px; line-height:1.6; color:${escapeHtml(bk.muted)};">` +
        logo +
        `<div>${escapeHtml(bk.footerText || '')}</div>` +
        `<div style="margin-top:6px;"><a href="{{unsubscribe_url}}" style="color:${escapeHtml(bk.accent)}; text-decoration:underline;">Unsubscribe</a></div>` +
      `</div>`
    );
  }

  /* ============================================================
     CONTENT BLOCKS
     ============================================================ */
  const BLOCKS = [
    {
      id: 'calloutInfo', label: 'Info Callout', desc: 'Soft accent callout box',
      html(bk) {
        return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:14px 0; background-color:#f4f6fa; border-left:4px solid ${bk.accent}; border-radius:8px;"><tr><td style="padding:14px 16px; font-family:${bk.font}; font-size:14px; line-height:1.6; color:${bk.ink};"><strong>Good to know:</strong> Add your key note, detail, or reminder here.</td></tr></table><p><br></p>`;
      },
    },
    {
      id: 'calloutWarn', label: 'Warning Callout', desc: 'Reminder / deadline callout',
      html(bk) {
        return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:14px 0; background-color:#fff6e5; border-left:4px solid #ffb800; border-radius:8px;"><tr><td style="padding:14px 16px; font-family:${bk.font}; font-size:14px; line-height:1.6; color:#3d2a00;"><strong>Important:</strong> Add the deadline, requirement, or reminder here.</td></tr></table><p><br></p>`;
      },
    },
    {
      id: 'divider', label: 'Divider', desc: 'Horizontal rule between sections',
      html() {
        return '<hr style="border:0; border-top:1px solid #e5e5e5; margin:20px 0;" />';
      },
    },
    {
      id: 'spacer', label: 'Spacer', desc: '24px vertical breathing room',
      html() {
        return '<div style="height:24px; line-height:24px; font-size:1px;">&nbsp;</div>';
      },
    },
    {
      id: 'disclaimer', label: 'Disclaimer + Unsubscribe', desc: 'Footer note with opt-out link',
      html(bk) {
        return `<div style="margin:18px 0 0 0; padding-top:12px; border-top:1px solid #e5e5e5; font-family:${bk.font}; font-size:12px; line-height:1.6; color:${bk.muted}; text-align:center;">You are receiving this email because you are subscribed to our updates. <a href="{{unsubscribe_url}}" style="color:${bk.accent}; text-decoration:underline;">Unsubscribe</a></div><p><br></p>`;
      },
    },
    {
      id: 'social', label: 'Social / QR Row', desc: 'Website, social links & QR placeholder',
      html(bk) {
        const link = (label, url) => `<a href="${url}" target="_blank" style="display:inline-block; margin:0 6px 8px 6px; padding:8px 14px; background-color:#ffffff; border:1px solid #e0e0e0; border-radius:999px; font-family:${bk.font}; font-size:12px; font-weight:700; color:${bk.ink}; text-decoration:none;">${label}</a>`;
        return `<div style="margin:14px 0; text-align:center;">${link('Website', 'https://example.com')}${link('Instagram', 'https://instagram.com')}${link('LinkedIn', 'https://linkedin.com')}${link('Facebook', 'https://facebook.com')}<div style="margin-top:6px; font-family:${bk.font}; font-size:11px; color:${bk.muted};">QR code placeholder. Add your QR image with + Image.</div></div><p><br></p>`;
      },
    },
    {
      id: 'speaker', label: 'Speaker Card', desc: 'Photo + name + session card',
      html(bk) {
        return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:14px 0; background-color:#ffffff; border:1px solid #e5e5e5; border-radius:12px;"><tr><td width="96" valign="top" style="padding:16px 0 16px 16px;"><div style="width:72px; height:72px; border-radius:50%; background-color:${bk.accent}; color:#ffffff; font-family:${bk.font}; font-size:24px; font-weight:800; text-align:center; line-height:72px;">AB</div></td><td valign="top" style="padding:16px; font-family:${bk.font};"><div style="font-size:11px; font-weight:700; letter-spacing:1.6px; color:${bk.accent};">FEATURED SPEAKER</div><div style="font-size:17px; font-weight:800; color:${bk.ink}; margin-top:4px;">Speaker Name</div><div style="font-size:13px; color:${bk.muted}; margin-top:2px;">Role, Organization</div><div style="font-size:13px; line-height:1.55; color:${bk.ink}; margin-top:8px;">Session title and a one-line description of the talk.</div></td></tr></table><p><br></p>`;
      },
    },
  ];

  function renderBlockGrids() {
    const tpl = (b) => `<button type="button" class="block-choice" data-block="${b.id}"><span class="block-choice-mark" aria-hidden="true">+</span><span class="block-choice-copy"><strong>${escapeHtml(b.label)}</strong><span>${escapeHtml(b.desc)}</span></span></button>`;
    if (GM.el && GM.el.blockGrid) GM.el.blockGrid.innerHTML = BLOCKS.map(tpl).join('');
    if (GM.el && GM.el.popoverBlockGrid) GM.el.popoverBlockGrid.innerHTML = BLOCKS.map(tpl).join('');
  }

  function insertBlock(id) {
    const block = BLOCKS.find((b) => b.id === id);
    if (!block || !GM.insertHtmlAtCaret) return;
    GM.insertHtmlAtCaret(block.html(getBrand()));
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    if (GM.closeAllPopovers) GM.closeAllPopovers();
    if (GM.showToast) GM.showToast(`${block.label} block inserted.`, 'success');
  }

  /* ============================================================
     INSPECT / CLEAN PASTED HTML + ALT-TEXT AUDIT
     ============================================================ */
  function getEditorImages() {
    const doc = new DOMParser().parseFromString(GM.el.richEditor.innerHTML, 'text/html');
    return Array.from(doc.querySelectorAll('img')).map((img) => ({
      src: img.getAttribute('src') || '',
      alt: img.getAttribute('alt') || '',
    }));
  }

  function isWeakAlt(alt) {
    const a = String(alt || '').trim().toLowerCase();
    if (a.length < 3) return true;
    return ['image', 'img', 'photo', 'picture', 'graphic', 'banner', 'image here'].includes(a) || /\.(png|jpe?g|gif|webp|svg)$/i.test(a);
  }

  function getAltAudit() {
    const images = getEditorImages();
    const missing = images.filter((img) => isWeakAlt(img.alt));
    return { total: images.length, missing };
  }

  function inspectEditorHtml() {
    const html = GM.el.richEditor.innerHTML;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const images = Array.from(doc.querySelectorAll('img'));
    const audit = getAltAudit();
    const tokenCheck = GM.tokens.countUnknown(`${html}\n${GM.el.emailSubject.value}`);
    const text = doc.body.textContent || '';
    const bloat = {
      mso: /mso-|urn:schemas-microsoft-com/i.test(html),
      word: /class="?Mso|<!--\[if gte mso/i.test(html),
      fonts: doc.querySelectorAll('font').length,
      emptySpans: Array.from(doc.querySelectorAll('span')).filter((s) => !s.textContent.trim() && !s.querySelector('img')).length,
      tables: doc.querySelectorAll('table').length,
    };
    const risky = [];
    if (/<script/i.test(html)) risky.push('script tag');
    if (/<iframe/i.test(html)) risky.push('iframe tag');
    if (/<form/i.test(html)) risky.push('form tag');
    if (/\son[a-z]+\s*=/i.test(html)) risky.push('inline event handler');
    if (/javascript:/i.test(html)) risky.push('javascript: URL');
    if (/position\s*:\s*fixed/i.test(html)) risky.push('position:fixed style');

    const row = (label, value) => `<div class="inspect-row"><span>${label}</span><strong>${value}</strong></div>`;
    const body = GM.el.inspectBody;
    if (!body) return;

    body.innerHTML =
      `<div class="inspect-stats">` +
        row('Characters', text.length.toLocaleString()) +
        row('Words', (text.trim() ? text.trim().split(/\s+/).length : 0).toLocaleString()) +
        row('Tables kept', bloat.tables) +
        row('Inline images', images.length) +
        row('Images missing/weak alt', `<span class="${audit.missing.length ? 'txt-warn' : 'txt-ok'}">${audit.missing.length} of ${audit.total}</span>`) +
        row('Unknown tokens', `<span class="${tokenCheck.total ? 'txt-err' : 'txt-ok'}">${tokenCheck.total}</span>`) +
        row('Word / Docs bloat detected', bloat.mso || bloat.word ? '<span class="txt-warn">Yes</span>' : '<span class="txt-ok">No</span>') +
        row('Legacy &lt;font&gt; tags / empty spans', `${bloat.fonts} / ${bloat.emptySpans}`) +
      `</div>` +
      (risky.length
        ? `<div class="inspect-alert inspect-alert--err"><strong>Risky markup found:</strong> ${escapeHtml(risky.join(', '))}. Run “Clean pasted HTML” before sending.</div>`
        : `<div class="inspect-alert inspect-alert--ok">No risky scripts, iframes, forms, event handlers or fixed-position styles detected.</div>`) +
      (audit.missing.length
        ? `<div class="inspect-section"><div class="inspect-section-head"><h4>Alt-text audit</h4><button type="button" class="btn btn-outline btn-sm" id="alt-fix-all-btn">ADD DEFAULT ALT TEXT</button></div><ul class="inspect-alt-list">` +
            audit.missing.map((img) => {
              const src = img.src.startsWith('data:') ? 'Embedded image (data URI)' : img.src.slice(0, 70);
              return `<li><span class="inspect-alt-src mono">${escapeHtml(src)} (alt: “${escapeHtml(img.alt || 'empty')}”)</span></li>`;
            }).join('') +
          `</ul><p class="muted text-xs">Images with missing or generic alt text can be blocked or unreadable in Outlook and screen readers. Add descriptive alt text for each image.</p></div>`
        : `<div class="inspect-alert inspect-alert--ok">Alt-text audit passed. Every image has descriptive alt text.</div>`) +
      `<p class="muted text-xs">“Clean pasted HTML” removes Word/Docs bloat (<code>mso-*</code> styles, legacy fonts, empty spans, comments) while keeping tables, images, links, and your signature markers.</p>`;

    GM.el.inspectModal?.classList.remove('hidden');
  }

  /* Clean Word/Docs bloat + risky markup while keeping layout & images */
  function cleanPastedHtml() {
    const html = GM.el.richEditor.innerHTML;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    let changes = 0;

    doc.querySelectorAll('script, style, meta, link, iframe, object, embed, form, base').forEach((n) => { n.remove(); changes++; });

    /* Remove non-signature comments */
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT);
    const comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach((c) => { if (!c.nodeValue.includes('gm-signature') && !c.nodeValue.includes('gm-brand-footer')) { c.remove(); changes++; } });

    /* Legacy font tags → unwrap */
    doc.querySelectorAll('font').forEach((f) => { f.replaceWith(...Array.from(f.childNodes)); changes++; });

    /* Remove Word/Office tags like <o:p> */
    doc.querySelectorAll('*').forEach((node) => {
      const tag = node.tagName.toLowerCase();
      if (tag.includes(':') || tag.startsWith('v:') || tag.startsWith('w:')) { node.remove(); changes++; }
    });

    doc.querySelectorAll('*').forEach((node) => {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const value = attr.value;
        if (name.startsWith('on') || name.startsWith('data-') || name === 'class' || name === 'id' || name === 'lang' || name === 'xmlns' || name.startsWith('xmlns:')) {
          node.removeAttribute(attr.name);
          changes++;
        } else if ((name === 'href' || name === 'src') && /^\s*(javascript|vbscript|data:text\/html)/i.test(value)) {
          node.removeAttribute(attr.name);
          changes++;
        } else if (name === 'style') {
          const cleaned = value
            .split(';')
            .map((s) => s.trim())
            .filter((s) => s && !/^mso-/i.test(s) && !/^(position\s*:\s*fixed|behavior\s*:)/i.test(s))
            .join('; ');
          if (cleaned !== value) { changes++; if (cleaned) node.setAttribute('style', cleaned); else node.removeAttribute('style'); }
        }
      });
    });

    /* Unwrap empty inline spans */
    doc.querySelectorAll('span').forEach((span) => {
      if (!span.textContent.trim() && !span.querySelector('img') && !(span.getAttribute('style') || '').trim()) {
        span.remove();
        changes++;
      }
    });

    GM.el.richEditor.innerHTML = doc.body.innerHTML;
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    if (GM.renderPreview) GM.renderPreview();
    if (GM.showToast) GM.showToast(`Cleaned pasted HTML. ${changes} bloated or risky item(s) fixed.`, 'success');
    inspectEditorHtml();
  }

  function fixAllAltText() {
    const imgs = Array.from(GM.el.richEditor.querySelectorAll('img'));
    let fixed = 0;
    imgs.forEach((img, i) => {
      const alt = img.getAttribute('alt') || '';
      if (!isWeakAlt(alt)) return;
      const src = img.getAttribute('src') || '';
      let next = `Email image ${i + 1}`;
      if (/banner|hero|header/i.test(`${alt} ${src.slice(0, 120)}`)) next = 'Email banner';
      else if (/footer/i.test(`${alt} ${src.slice(0, 120)}`)) next = 'Email footer';
      else if (/logo/i.test(`${alt} ${src.slice(0, 120)}`)) next = 'Organization logo';
      img.setAttribute('alt', next);
      fixed++;
    });
    if (fixed === 0) {
      GM.showToast('All images already have descriptive alt text.', 'info');
      return;
    }
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    if (GM.renderPreview) GM.renderPreview();
    GM.showToast(`Added default alt text to ${fixed} image(s). Edit them for better descriptions.`, 'success');
    inspectEditorHtml();
  }

  /* ============================================================
     EVENT WIRING
     ============================================================ */
  function initBlocks() {
    renderBlockGrids();
    renderBrandKitForm();

    /* Block insertion from both the card grid and toolbar popover */
    [GM.el.blockGrid, GM.el.popoverBlockGrid].forEach((grid) => {
      if (!grid) return;
      grid.addEventListener('mousedown', (e) => {
        const btn = e.target.closest('[data-block]');
        if (!btn) return;
        e.preventDefault();
        insertBlock(btn.dataset.block);
      });
      grid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-block]');
        if (btn && e.detail === 0) insertBlock(btn.dataset.block); /* keyboard activation */
      });
    });

    /* Brand kit inputs */
    const e = GM.el;
    const bindLive = (input, key, isColor) => {
      if (!input) return;
      input.addEventListener('input', () => {
        brandState[key] = isColor ? input.value : input.value;
        contrastCache = null;
        renderContrast();
        renderBrandStatus();
      });
    };
    bindLive(e.bkAccent, 'accent', true);
    bindLive(e.bkBg, 'bg', true);
    bindLive(e.bkInk, 'ink', true);
    bindLive(e.bkMuted, 'muted', true);
    bindLive(e.bkFont, 'font');
    bindLive(e.bkLogoUrl, 'logoUrl');
    bindLive(e.bkSenderName, 'senderName');
    bindLive(e.bkUnsubEmail, 'unsubscribeEmail');
    bindLive(e.bkFooterText, 'footerText');
    e.bkAppendFooter?.addEventListener('change', () => {
      brandState.appendFooter = e.bkAppendFooter.checked;
      renderBrandStatus();
      if (GM.renderPreview) GM.renderPreview();
    });

    e.bkSaveBtn?.addEventListener('click', () => {
      saveBrand({});
      if (GM.renderPreview) GM.renderPreview();
      if (GM.tokens) GM.tokens.updateLintUI();
      GM.showToast('Brand kit saved to this browser.', 'success');
    });

    e.bkResetBtn?.addEventListener('click', () => {
      resetBrand();
      if (GM.renderPreview) GM.renderPreview();
      GM.showToast('Brand kit reset to G-Mailman defaults.', 'info');
    });

    e.bkContrastBtn?.addEventListener('click', () => {
      contrastShown = true;
      renderContrast();
      const rows = contrastCache || [];
      const fails = rows.filter((r) => !r.aa && !r.aaLarge).length;
      GM.showToast(fails ? `${fails} color pair(s) fail contrast. Check the results below.` : 'Contrast check complete. Results updated.', fails ? 'warning' : 'success');
    });

    e.bkApplyBtn?.addEventListener('click', () => {
      const bk = getBrand();
      if (GM.applyEmailFullBackground) GM.applyEmailFullBackground(bk.bg);
      else if (GM.applyEmailBackground) GM.applyEmailBackground(bk.bg);
      saveBrand({});
      if (GM.renderPreview) GM.renderPreview();
      GM.showToast('Brand full background applied to the email canvas.', 'success');
    });

    /* Inspect / clean pasted HTML */
    e.inspectHtmlBtn?.addEventListener('click', inspectEditorHtml);
    e.closeInspectModal?.addEventListener('click', () => e.inspectModal?.classList.add('hidden'));
    e.doneInspectModal?.addEventListener('click', () => e.inspectModal?.classList.add('hidden'));
    e.inspectModal?.addEventListener('click', (ev) => { if (ev.target === e.inspectModal) e.inspectModal.classList.add('hidden'); });
    e.cleanHtmlBtn?.addEventListener('click', cleanPastedHtml);
    e.inspectBody?.addEventListener('click', (ev) => {
      if (ev.target.closest('#alt-fix-all-btn')) fixAllAltText();
    });
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && e.inspectModal && !e.inspectModal.classList.contains('hidden')) e.inspectModal.classList.add('hidden');
    });

    /* Toolbar quick buttons for divider / spacer & blocks popover */
    document.querySelectorAll('[data-quick-block]').forEach((btn) => {
      btn.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        insertBlock(btn.dataset.quickBlock);
      });
      btn.addEventListener('click', (ev) => {
        if (ev.detail === 0) insertBlock(btn.dataset.quickBlock);
      });
    });
  }

  GM.brandKit = {
    get: getBrand,
    save: saveBrand,
    reset: resetBrand,
    getFooterHtml,
    computeContrast,
    renderBrandKitForm,
    renderContrast,
    renderBrandStatus,
  };

  Object.assign(GM, {
    BLOCKS,
    initBlocks,
    inspectEditorHtml,
    cleanPastedHtml,
    getAltAudit,
  });
})();
