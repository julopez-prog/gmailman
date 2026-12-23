/* ============================================================
   G-MAILMAN - SAVED DRAFTS (LOCAL STORAGE, SAVE DIALOG, OPEN/UPDATE)
   Saves the full message snapshot: subject, HTML, Cc/Bcc, background,
   template metadata and attachments. Stored in this browser only.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  if (!state || !el) return;
  const { escapeHtml } = GM;

  let initialized = false;
  let lastFocused = null;

  function draftDateLabel(iso) {
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }

  function sortedDrafts(list = state.drafts) {
    return (Array.isArray(list) ? list : [])
      .slice()
      .sort((a, b) => new Date(b.updatedAt || b.savedAt || 0).getTime() - new Date(a.updatedAt || a.savedAt || 0).getTime());
  }

  function getDraft(id) {
    return (state.drafts || []).find((draft) => draft.id === id) || null;
  }

  function cloneTheme(theme) {
    if (!theme || typeof theme !== 'object') return null;
    try { return JSON.parse(JSON.stringify(theme)); } catch { return null; }
  }

  function persistDrafts(list) {
    try {
      localStorage.setItem(GM.STORAGE_KEYS.DRAFTS, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function sizeForDraft(draft) {
    const savedBytes = Number(draft && draft.sizeBytes);
    if (Number.isFinite(savedBytes) && savedBytes > 0) {
      return {
        totalBytes: savedBytes,
        totalMb: formatMbFromBytes(savedBytes),
        attachmentCount: Array.isArray(draft.attachments) ? draft.attachments.length : 0,
      };
    }
    if (GM.getDraftSizeInfo) {
      return GM.getDraftSizeInfo({
        html: draft.html || '',
        subject: draft.subject || '',
        cc: draft.cc || '',
        bcc: draft.bcc || '',
        attachments: Array.isArray(draft.attachments) ? draft.attachments : [],
      });
    }
    const bytes = Number(draft.sizeBytes) || 0;
    return { totalBytes: bytes, totalMb: (bytes / (1024 * 1024)).toFixed(2), attachmentCount: (draft.attachments || []).length };
  }

  function textSnippet(html) {
    try {
      let clean = String(html || '');
      if (GM.tokens && GM.tokens.render && GM.tokens.buildContext) {
        try {
          clean = GM.tokens.render(clean, GM.tokens.buildContext({ name: GM.FALLBACK_NAME || 'Friend', email: '' }));
        } catch { /* keep raw text if token rendering is unavailable */ }
      }
      clean = clean.replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|div|h[1-6]|li|tr|td|table|section)>/gi, '$& ');
      const doc = new DOMParser().parseFromString(clean, 'text/html');
      const text = String(doc.body.textContent || '').replace(/\s+/g, ' ').trim();
      return text.length > 150 ? `${text.slice(0, 150)}...` : text;
    } catch {
      return '';
    }
  }

  function formatMbFromBytes(bytes) {
    if (GM.formatAttachmentMb) return GM.formatAttachmentMb(bytes);
    return (Math.max(0, Number(bytes) || 0) / (1024 * 1024)).toFixed(2);
  }

  function renderDraftsList() {
    const drafts = sortedDrafts();
    if (el.navDraftCount) el.navDraftCount.textContent = String(drafts.length);

    let totalBytes = 0;
    drafts.forEach((draft) => { totalBytes += Number(sizeForDraft(draft).totalBytes) || 0; });
    const active = getDraft(state.activeDraftId);

    if (el.draftsCountTitle) {
      el.draftsCountTitle.textContent = `${drafts.length} saved draft${drafts.length === 1 ? '' : 's'}`;
    }
    if (el.draftsTotalSize) el.draftsTotalSize.textContent = `${formatMbFromBytes(totalBytes)} MB`;
    if (el.draftsActiveName) el.draftsActiveName.textContent = active ? active.name : 'None';

    const isEmpty = drafts.length === 0;
    if (el.draftsEmpty) el.draftsEmpty.classList.toggle('hidden', !isEmpty);
    if (!el.draftsList) return;
    el.draftsList.classList.toggle('hidden', isEmpty);

    if (isEmpty) {
      el.draftsList.innerHTML = '';
      return;
    }

    el.draftsList.innerHTML = drafts.map((draft) => {
      const info = sizeForDraft(draft);
      const attachmentCount = Array.isArray(draft.attachments) ? draft.attachments.length : 0;
      const isActive = draft.id === state.activeDraftId;
      const snippet = textSnippet(draft.html);
      return (
        `<article class="draft-card card${isActive ? ' is-active' : ''}" data-draft-id="${escapeHtml(draft.id)}">` +
          `<div class="draft-card-head">` +
            `<div class="draft-card-heading">` +
              `<span class="draft-card-kicker mono">${isActive ? 'OPEN IN EDITOR' : 'SAVED DRAFT'} / ${escapeHtml(info.totalMb)} MB</span>` +
              `<h3 class="draft-card-title">${escapeHtml(draft.name || 'Untitled draft')}</h3>` +
              `<p class="draft-card-subject"><span class="mono">SUBJECT</span>${escapeHtml(draft.subject || 'No subject')}</p>` +
            `</div>` +
            `<span class="draft-card-badge mono">${isActive ? 'ACTIVE' : 'SAVED'}</span>` +
          `</div>` +
          `<p class="draft-card-snippet">${escapeHtml(snippet || 'No message text yet.')}</p>` +
          `<div class="draft-card-meta mono">` +
            `<span>UPDATED ${escapeHtml(draftDateLabel(draft.updatedAt || draft.savedAt))}</span>` +
            `<span>${attachmentCount} ATTACHMENT${attachmentCount === 1 ? '' : 'S'}</span>` +
            `<span>${escapeHtml(info.totalMb)} MB ESTIMATED</span>` +
          `</div>` +
          `<div class="draft-card-actions">` +
            `<button type="button" class="btn btn-primary btn-sm" data-draft-action="open" data-draft-id="${escapeHtml(draft.id)}">OPEN DRAFT →</button>` +
            `<button type="button" class="btn btn-outline btn-sm" data-draft-action="rename" data-draft-id="${escapeHtml(draft.id)}">RENAME</button>` +
            `<button type="button" class="btn btn-danger-ghost btn-sm" data-draft-action="delete" data-draft-id="${escapeHtml(draft.id)}">DELETE</button>` +
          `</div>` +
        `</article>`
      );
    }).join('');
  }

  function openDraft(id) {
    const draft = getDraft(id);
    if (!draft) {
      GM.showToast('That saved draft is no longer in the list.', 'error');
      renderDraftsList();
      return;
    }
    if (GM.closeAllPopovers) GM.closeAllPopovers();

    el.emailSubject.value = draft.subject || '';
    el.richEditor.innerHTML = String(draft.html || '');
    if (el.ccInput) el.ccInput.value = draft.cc || '';
    if (el.bccInput) el.bccInput.value = draft.bcc || '';
    state.cc = draft.cc || '';
    state.bcc = draft.bcc || '';
    state.activeTemplate = draft.activeTemplate || '';
    state.activeTheme = cloneTheme(draft.activeTheme);
    state.emailBg = /^#[0-9a-f]{6}$/i.test(draft.emailBg || '') ? draft.emailBg : '#ffffff';
    state.emailFullBg = /^#[0-9a-f]{6}$/i.test(draft.emailFullBg || '') ? draft.emailFullBg : '#ffffff';
    if (GM.applyEmailTheme) GM.applyEmailTheme(state.emailBg, state.emailFullBg);
    else {
      if (el.richEditor) el.richEditor.style.backgroundColor = state.emailBg;
      if (el.tbBgColor) el.tbBgColor.value = state.emailBg;
    }

    if (GM.restoreAttachments) GM.restoreAttachments(Array.isArray(draft.attachments) ? draft.attachments : []);
    if (GM.pruneOrphanAttachments) GM.pruneOrphanAttachments();
    state.activeDraftId = draft.id;

    if (GM.renderTemplateChoices) GM.renderTemplateChoices();
    if (GM.resetEditorHistory) GM.resetEditorHistory();
    else if (GM.pushEditorHistory) GM.pushEditorHistory(true);

    renderDraftsList();
    if (GM.switchTab) GM.switchTab('compose', { silentPreview: true });
    if (GM.showWorkspaceView) GM.showWorkspaceView('compose', { scroll: true, ensureTab: false, silentPreview: true });
    if (GM.renderPreview) GM.renderPreview();
    GM.showToast(`Opened draft “${draft.name}”.`, 'success');
  }

  function renameDraft(id) {
    const draft = getDraft(id);
    if (!draft) return;
    const entered = window.prompt('Rename this saved draft:', draft.name || 'Untitled draft');
    if (entered === null) return;
    const name = entered.trim();
    if (!name) {
      GM.showToast('Enter a name for the draft.', 'error');
      return;
    }
    if (name === draft.name) return;
    const nextList = state.drafts.map((item) => (item.id === id ? { ...item, name } : item));
    if (!persistDrafts(nextList)) {
      GM.showToast('Browser storage could not save that rename. Free space or delete an old draft first.', 'error');
      return;
    }
    state.drafts = nextList;
    renderDraftsList();
    GM.showToast(`Renamed draft to “${name}”.`, 'success');
  }

  function deleteDraft(id) {
    const draft = getDraft(id);
    if (!draft) return;
    if (!window.confirm(`Delete the saved draft “${draft.name || 'Untitled draft'}”? This cannot be undone.`)) return;
    const nextList = state.drafts.filter((item) => item.id !== id);
    if (!persistDrafts(nextList)) {
      GM.showToast('Browser storage could not remove that draft. Try again.', 'error');
      return;
    }
    state.drafts = nextList;
    if (state.activeDraftId === id) state.activeDraftId = '';
    renderDraftsList();
    GM.showToast(`Deleted draft “${draft.name || 'Untitled draft'}”.`, 'info');
  }

  /* ---------- Save draft dialog ---------- */
  function suggestedDraftName() {
    const subject = String((el.emailSubject && el.emailSubject.value) || '').trim();
    return subject || 'Untitled draft';
  }

  function getSaveMode() {
    return el.draftModeUpdate && el.draftModeUpdate.checked && !el.draftModeUpdate.disabled ? 'update' : 'new';
  }

  function hideDraftSaveError() {
    if (!el.draftSaveError) return;
    el.draftSaveError.textContent = '';
    el.draftSaveError.classList.add('hidden');
  }

  function showDraftSaveError(message) {
    if (!el.draftSaveError) return;
    el.draftSaveError.textContent = message;
    el.draftSaveError.classList.remove('hidden');
  }

  function syncDraftSaveMode() {
    const mode = getSaveMode();
    if (el.draftNewField) el.draftNewField.classList.toggle('hidden', mode === 'update');
    if (el.draftExistingField) el.draftExistingField.classList.toggle('hidden', mode !== 'update');
    if (el.draftSaveConfirmBtn) {
      el.draftSaveConfirmBtn.textContent = mode === 'update' ? 'UPDATE DRAFT →' : 'SAVE NEW DRAFT →';
    }
    hideDraftSaveError();
  }

  function openSaveDraftModal() {
    if (!el.draftSaveModal) return;
    lastFocused = document.activeElement;
    const drafts = sortedDrafts();
    const canUpdate = drafts.length > 0;
    const hasActive = Boolean(state.activeDraftId && drafts.some((draft) => draft.id === state.activeDraftId));

    if (el.draftExistingSelect) {
      el.draftExistingSelect.innerHTML = drafts
        .map((draft) => `<option value="${escapeHtml(draft.id)}">${escapeHtml(draft.name || 'Untitled draft')} / ${escapeHtml(draftDateLabel(draft.updatedAt || draft.savedAt))}</option>`)
        .join('');
      if (hasActive) el.draftExistingSelect.value = state.activeDraftId;
      else if (drafts[0]) el.draftExistingSelect.value = drafts[0].id;
    }
    if (el.draftModeUpdate) el.draftModeUpdate.disabled = !canUpdate;
    if (el.draftModeUpdateLabel) el.draftModeUpdateLabel.classList.toggle('is-disabled', !canUpdate);
    if (el.draftModeNew) el.draftModeNew.checked = !hasActive;
    if (el.draftModeUpdate) el.draftModeUpdate.checked = hasActive;
    if (el.draftNameInput) el.draftNameInput.value = suggestedDraftName();

    const info = GM.getDraftSizeInfo ? GM.getDraftSizeInfo() : { totalMb: '0.00', attachmentCount: 0 };
    if (el.draftSaveSize) el.draftSaveSize.textContent = `${info.totalMb} MB estimated`;
    if (el.draftSaveAttachments) el.draftSaveAttachments.textContent = String(info.attachmentCount);

    hideDraftSaveError();
    syncDraftSaveMode();
    el.draftSaveModal.classList.remove('hidden');
    if (getSaveMode() === 'update' && el.draftExistingSelect) el.draftExistingSelect.focus();
    else if (el.draftNameInput) {
      el.draftNameInput.focus();
      el.draftNameInput.select();
    }
  }

  function closeSaveDraftModal(restoreFocus = true) {
    if (!el.draftSaveModal) return;
    el.draftSaveModal.classList.add('hidden');
    hideDraftSaveError();
    if (restoreFocus && lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
    lastFocused = null;
  }

  function captureDraftSnapshot(now) {
    const info = GM.getDraftSizeInfo ? GM.getDraftSizeInfo() : { totalBytes: 0 };
    return {
      subject: el.emailSubject ? el.emailSubject.value : '',
      html: el.richEditor ? el.richEditor.innerHTML : '',
      cc: el.ccInput ? el.ccInput.value : '',
      bcc: el.bccInput ? el.bccInput.value : '',
      emailBg: state.emailBg || '#ffffff',
      emailFullBg: state.emailFullBg || '#ffffff',
      attachments: Array.isArray(state.attachments) ? state.attachments.map((att) => ({ ...att })) : [],
      activeTemplate: state.activeTemplate || '',
      activeTheme: cloneTheme(state.activeTheme),
      sizeBytes: Number(info.totalBytes) || 0,
      savedAt: now,
      updatedAt: now,
    };
  }

  function confirmSaveDraft() {
    const mode = getSaveMode();
    const now = new Date().toISOString();
    const snapshot = captureDraftSnapshot(now);
    const previous = state.drafts || [];
    let nextList = [];
    let saved = null;

    if (mode === 'new') {
      const name = String((el.draftNameInput && el.draftNameInput.value) || '').trim();
      if (!name) {
        showDraftSaveError('Enter a name for this draft before saving.');
        if (el.draftNameInput) el.draftNameInput.focus();
        return;
      }
      saved = {
        id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name,
        createdAt: now,
        ...snapshot,
      };
      nextList = [...previous, saved];
    } else {
      const id = el.draftExistingSelect ? el.draftExistingSelect.value : '';
      const existing = previous.find((draft) => draft.id === id);
      if (!existing) {
        showDraftSaveError('Pick a saved draft to update, or choose New draft.');
        return;
      }
      saved = {
        ...existing,
        ...snapshot,
        id: existing.id,
        name: existing.name || 'Untitled draft',
        createdAt: existing.createdAt || now,
      };
      nextList = previous.map((draft) => (draft.id === existing.id ? saved : draft));
    }

    if (!persistDrafts(nextList)) {
      showDraftSaveError('Browser storage could not save this draft. Remove large attachments or delete an older draft, then try again.');
      GM.showToast('Draft was not saved because browser storage is full or unavailable.', 'error');
      return;
    }

    state.drafts = nextList;
    state.activeDraftId = saved.id;
    closeSaveDraftModal(false);
    if (GM.switchTab) GM.switchTab('drafts');
    else renderDraftsList();
    const card = document.querySelector(`.draft-card[data-draft-id="${saved.id}"]`);
    if (card) card.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    GM.showToast(
      mode === 'update' ? `Updated saved draft “${saved.name}”.` : `Saved new draft “${saved.name}”.`,
      'success'
    );
  }

  function initDrafts() {
    if (initialized) return;
    initialized = true;

    el.saveDraftBtn?.addEventListener('click', openSaveDraftModal);
    el.draftsSaveCurrentBtn?.addEventListener('click', openSaveDraftModal);
    el.draftsBackComposeBtn?.addEventListener('click', () => GM.switchTab('compose'));
    el.draftsEmptyComposeBtn?.addEventListener('click', () => GM.switchTab('compose'));

    el.draftsList?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-draft-action]');
      if (!btn) return;
      const id = btn.getAttribute('data-draft-id');
      const action = btn.getAttribute('data-draft-action');
      if (action === 'open') openDraft(id);
      else if (action === 'rename') renameDraft(id);
      else if (action === 'delete') deleteDraft(id);
    });

    el.draftModeNew?.addEventListener('change', syncDraftSaveMode);
    el.draftModeUpdate?.addEventListener('change', syncDraftSaveMode);
    el.draftSaveConfirmBtn?.addEventListener('click', confirmSaveDraft);
    el.closeDraftSaveModal?.addEventListener('click', closeSaveDraftModal);
    el.draftSaveCancelBtn?.addEventListener('click', closeSaveDraftModal);
    el.draftSaveModal?.addEventListener('click', (e) => {
      if (e.target === el.draftSaveModal) closeSaveDraftModal();
    });
    el.draftNameInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmSaveDraft();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.draftSaveModal && !el.draftSaveModal.classList.contains('hidden')) {
        closeSaveDraftModal();
      }
    });

    renderDraftsList();
  }

  Object.assign(GM, {
    initDrafts,
    renderDraftsList,
    openDraft,
    openSaveDraftModal,
    closeSaveDraftModal,
  });
  GM.initDrafts = initDrafts;
  GM.renderDraftsList = renderDraftsList;
})();
