/* ============================================================
   G-MAILMAN - MESSAGE DECORATION, PERSONALIZATION & LIVE PREVIEW
   Payload snapshot → token render → signature / brand footer /
   confidential notice / background wrap → device preview.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  const { escapeHtml, normalizeEmail } = GM;

  const SIG_MARKER = '<!--gm-signature-->';

  /* ---------- Confidential mode ---------- */
  function getConfidentialMeta() {
    if (!state.confidential.enabled) return null;
    const days = state.confidential.expiry === '1d' ? 1 : state.confidential.expiry === '1m' ? 30 : 7;
    const expires = new Date(Date.now() + days * 86400000);
    return {
      enabled: true,
      days,
      expiresAt: expires.toISOString(),
      label: expires.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
      passcode: state.confidential.passcode.trim(),
    };
  }

  function buildConfidentialBanner(meta) {
    if (!meta) return '';
    const passcodeLine = meta.passcode
      ? '<div style="font-size:12px; color:#7a3000; margin-top:4px;">A passcode was set for this message. Share it through a separate channel.</div>'
      : '';
    return (
      '<div style="margin:0 0 16px 0; padding:12px 14px; background:#FFF4CC; border:1px solid #FFB800; border-radius:8px; font-family:Arial,Helvetica,sans-serif;">' +
        '<div style="font-size:12px; font-weight:700; letter-spacing:1px; color:#7a3000;">CONFIDENTIAL MESSAGE</div>' +
        `<div style="font-size:12px; line-height:1.55; color:#5c2a00; margin-top:3px;">This message is intended only for the recipient and expires on <strong>${escapeHtml(meta.label)}</strong>. Please do not forward or share it.</div>` +
        passcodeLine +
      '</div>'
    );
  }

  /* ---------- Email background colors (Stroke and Full BG) ---------- */
  function parseCssColor(value) {
    const raw = String(value || '').trim().toLowerCase();
    if (!raw || raw === 'transparent' || raw === 'none') return null;
    if (raw === 'white') return [255, 255, 255];
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
    if (hex) {
      let h = hex[1];
      if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    const rgb = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(raw);
    if (!rgb) return null;
    if (rgb[4] !== undefined) {
      const alpha = rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : parseFloat(rgb[4]);
      if (alpha === 0) return null;
    }
    return [Math.round(Number(rgb[1])), Math.round(Number(rgb[2])), Math.round(Number(rgb[3]))];
  }

  function isNearWhiteColor(value) {
    const rgb = parseCssColor(value);
    if (!rgb) return false;
    const min = Math.min(rgb[0], rgb[1], rgb[2]);
    const max = Math.max(rgb[0], rgb[1], rgb[2]);
    return min >= 244 && (max - min) <= 6;
  }

  function firstCssColor(value) {
    const match = /(#[0-9a-f]{3,8}|rgba?\([^)]*\)|\bwhite\b)/i.exec(String(value || ''));
    return match ? match[0] : '';
  }

  function resolveEmailThemeColors(payload) {
    const source = payload || {};
    const strokeRaw = source.emailBg !== undefined ? source.emailBg : state.emailBg;
    const fullRaw = source.emailFullBg !== undefined ? source.emailFullBg : state.emailFullBg;
    const stroke = /^#[0-9a-f]{6}$/i.test(strokeRaw || '') ? strokeRaw : '#ffffff';
    const fullBg = /^#[0-9a-f]{6}$/i.test(fullRaw || '') ? fullRaw : '#ffffff';
    return {
      stroke,
      fullBg,
      hasStroke: stroke.toLowerCase() !== '#ffffff',
      hasFullBg: fullBg.toLowerCase() !== '#ffffff',
    };
  }

  function applyFullBgToHtml(html, color) {
    if (!/^#[0-9a-f]{6}$/i.test(color || '') || color.toLowerCase() === '#ffffff') return String(html || '');
    const doc = new DOMParser().parseFromString('<div id="gm-fullbg-root"></div>', 'text/html');
    const root = doc.getElementById('gm-fullbg-root');
    root.innerHTML = String(html || '');
    Array.from(root.children).forEach((node) => {
      if (!node.style) return;
      const bg = node.style.backgroundColor;
      if (bg && !isNearWhiteColor(bg) && /^(DIV|TABLE|SECTION|ARTICLE|MAIN|HEADER|FOOTER|CENTER|BLOCKQUOTE)$/.test(node.tagName)) {
        node.style.backgroundColor = color;
      }
    });
    root.querySelectorAll('*').forEach((node) => {
      if (!node.style) return;
      const bg = node.style.backgroundColor;
      if (bg && isNearWhiteColor(bg)) {
        node.style.backgroundColor = color;
        return;
      }
      const shorthand = node.style.background;
      if (!bg && shorthand && isNearWhiteColor(firstCssColor(shorthand))) {
        node.style.background = color;
      }
    });
    return root.innerHTML;
  }

  function applyEmailBackgroundToHtml(html, payload) {
    const theme = resolveEmailThemeColors(payload);
    let inner = String(html || '');
    if (!theme.hasStroke && !theme.hasFullBg) return inner;
    if (theme.hasFullBg) {
      inner = applyFullBgToHtml(inner, theme.fullBg);
      inner = `<div style="background-color:${escapeHtml(theme.fullBg)}; padding:0;">${inner}</div>`;
    }
    if (theme.hasStroke) {
      inner = `<div style="background-color:${escapeHtml(theme.stroke)}; padding:14px 10px;">${inner}</div>`;
    }
    return inner;
  }

  /* ---------- Decoration: signature, brand footer, confidential banner, background ---------- */
  function decorateTemplate(rawHtml, payload) {
    let html = String(rawHtml || '');

    if (payload.signature) {
      const signatureHtml = GM.getSignatureHtml(payload.signature);
      if (signatureHtml && !html.includes(SIG_MARKER)) {
        const bottomSigBlock = `<div style="clear:both; display:block; width:100%; margin-top:16px;">${signatureHtml}</div>`;
        if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, `${bottomSigBlock}</body>`);
        else html = `${html}${bottomSigBlock}`;
      }
    }

    const brandFooter = GM.brandKit ? GM.brandKit.getFooterHtml() : '';
    if (brandFooter && !html.includes('<!--gm-brand-footer-->')) {
      html += `<div style="clear:both; display:block; width:100%;">${brandFooter}</div>`;
    }

    if (payload.confidential) html = buildConfidentialBanner(payload.confidential) + html;

    return applyEmailBackgroundToHtml(html, payload);
  }

  /* ---------- Payload snapshot ---------- */
  function getComposerPayload() {
    return {
      subject: el.emailSubject.value.trim() || 'G-Mailman Message',
      htmlTemplate: el.richEditor.innerHTML,
      cc: GM.parseEmailList(el.ccInput ? el.ccInput.value : '').join(', '),
      bcc: GM.parseEmailList(el.bccInput ? el.bccInput.value : '').join(', '),
      signature: state.appendSignature ? state.signature : null,
      confidential: getConfidentialMeta(),
      emailBg: state.emailBg,
      emailFullBg: state.emailFullBg,
      attachments: Array.isArray(state.attachments) ? state.attachments.map((att) => ({ ...att })) : [],
    };
  }

  /* Personalize a decorated email for a recipient object (or plain name string) */
  function getComposedHtml(recipient, rawHtml = el.richEditor.innerHTML, payload = getComposerPayload()) {
    const rec = typeof recipient === 'string' ? { name: recipient } : (recipient || {});
    const outgoingAttachments = Array.isArray(payload.attachments) ? payload.attachments : null;
    const cleanRaw = String(GM.prepareOutgoingHtml ? GM.prepareOutgoingHtml(rawHtml, outgoingAttachments) : (rawHtml || ''))
      .replace(/\scontenteditable="(?:true|false)"/gi, '');
    const decorated = decorateTemplate(cleanRaw, payload);
    const ctx = GM.tokens.buildContext(rec);
    return GM.tokens.render(decorated, ctx);
  }

  /* ---------- Preview recipient resolution (email-based, duplicate-name safe) ---------- */
  function getPreviewRecipient() {
    const selected = el.previewRecipientSelect ? el.previewRecipientSelect.value : '';
    const match = state.list.find((r) => normalizeEmail(r.email) === normalizeEmail(selected));
    if (match) return match;
    if (selected) return { name: selected, email: '' };
    return { name: GM.FALLBACK_NAME, email: '' };
  }

  let previewRaf = 0;
  let lastPreviewSrcdoc = '';

  function buildPreviewSrcdoc(payloadArg, recipientArg, ctxArg) {
    const recipient = recipientArg || getPreviewRecipient();
    const payload = payloadArg || getComposerPayload();
    const ctx = ctxArg || GM.tokens.buildContext(recipient);
    const theme = resolveEmailThemeColors(payload);
    const pageBg = theme.hasStroke ? theme.stroke : (theme.hasFullBg ? theme.fullBg : '#ffffff');
    const wrapperBg = state.previewDark ? '#0b0b10' : pageBg;
    const rawPadding = state.previewDark ? '12px 10px' : '0';

    /* Raw token view keeps {{tokens}} unresolved but still applies signature & decorations */
    const templateForPreview = String(payload.htmlTemplate || '').replace(/\scontenteditable="(?:true|false)"/gi, '');
    const previewHtml = (state.previewRaw
      ? decorateTemplate(templateForPreview, payload)
      : GM.tokens.render(decorateTemplate(templateForPreview, payload), ctx)
    ).replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '');
    const attachmentsHtml = GM.buildAttachmentPreviewHtml ? GM.buildAttachmentPreviewHtml() : '';

    return (
      '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light">' +
      `<style>html,body{margin:0;} body{background:${wrapperBg}; padding:${rawPadding};} img{max-width:100%;height:auto;} video,iframe{max-width:100%;} a{color:#2563EB;} table{border-collapse:collapse;} [data-gm-attachment],[data-gm-attachment-download]{cursor:pointer;} [data-gm-attachment-mode="button"]:hover span{filter:brightness(1.12);} [data-gm-attachment-mode="card"]:hover{background-color:#eef0f3 !important;} [data-gm-attachment-download]:hover span{background-color:#171717 !important;color:#ffffff !important;} [data-gm-editor-only]{display:none !important;} [data-gm-audio-toggle]{user-select:none;}</style>` +
      `</head><body>${previewHtml}${attachmentsHtml}</body></html>`
    );
  }

  function renderPreview() {
    if (!el.emailPreviewFrame) return;
    if (previewRaf) {
      cancelAnimationFrame(previewRaf);
      previewRaf = 0;
    }
    const recipient = getPreviewRecipient();
    const payload = getComposerPayload();
    const ctx = GM.tokens.buildContext(recipient);

    el.previewRecipientLabel.textContent = recipient.name || GM.FALLBACK_NAME;
    el.previewSubjectText.textContent = state.previewRaw ? payload.subject : GM.tokens.renderSubject(payload.subject, ctx);

    if (el.previewCcLine) {
      el.previewCcLine.classList.toggle('hidden', !payload.cc);
      el.previewCcLine.textContent = payload.cc ? `Cc: ${payload.cc}` : '';
    }
    if (el.previewBccLine) {
      el.previewBccLine.classList.toggle('hidden', !payload.bcc);
      el.previewBccLine.textContent = payload.bcc ? `Bcc: ${payload.bcc}` : '';
    }

    if (el.previewBadges) {
      const imageCount = (payload.htmlTemplate.match(/<img\b/gi) || []).length;
      const hasSignature = Boolean(payload.signature && GM.getSignatureHtml(payload.signature));
      const badges = [];
      if (payload.confidential) badges.push('CONFIDENTIAL');
      if (hasSignature) badges.push('SIGNATURE');
      if (imageCount > 0) badges.push(`${imageCount} IMAGE${imageCount === 1 ? '' : 'S'}`);
      const fileCount = Array.isArray(payload.attachments) ? payload.attachments.length : 0;
      if (fileCount > 0) badges.push(`${fileCount} FILE${fileCount === 1 ? '' : 'S'}`);
      if (payload.emailBg && payload.emailBg.toLowerCase() !== '#ffffff') badges.push('STROKE');
      if (payload.emailFullBg && payload.emailFullBg.toLowerCase() !== '#ffffff') badges.push('FULL BG');
      if (state.previewRaw) badges.push('RAW TOKENS');
      if (state.previewDark) badges.push('DARK WRAPPER');
      el.previewBadges.innerHTML = badges.map((text) => `<span class="preview-badge">${escapeHtml(text)}</span>`).join('');
    }

    const srcdoc = buildPreviewSrcdoc(payload, recipient, ctx);
    if (srcdoc !== lastPreviewSrcdoc) {
      lastPreviewSrcdoc = srcdoc;
      el.emailPreviewFrame.srcdoc = srcdoc;
      if (el.previewExpandModal && !el.previewExpandModal.classList.contains('hidden') && el.previewExpandFrame) {
        el.previewExpandFrame.srcdoc = srcdoc;
      }
    }

    applyPreviewModeUI();
    if (GM.updateDraftSizeLabel) GM.updateDraftSizeLabel();
    if (GM.updateSmartHint) GM.updateSmartHint();
    if (GM.updatePreflight) GM.updatePreflight();
    if (GM.tokens) GM.tokens.updateLintUI();
  }

  /* Coalesce rapid typing into one preview update per animation frame */
  function schedulePreviewRender() {
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(() => {
      previewRaf = 0;
      renderPreview();
    });
  }

  /* ---------- Viewport / preview simulation UI ---------- */
  const VIEWPORT_LABELS = {
    desktop: 'Gmail Desktop (600px reading pane)',
    phone: 'Gmail Mobile (375px viewport)',
  };

  function applyPreviewModeUI() {
    const viewport = state.viewport === 'phone' ? 'phone' : 'desktop';

    if (el.composeGrid) el.composeGrid.classList.toggle('is-phone', viewport === 'phone');
    if (el.previewStage) el.previewStage.dataset.device = viewport;
    if (el.composerCard) el.composerCard.dataset.viewport = viewport;
    if (el.previewCard) el.previewCard.dataset.device = viewport;
    if (el.editorCanvasWrap) el.editorCanvasWrap.dataset.viewport = viewport;
    const editorLabel = document.getElementById('editor-device-label');
    if (editorLabel) {
      editorLabel.textContent = viewport === 'phone'
        ? 'EDITOR: PHONE PAPER 375PX'
        : 'EDITOR: DESKTOP PAPER 600PX';
    }

    el.viewportBtns.forEach((btn) => {
      const on = btn.dataset.setViewport === viewport;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    document.querySelectorAll('[data-preview-raw]').forEach((btn) => {
      const on = (btn.dataset.previewRaw === '1') === Boolean(state.previewRaw);
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    document.querySelectorAll('[data-preview-client]').forEach((btn) => {
      const on = (btn.dataset.previewClient === 'dark') === Boolean(state.previewDark);
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    if (el.previewDeviceLabel) el.previewDeviceLabel.textContent = VIEWPORT_LABELS[viewport];
    if (el.previewModeNote) {
      const tokensMode = state.previewRaw ? 'Raw tokens' : 'Resolved preview';
      const clientMode = state.previewDark ? 'Dark wrapper' : 'Light wrapper';
      el.previewModeNote.textContent = `${tokensMode} / ${clientMode} / ${viewport === 'phone' ? 'Phone 375px' : 'Desktop 600px'}`;
    }
  }

  function setViewport(viewport) {
    state.viewport = viewport === 'phone' ? 'phone' : 'desktop';
    GM.savePrefs();
    applyPreviewModeUI();
    if (GM.showToast && state.tutorActive !== true) {
      GM.showToast(
        state.viewport === 'phone'
          ? 'Phone view enabled. Editor and preview use a 375px Gmail viewport.'
          : 'Desktop view enabled. Editor and preview use a 600px Gmail reading pane.',
        'info'
      );
    }
  }

  function initMessage() {
    const boundPreviewDocs = new WeakSet();
    const hydratePreview = (frame) => {
      if (!frame) return;
      let doc = null;
      try { doc = frame.contentDocument; } catch { return; }
      if (doc && GM.hydrateAttachmentMedia) GM.hydrateAttachmentMedia(doc, true);
    };
    const bindPreviewAttachmentDownloads = (frame) => {
      if (!frame) return;
      let doc = null;
      try { doc = frame.contentDocument; } catch { return; }
      if (!doc) return;
      hydratePreview(frame);
      if (boundPreviewDocs.has(doc)) return;
      boundPreviewDocs.add(doc);
      doc.addEventListener('click', (event) => {
        const target = event.target && event.target.closest ? event.target : null;
        if (!target) return;
        const audioToggle = target.closest('[data-gm-audio-toggle]');
        if (audioToggle) {
          event.preventDefault();
          event.stopPropagation();
          if (GM.toggleAttachmentAudio) GM.toggleAttachmentAudio(audioToggle.getAttribute('data-gm-audio-toggle'));
          return;
        }
        if (target.closest('video, audio, iframe')) return;
        const downloadHit = target.closest('[data-gm-attachment-download]');
        if (downloadHit) {
          event.preventDefault();
          event.stopPropagation();
          if (GM.downloadAttachment) GM.downloadAttachment(downloadHit.getAttribute('data-gm-attachment-download'));
          return;
        }
        const hit = target.closest('[data-gm-attachment]');
        if (!hit) return;
        const mode = hit.getAttribute('data-gm-attachment-mode') || 'card';
        if (mode !== 'button' && mode !== 'card') return;
        event.preventDefault();
        event.stopPropagation();
        const id = hit.getAttribute('data-gm-attachment');
        if (GM.downloadAttachment) GM.downloadAttachment(id);
      });
    };
    el.emailPreviewFrame?.addEventListener('load', () => bindPreviewAttachmentDownloads(el.emailPreviewFrame));
    el.previewExpandFrame?.addEventListener('load', () => bindPreviewAttachmentDownloads(el.previewExpandFrame));

    el.viewportBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.setViewport === state.viewport) return;
        setViewport(btn.dataset.setViewport);
      });
    });

    document.querySelectorAll('[data-preview-raw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.previewRaw = btn.dataset.previewRaw === '1';
        GM.savePrefs();
        renderPreview();
      });
    });

    document.querySelectorAll('[data-preview-client]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.previewDark = btn.dataset.previewClient === 'dark';
        GM.savePrefs();
        renderPreview();
      });
    });

    const openExpand = () => {
      if (!el.previewExpandModal || !el.previewExpandFrame) return;
      el.previewExpandFrame.srcdoc = buildPreviewSrcdoc();
      el.previewExpandModal.classList.remove('hidden');
    };
    const closeExpand = () => el.previewExpandModal?.classList.add('hidden');
    el.previewExpandBtn?.addEventListener('click', openExpand);
    el.closePreviewExpandModal?.addEventListener('click', closeExpand);
    el.donePreviewExpandModal?.addEventListener('click', closeExpand);
    el.previewExpandModal?.addEventListener('click', (e) => { if (e.target === el.previewExpandModal) closeExpand(); });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.previewExpandModal && !el.previewExpandModal.classList.contains('hidden')) closeExpand();
    });

    el.previewRecipientSelect.addEventListener('change', renderPreview);
    el.emailSubject.addEventListener('input', schedulePreviewRender);
    el.sendTargetMode.addEventListener('change', () => GM.updateRecipientToLabel());
  }

  Object.assign(GM, {
    getConfidentialMeta,
    buildConfidentialBanner,
    decorateTemplate,
    getComposerPayload,
    getComposedHtml,
    getPreviewRecipient,
    resolveEmailThemeColors,
    isNearWhiteColor,
    applyFullBgToHtml,
    applyEmailBackgroundToHtml,
    buildPreviewSrcdoc,
    renderPreview,
    schedulePreviewRender,
    applyPreviewModeUI,
    setViewport,
    initMessage,
  });
})();
