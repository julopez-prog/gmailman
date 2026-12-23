/* ============================================================
   G-MAILMAN - DESIGN STUDIO
   Themed template gallery / filters / layouts / custom signatures
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  const { escapeHtml } = GM;

  const SIG_MARKER = '<!--gm-signature-->';
  const CATEGORY_ORDER = { events: 0, community: 1, org: 2, business: 3, holidays: 4, seasons: 5 };

  /* ---------- Templates gallery ---------- */
  function builtInEntries() {
    return Object.entries(GM.SAMPLE_TEMPLATES)
      .map(([key, tpl]) => ({ key, tpl, category: tpl.category || 'business', order: CATEGORY_ORDER[tpl.category || 'business'] ?? 9 }))
      .sort((a, b) => a.order - b.order);
  }

  function cardMarkup({ key, label, desc, theme, active, deletable, deleteId }) {
    const themeClass = theme && theme.className ? theme.className : 'tpl-saved';
    const badge = (theme && theme.badge) || '★';
    const accent = (theme && theme.accent) || '#f5b050';
    return (
      `<button type="button" class="template-choice tpl-themed ${escapeHtml(themeClass)}${active ? ' active' : ''}" data-template="${escapeHtml(key)}" aria-pressed="${active ? 'true' : 'false'}" style="--tpl-accent:${escapeHtml(accent)};">` +
        `<span class="tpl-badge" aria-hidden="true">${escapeHtml(badge)}</span>` +
        `<span class="tpl-check" aria-hidden="true">✓</span>` +
        `<span class="tpl-copy">` +
          `<span class="template-title">${escapeHtml(label)}</span>` +
          `<span class="template-desc">${escapeHtml(desc || '')}</span>` +
        `</span>` +
      `</button>` +
      (deletable ? `<button type="button" class="template-delete" data-delete-template="${escapeHtml(deleteId)}" title="Delete saved template" aria-label="Delete ${escapeHtml(label || 'template')}">&times;</button>` : '')
    );
  }

  function updateFilterCounts(counts) {
    el.templateFilters.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.filter === state.templateFilter);
      const badge = pill.querySelector('.tf-count');
      if (badge) badge.textContent = counts[pill.dataset.filter] ?? 0;
      pill.setAttribute('aria-pressed', pill.dataset.filter === state.templateFilter ? 'true' : 'false');
    });
  }

  function updateStudioSummary() {
    let label = '';
    if (state.activeTemplate) {
      const tpl = GM.getTemplateByKey(state.activeTemplate);
      if (tpl) label = tpl.label || tpl.id;
      else if (String(state.activeTemplate).startsWith('layout:')) {
        const layout = GM.LAYOUT_PRESETS[String(state.activeTemplate).slice(7)];
        if (layout) label = `${layout.label} (layout)`;
      }
    }
    if (el.studioSummary) {
      if (label) {
        el.studioSummary.textContent = `${label.toUpperCase()} / ${Object.keys(GM.SAMPLE_TEMPLATES).length} TEMPLATES`;
        el.studioSummary.classList.add('is-ok');
      } else {
        el.studioSummary.textContent = 'NO TEMPLATE SELECTED';
        el.studioSummary.classList.remove('is-ok');
      }
    }
    if (el.wsSubStudio) {
      el.wsSubStudio.textContent = label || 'No template selected';
    }
  }

  function revealStudioEditBar(label) {
    if (!el.studioEditBar) return;
    if (el.studioEditLabel) el.studioEditLabel.textContent = label ? `${label} loaded.` : 'Template loaded.';
    el.studioEditBar.classList.remove('hidden');
  }

  function renderTemplateChoices() {
    if (!el.templateCards) return;
    updateStudioSummary();

    const all = builtInEntries();
    const savedCount = state.customTemplates.length;
    const counts = { all: all.length + savedCount, saved: savedCount };
    all.forEach((entry) => {
      counts[entry.category] = (counts[entry.category] || 0) + 1;
    });
    updateFilterCounts(counts);

    const filter = state.templateFilter || 'all';
    const visible = filter === 'saved' ? [] : (filter === 'all' ? all : all.filter((e) => e.category === filter));

    el.templateCards.innerHTML = visible
      .map(({ key, tpl }) => cardMarkup({
        key,
        label: tpl.label || key,
        desc: tpl.desc || '',
        theme: tpl.theme,
        active: state.activeTemplate === key,
      }))
      .join('');

    if (el.templateEmpty) {
      if (visible.length === 0) {
        el.templateEmpty.textContent = filter === 'saved'
          ? 'Showing your saved templates below. Built-in templates are hidden while the “Saved” filter is active.'
          : 'No templates match this filter yet.';
        el.templateEmpty.classList.remove('hidden');
      } else {
        el.templateEmpty.classList.add('hidden');
      }
    }

    /* Theme-mode toggle state */
    el.templateModeBtns.forEach((btn) => {
      const on = btn.dataset.themeMode === state.templateThemeMode;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    /* Saved templates section (hidden while empty so the ribbon stays compact) */
    const showSaved = (filter === 'all' || filter === 'saved') && (state.customTemplates.length > 0 || filter === 'saved');
    if (el.customTemplateBlock) el.customTemplateBlock.classList.toggle('hidden', !showSaved);

    if (el.customTemplateList) {
      if (state.customTemplates.length === 0) {
        el.customTemplateList.innerHTML = '<p class="muted text-xs">No saved templates yet. Design a message, then click “SAVE CURRENT AS TEMPLATE”. Its theme and palette are saved too.</p>';
      } else {
        el.customTemplateList.innerHTML = state.customTemplates
          .map((tpl) => {
            const key = `custom:${tpl.id}`;
            return (
              `<div class="custom-template-item">` +
                cardMarkup({
                  key,
                  label: tpl.label || 'Saved Template',
                  desc: tpl.desc || 'Saved custom template',
                  theme: tpl.theme || { className: 'tpl-saved', badge: '★', accent: '#f5b050' },
                  active: state.activeTemplate === key,
                  deletable: true,
                  deleteId: tpl.id,
                }) +
              `</div>`
            );
          })
          .join('');
      }
    }
  }

  function setEmailBackground(bg) {
    state.emailBg = /^#[0-9a-f]{6}$/i.test(bg || '') ? bg : '#ffffff';
    state.emailFullBg = '#ffffff';
    if (GM.applyEmailTheme) GM.applyEmailTheme(state.emailBg, '#ffffff');
    else {
      if (el.richEditor) el.richEditor.style.backgroundColor = state.emailBg;
      if (el.tbBgColor) el.tbBgColor.value = state.emailBg;
    }
  }

  function loadSampleIntoEditor(templateKey) {
    const content = GM.getTemplateContent(templateKey) || GM.getTemplateContent(GM.DEFAULT_TEMPLATE_KEY);
    if (!content) return;
    state.activeTemplate = content.id;
    state.activeTheme = content.theme || null;
    el.emailSubject.value = content.subject;
    el.richEditor.innerHTML = String(content.html || '').trim();

    /* Utility templates carry theme metadata for their card only - seasonal palettes tint the canvas in full mode */
    const palette = (content.theme && content.theme.palette && state.templateThemeMode !== 'card') ? content.theme.palette : null;
    setEmailBackground(palette ? (palette.outerBg || '#ffffff') : '#ffffff');

    renderTemplateChoices();
    GM.renderPreview();
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
  }

  /* Clean starter used by the default simple workspace instead of a themed demo template */
  function loadSimpleStarter() {
    state.activeTemplate = '';
    state.activeTheme = null;
    el.emailSubject.value = 'Quick update';
    el.richEditor.innerHTML =
      '<div style="margin:0; padding:18px 8px; background-color:#ffffff; font-family:Arial,Helvetica,sans-serif; color:#171717;">' +
        '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; border-collapse:collapse;">' +
          '<tr><td style="padding:8px 16px 12px 16px; font-size:15px; line-height:1.65; color:#171717;">' +
            '<p style="margin:0 0 14px 0;">Hi there,</p>' +
            '<p style="margin:0 0 14px 0;">Write your message here. You can make text bold, add a link or button, and insert an image.</p>' +
            '<p style="margin:0;">Best regards,<br /><strong>Your Name</strong></p>' +
          '</td></tr>' +
        '</table>' +
      '</div>';
    setEmailBackground('#ffffff');
    renderTemplateChoices();
    GM.renderPreview();
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
  }

  function applyLayout(layoutKey) {
    const layout = GM.LAYOUT_PRESETS[layoutKey];
    if (!layout) return;
    const hasContent = el.richEditor.textContent.trim().length > 0;
    if (hasContent && !confirm(`Replace the current message with the “${layout.label}” layout?`)) return;

    el.richEditor.innerHTML = layout.html.trim();
    if (layout.subject) el.emailSubject.value = layout.subject;
    state.activeTemplate = `layout:${layoutKey}`;
    state.activeTheme = null;
    setEmailBackground('#ffffff');
    renderTemplateChoices();
    GM.renderPreview();
    revealStudioEditBar(`${layout.label} layout`);
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    GM.showToast(`Applied the ${layout.label} layout.`, 'success');
  }

  function saveCurrentAsTemplate() {
    const suggested = el.emailSubject.value.trim().slice(0, 42) || 'My Template';
    const name = prompt('Name this template:', suggested);
    if (!name || !name.trim()) return;

    const theme = state.activeTheme && state.activeTheme.className
      ? { ...state.activeTheme }
      : { key: 'saved', className: 'tpl-saved', badge: '★', accent: '#f5b050' };

    const template = {
      id: `tpl_${Date.now()}`,
      label: name.trim(),
      desc: `Saved ${new Date().toLocaleDateString()}: ${el.richEditor.textContent.trim().slice(0, 60) || 'Custom message'}`,
      subject: el.emailSubject.value,
      html: el.richEditor.innerHTML,
      theme,
      category: 'saved',
    };
    state.customTemplates.push(template);
    GM.writeJsonStorage(GM.STORAGE_KEYS.CUSTOM_TEMPLATES, state.customTemplates);
    state.activeTemplate = `custom:${template.id}`;
    state.templateFilter = 'all';
    renderTemplateChoices();
    GM.showToast(`Saved template “${template.label}” with its theme.`, 'success');
  }

  function deleteCustomTemplate(templateId) {
    const template = state.customTemplates.find((tpl) => tpl.id === templateId);
    if (!template) return;
    if (!confirm(`Delete the saved template “${template.label}”?`)) return;

    state.customTemplates = state.customTemplates.filter((tpl) => tpl.id !== templateId);
    GM.writeJsonStorage(GM.STORAGE_KEYS.CUSTOM_TEMPLATES, state.customTemplates);
    if (state.activeTemplate === `custom:${templateId}`) {
      state.activeTemplate = '';
      state.activeTheme = null;
    }
    renderTemplateChoices();
    GM.showToast('Saved template deleted.', 'success');
  }

  /* ---------- Signatures ---------- */
  function buildSignatureFromFields(signature = state.signature) {
    const sig = signature || GM.DEFAULT_SIGNATURE;
    const hasContent = Boolean(sig.name || sig.role || sig.org || sig.email || sig.phone || sig.linkUrl || sig.logoUrl);
    if (!hasContent) return '';

    const accent = /^#[0-9a-f]{6}$/i.test(sig.accent || '') ? sig.accent : '#CA3535';
    const logoUrl = GM.resolveImageSource(sig.logoUrl);
    const logoCell = logoUrl
      ? `<td valign="top" style="padding-right: 14px;"><img src="${escapeHtml(logoUrl)}" alt="Signature logo" width="56" style="width: 56px; height: auto; border-radius: 6px; display: block;"></td>`
      : '';
    const contact = [sig.email, sig.phone].filter(Boolean).map(escapeHtml).join(' &nbsp;/&nbsp; ');
    const rawLink = sig.linkUrl ? (sig.linkUrl.startsWith('http') ? sig.linkUrl : `https://${sig.linkUrl}`) : '';
    const link = rawLink
      ? `<div style="margin-top: 6px; font-size: 13px;"><a href="${escapeHtml(rawLink)}" target="_blank" style="color: ${escapeHtml(accent)}; text-decoration: none; font-weight: 700;">${escapeHtml(sig.linkLabel || 'Visit our website')} →</a></div>`
      : '';
    const orgLine = sig.org ? `<div style="font-size: 13px; color: #525252;">${escapeHtml(sig.org)}</div>` : '';

    return (
      SIG_MARKER +
      `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top: 24px; border-top: 2px solid ${escapeHtml(accent)}; border-collapse: collapse; font-family: Arial, Helvetica, sans-serif;">` +
        `<tr><td style="padding-top: 14px;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse: collapse;"><tr>${logoCell}<td valign="top">` +
            (sig.name ? `<div style="font-size: 16px; font-weight: 700; color: #171717;">${escapeHtml(sig.name)}</div>` : '') +
            (sig.role ? `<div style="font-size: 13px; font-weight: 700; color: ${escapeHtml(accent)};">${escapeHtml(sig.role)}</div>` : '') +
            orgLine +
            (contact ? `<div style="margin-top: 6px; font-size: 13px; color: #262626;">${contact}</div>` : '') +
            link +
          `</td></tr></table>` +
        `</td></tr>` +
      `</table>`
    );
  }

  function getSignatureHtml(signature = state.signature) {
    const sig = signature || GM.DEFAULT_SIGNATURE;
    if (sig.customHtml && sig.customHtml.trim()) {
      return sig.customHtml.includes(SIG_MARKER) ? sig.customHtml : `${SIG_MARKER}${sig.customHtml}`;
    }
    return buildSignatureFromFields(sig);
  }

  function renderSignaturePreview() {
    if (!el.signaturePreview) return;
    const html = getSignatureHtml(state.signature);
    if (!html) {
      el.signaturePreview.dataset.empty = 'true';
      el.signaturePreview.innerHTML =
        '<p class="muted text-xs" data-sig-placeholder="true">Fill in any field on the left, or click here to type, format text, or drop and resize images directly.</p>';
      return;
    }
    delete el.signaturePreview.dataset.empty;
    el.signaturePreview.innerHTML = html;
  }

  function syncSignatureFromEditor() {
    if (!el.signaturePreview) return;
    if (el.signaturePreview.querySelector('[data-sig-placeholder]')) return;

    const raw = el.signaturePreview.innerHTML.trim();
    const plain = el.signaturePreview.innerText.trim();
    const hasImg = Boolean(el.signaturePreview.querySelector('img'));

    if (!plain && !hasImg) {
      state.signature.customHtml = '';
    } else {
      state.signature.customHtml = raw.includes(SIG_MARKER) ? raw : `${SIG_MARKER}${raw}`;
    }
    GM.renderPreview();
  }

  function populateSignatureForm() {
    if (!el.sigName) return;
    const sig = state.signature;
    el.sigName.value = sig.name || '';
    el.sigRole.value = sig.role || '';
    el.sigOrg.value = sig.org || '';
    el.sigEmail.value = sig.email || '';
    el.sigPhone.value = sig.phone || '';
    el.sigLinkLabel.value = sig.linkLabel || '';
    el.sigLinkUrl.value = sig.linkUrl || '';
    el.sigLogoUrl.value = sig.logoUrl || '';
    el.sigAccent.value = sig.accent || '#CA3535';
    renderSignaturePreview();
  }

  function readSignatureForm() {
    state.signature = {
      name: el.sigName.value.trim(),
      role: el.sigRole.value.trim(),
      org: el.sigOrg.value.trim(),
      email: el.sigEmail.value.trim(),
      phone: el.sigPhone.value.trim(),
      linkLabel: el.sigLinkLabel.value.trim(),
      linkUrl: el.sigLinkUrl.value.trim(),
      logoUrl: el.sigLogoUrl.value.trim(),
      accent: el.sigAccent.value || '#CA3535',
      customHtml: '',
    };
    renderSignaturePreview();
    GM.renderPreview();
  }

  function saveSignature() {
    if (el.signaturePreview && !el.signaturePreview.querySelector('[data-sig-placeholder]')) {
      syncSignatureFromEditor();
    } else {
      readSignatureForm();
    }
    GM.writeJsonStorage(GM.STORAGE_KEYS.SIGNATURE, state.signature);
    GM.showToast('Custom signature saved.', 'success');
  }

  function updateSignatureStatusUI() {
    const isEnabled = Boolean(state.appendSignature);
    if (el.signaturePanel) el.signaturePanel.classList.toggle('is-disabled', !isEnabled);
    if (el.sigStatusPill) {
      el.sigStatusPill.classList.toggle('enabled', isEnabled);
      el.sigStatusPill.classList.toggle('disabled', !isEnabled);
    }
    if (el.sigStatusText) el.sigStatusText.textContent = isEnabled ? 'Enabled' : 'Disabled';
    if (el.sigSummaryHint) {
      el.sigSummaryHint.textContent = isEnabled
        ? 'Auto-appended to the bottom of every email'
        : 'Disabled: will not attach to outgoing emails';
    }
    if (el.sigToggleBanner) {
      el.sigToggleBanner.classList.toggle('is-enabled', isEnabled);
      el.sigToggleBanner.classList.toggle('is-disabled', !isEnabled);
    }
    if (el.sigToggleStateLabel) {
      el.sigToggleStateLabel.textContent = isEnabled
        ? 'ENABLED: ACTIVE ON ALL EMAILS'
        : 'DISABLED: OFF FOR OUTGOING EMAILS';
    }
    if (el.wsMetaSignatures) {
      el.wsMetaSignatures.textContent = isEnabled ? 'ENABLED' : 'DISABLED';
      el.wsMetaSignatures.classList.toggle('is-ok', isEnabled);
      el.wsMetaSignatures.classList.toggle('is-off', !isEnabled);
    }
  }

  async function handleSignatureLogoFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      GM.showToast('Please select a valid image or GIF file.', 'error');
      return;
    }
    try {
      const dataUrl = await GM.fileToResizedDataUrl(file, 240);
      if (el.sigLogoUrl) el.sigLogoUrl.value = dataUrl;
      readSignatureForm();
      GM.showToast(`Logo ${file.type === 'image/gif' ? 'GIF' : 'image'} added to signature.`, 'success');
    } catch {
      GM.showToast('Could not read the selected image file.', 'error');
    }
  }

  function insertSignatureNow() {
    const html = getSignatureHtml(state.signature);
    if (!html) {
      GM.showToast('Fill in your signature fields first.', 'error');
      return;
    }
    if (el.richEditor.innerHTML.includes(SIG_MARKER)) {
      GM.showToast('A signature is already in the message.', 'info');
      return;
    }

    const sel = window.getSelection();
    const hasCaretInsideEditor = Boolean(
      sel && sel.rangeCount > 0 && el.richEditor.contains(sel.getRangeAt(0).commonAncestorContainer)
    );

    if (hasCaretInsideEditor) {
      GM.insertHtmlAtCaret(html);
    } else {
      el.richEditor.insertAdjacentHTML('beforeend', html);
      GM.hideSmartHint();
      GM.renderPreview();
    }

    state.appendSignature = false;
    if (el.appendSignatureToggle) el.appendSignatureToggle.checked = false;
    updateSignatureStatusUI();
    GM.savePrefs();
    GM.showToast('Signature inserted. Auto-append turned off to avoid duplicates.', 'success');
  }

  /* ---------- Event wiring ---------- */
  function initStudio() {
    el.templateCards.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-template]');
      if (!btn) return;
      loadSampleIntoEditor(btn.dataset.template);
      const content = GM.getTemplateContent(btn.dataset.template);
      const themed = content && content.theme && content.theme.palette && state.templateThemeMode !== 'card';
      revealStudioEditBar((content && content.label) || 'Template');
      GM.showToast(
        themed
          ? `Loaded “${content.label}” with its seasonal palette & subject into the Message Creator.`
          : 'Template loaded into the Message Creator.',
        themed ? 'success' : 'info'
      );
    });

    el.customTemplateList.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('[data-delete-template]');
      if (deleteBtn) {
        deleteCustomTemplate(deleteBtn.dataset.deleteTemplate);
        return;
      }
      const loadBtn = e.target.closest('[data-template]');
      if (loadBtn) {
        loadSampleIntoEditor(loadBtn.dataset.template);
        revealStudioEditBar('Saved template');
        GM.showToast('Saved template loaded into the Message Creator.', 'info');
      }
    });

    el.templateFilters.forEach((pill) => {
      pill.addEventListener('click', () => {
        state.templateFilter = pill.dataset.filter || 'all';
        renderTemplateChoices();
      });
    });

    el.templateModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.templateThemeMode = btn.dataset.themeMode === 'card' ? 'card' : 'full';
        GM.savePrefs();
        renderTemplateChoices();
        GM.showToast(
          state.templateThemeMode === 'card'
            ? 'Card theme only: template cards stay themed, loaded emails use the neutral brand palette.'
            : 'Full holiday email styling: templates load their themed HTML, palette and subject.',
          'info'
        );
      });
    });

    el.saveTemplateBtn.addEventListener('click', saveCurrentAsTemplate);

    el.layoutChoices.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-layout]');
      if (!btn) return;
      applyLayout(btn.dataset.layout);
    });

    el.resetSampleBtn.addEventListener('click', () => {
      if (!GM.getTemplateByKey(state.activeTemplate)) {
        GM.showToast('Pick a template first, or use a Layout preset.', 'info');
        return;
      }
      if (confirm('Reset the Message Creator back to the original sample template?')) {
        loadSampleIntoEditor(state.activeTemplate);
        GM.showToast('Sample template restored.', 'success');
      }
    });

    /* Signature form live sync */
    [el.sigName, el.sigRole, el.sigOrg, el.sigEmail, el.sigPhone, el.sigLinkLabel, el.sigLinkUrl, el.sigLogoUrl].forEach((input) => {
      if (input) input.addEventListener('input', readSignatureForm);
    });
    if (el.sigAccent) el.sigAccent.addEventListener('input', readSignatureForm);

    el.saveSignatureBtn.addEventListener('click', saveSignature);
    el.insertSignatureBtn.addEventListener('click', insertSignatureNow);

    el.appendSignatureToggle.addEventListener('change', () => {
      state.appendSignature = el.appendSignatureToggle.checked;
      updateSignatureStatusUI();
      GM.savePrefs();
      GM.renderPreview();
    });

    /* Logo file picker + drag & drop */
    if (el.sigLogoBrowseBtn && el.sigLogoFile) {
      el.sigLogoBrowseBtn.addEventListener('click', () => el.sigLogoFile.click());
    }
    if (el.sigLogoFile) {
      el.sigLogoFile.addEventListener('change', (e) => {
        handleSignatureLogoFile(e.target.files?.[0]);
        e.target.value = '';
      });
    }
    if (el.sigLogoDropzone) {
      el.sigLogoDropzone.addEventListener('click', () => el.sigLogoFile?.click());
      el.sigLogoDropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.sigLogoFile?.click();
        }
      });
      el.sigLogoDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        el.sigLogoDropzone.classList.add('is-dragover');
      });
      el.sigLogoDropzone.addEventListener('dragleave', () => {
        el.sigLogoDropzone.classList.remove('is-dragover');
      });
      el.sigLogoDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        el.sigLogoDropzone.classList.remove('is-dragover');
        const file = Array.from(e.dataTransfer?.files || []).find((f) => f.type.startsWith('image/'));
        handleSignatureLogoFile(file);
      });
    }

    /* Interactive signature editor */
    if (el.signaturePreview) {
      el.signaturePreview.addEventListener('focus', () => {
        const placeholder = el.signaturePreview.querySelector('[data-sig-placeholder]');
        if (placeholder) {
          el.signaturePreview.innerHTML = '<div><br></div>';
          delete el.signaturePreview.dataset.empty;
        }
      });

      el.signaturePreview.addEventListener('input', syncSignatureFromEditor);

      const appendImage = async (file, alt) => {
        if (!file) return;
        const dataUrl = await GM.fileToResizedDataUrl(file, 360);
        const placeholder = el.signaturePreview.querySelector('[data-sig-placeholder]');
        if (placeholder) el.signaturePreview.innerHTML = '';
        el.signaturePreview.insertAdjacentHTML(
          'beforeend',
          `<img src="${escapeHtml(dataUrl)}" alt="${escapeHtml(alt || file.name || 'Signature image')}" width="96" style="width: 96px; height: auto; border-radius: 6px; display: inline-block; vertical-align: middle; margin: 4px 6px 4px 0;">`
        );
        syncSignatureFromEditor();
      };

      el.signaturePreview.addEventListener('drop', async (e) => {
        const file = Array.from(e.dataTransfer?.files || []).find((f) => f.type.startsWith('image/'));
        if (!file) return;
        e.preventDefault();
        await appendImage(file, file.name);
        GM.showToast('Image added to the signature editor. Click it to resize.', 'success');
      });

      el.signaturePreview.addEventListener('paste', async (e) => {
        const items = Array.from(e.clipboardData?.items || []);
        const imageItem = items.find((it) => it.type.startsWith('image/'));
        if (!imageItem) return;
        e.preventDefault();
        await appendImage(imageItem.getAsFile(), 'Signature image');
        GM.showToast('Pasted image into the signature editor.', 'success');
      });
    }

    document.querySelectorAll('[data-sig-cmd]').forEach((btn) => {
      const run = () => {
        if (!el.signaturePreview) return;
        el.signaturePreview.focus();
        document.execCommand(btn.dataset.sigCmd, false, null);
        syncSignatureFromEditor();
      };
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        run();
      });
      btn.addEventListener('click', (e) => {
        if (e.detail === 0) run(); /* keyboard activation */
      });
    });

    if (el.sigEditorColor) {
      el.sigEditorColor.addEventListener('input', (e) => {
        if (!el.signaturePreview) return;
        el.signaturePreview.focus();
        document.execCommand('styleWithCSS', false, true);
        document.execCommand('foreColor', false, e.target.value);
        syncSignatureFromEditor();
      });
    }

    if (el.sigResetEditorBtn) {
      el.sigResetEditorBtn.addEventListener('click', () => {
        readSignatureForm();
        GM.showToast('Signature rebuilt from form fields.', 'info');
      });
    }
  }

  Object.assign(GM, {
    initStudio,
    renderTemplateChoices,
    loadSampleIntoEditor,
    loadSimpleStarter,
    applyLayout,
    populateSignatureForm,
    getSignatureHtml,
    renderSignaturePreview,
    updateSignatureStatusUI,
    insertSignatureNow,
    revealStudioEditBar,
  });
})();
