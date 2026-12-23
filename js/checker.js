/* ============================================================
   G-MAILMAN - TAB 1 / CHECKER, LIST MANAGEMENT & .TXT I/O
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  const { escapeHtml, normalizeEmail, checkEmail } = GM;

  /* ---------- Live validation hint ---------- */
  function setLiveHint(text, tone = '') {
    if (!el.liveCheckHint) return;
    el.liveCheckHint.textContent = text;
    el.liveCheckHint.classList.remove('is-ok', 'is-warn', 'is-err', 'is-info');
    if (tone) el.liveCheckHint.classList.add(`is-${tone}`);
  }

  function resetLiveHint() {
    setLiveHint(GM.DEFAULT_LIVE_HINT);
  }

  /* ---------- List mutations ---------- */
  function addEntries(entries, replace = false) {
    const baseList = replace ? [] : [...state.list];
    const seen = new Set(baseList.map((r) => normalizeEmail(r.email)));
    let added = 0;
    let skipped = 0;

    for (const item of entries) {
      const email = normalizeEmail(item.email);
      const name = String(item.name || '').trim() || email.split('@')[0] || GM.FALLBACK_NAME;
      if (!email || !GM.isValidSyntax(email) || seen.has(email)) {
        skipped++;
        continue;
      }
      seen.add(email);
      const record = { name, email, sent: Boolean(item.sent) };
      if (item.company) record.company = String(item.company).trim();
      if (item.role) record.role = String(item.role).trim();
      if (item.meta && typeof item.meta === 'object') record.meta = { ...item.meta };
      baseList.push(record);
      added++;
    }

    if (replace) state.selectedEmails.clear();
    state.list = baseList;
    GM.saveDatabase();
    renderAll();
    return { added, skipped };
  }

  function removeEmails(emails) {
    const removeSet = new Set(emails.map(normalizeEmail));
    if (removeSet.size === 0) return;

    const before = state.list.length;
    state.list = state.list.filter((item) => !removeSet.has(normalizeEmail(item.email)));
    removeSet.forEach((em) => state.selectedEmails.delete(em));
    GM.saveDatabase();
    renderAll();
    GM.showToast(`Removed ${before - state.list.length} email(s) from the list.`, 'success');
  }

  function fixTypo(oldEmail, suggestedEmail) {
    const oldNorm = normalizeEmail(oldEmail);
    const newNorm = normalizeEmail(suggestedEmail);
    const duplicate = state.list.some((item) => normalizeEmail(item.email) === newNorm);
    if (duplicate) {
      GM.showToast(`${newNorm} already exists in your list.`, 'error');
      return;
    }
    state.list = state.list.map((item) =>
      normalizeEmail(item.email) === oldNorm ? { ...item, email: newNorm } : item
    );
    if (state.selectedEmails.has(oldNorm)) {
      state.selectedEmails.delete(oldNorm);
      state.selectedEmails.add(newNorm);
    }
    GM.saveDatabase();
    renderAll();
    GM.showToast(`Fixed email to ${newNorm}.`, 'success');
  }

  function markRecipientsSent(emails) {
    const sentSet = new Set(emails.map(normalizeEmail));
    state.list = state.list.map((item) =>
      sentSet.has(normalizeEmail(item.email)) ? { ...item, sent: true } : item
    );
    GM.saveDatabase();
    renderAll();
  }

  function getFilteredList() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.list.filter((item) => {
      const info = checkEmail(item.email);
      if (state.activeFilter === 'gmail' && info.kind !== 'gmail') return false;
      if (state.activeFilter === 'other' && info.kind !== 'other') return false;
      if (state.activeFilter === 'flagged' && info.kind !== 'typo' && info.kind !== 'invalid') return false;
      if (state.activeFilter === 'sent' && !item.sent) return false;
      if (!q) return true;
      return (
        String(item.name).toLowerCase().includes(q) ||
        String(item.email).toLowerCase().includes(q)
      );
    });
  }

  /* Resolve recipients for the active bulk-send audience mode (suppressed addresses excluded) */
  function getTargetRecipientsByMode(mode) {
    const suppressed = (email) => Boolean(GM.isSuppressed && GM.isSuppressed(email));
    if (mode === 'valid') {
      return state.list.filter((r) => checkEmail(r.email).eligible && !suppressed(r.email));
    }
    if (mode === 'selected') {
      return state.list.filter((r) => state.selectedEmails.has(normalizeEmail(r.email)) && !suppressed(r.email));
    }
    if (mode === 'pending') {
      return state.list.filter((r) => !r.sent && !suppressed(r.email));
    }
    return state.list.filter((r) => !suppressed(r.email));
  }

  /* ---------- Rendering ---------- */
  function renderStats() {
    let gmailCount = 0;
    let otherCount = 0;
    let flaggedCount = 0;
    let sentCount = 0;

    state.list.forEach((item) => {
      const info = checkEmail(item.email);
      if (info.kind === 'gmail') gmailCount++;
      else if (info.kind === 'other') otherCount++;
      else if (info.kind === 'typo' || info.kind === 'invalid') flaggedCount++;
      if (item.sent) sentCount++;
    });

    el.navRecipientCount.textContent = state.list.length;
    el.statTotal.textContent = state.list.length;
    el.statGmail.textContent = gmailCount;
    el.statOther.textContent = otherCount;
    el.statFlagged.textContent = flaggedCount;
    el.statSent.textContent = sentCount;
  }

  function updateSelectionControls(filtered = getFilteredList()) {
    const count = state.selectedEmails.size;
    el.selectionSummary.textContent = `${count} SELECTED`;
    el.sendSelectedBtn.disabled = count === 0;
    el.removeSelectedBtn.disabled = count === 0;

    if (filtered.length === 0) {
      el.selectAllCheckbox.checked = false;
      el.selectAllCheckbox.indeterminate = false;
      return;
    }

    const visibleSelected = filtered.filter((r) => state.selectedEmails.has(normalizeEmail(r.email))).length;
    el.selectAllCheckbox.checked = visibleSelected === filtered.length;
    el.selectAllCheckbox.indeterminate = visibleSelected > 0 && visibleSelected < filtered.length;
    if (GM.updatePreflight) GM.updatePreflight();
  }

  function renderTable() {
    const filtered = getFilteredList();

    const validSet = new Set(state.list.map((r) => normalizeEmail(r.email)));
    for (const sel of Array.from(state.selectedEmails)) {
      if (!validSet.has(sel)) state.selectedEmails.delete(sel);
    }

    el.gmailsTbody.innerHTML = '';

    if (filtered.length === 0) {
      const mark = el.emptyGmails.querySelector('.empty-mark');
      const copy = el.emptyGmails.querySelector('p');
      if (state.list.length === 0) {
        if (mark) mark.textContent = 'GET STARTED';
        if (copy) copy.textContent = 'No recipients yet. Add someone above or import a list.';
      } else if (state.searchQuery.trim()) {
        if (mark) mark.textContent = 'NO MATCHES';
        if (copy) copy.textContent = 'No recipients match your search.';
      } else {
        if (mark) mark.textContent = 'NO MATCHES';
        if (copy) copy.textContent = 'No recipients match this view.';
      }
      el.emptyGmails.classList.remove('hidden');
    } else {
      el.emptyGmails.classList.add('hidden');
      const frag = document.createDocumentFragment();

      filtered.forEach((item) => {
        const normEmail = normalizeEmail(item.email);
        const info = checkEmail(normEmail);
        const isChecked = state.selectedEmails.has(normEmail);

        const fixBtnHtml = info.typoSuggestion
          ? `<button type="button" class="btn btn-warning btn-sm row-fix-btn" data-email="${escapeHtml(normEmail)}" data-fix="${escapeHtml(info.typoSuggestion)}">FIX TYPO</button>`
          : '';
        const rowBlocked = !info.eligible || Boolean(GM.isSuppressed && GM.isSuppressed(normEmail));
        const rowSendTitle = !info.eligible
          ? 'Fix or remove this email before sending'
          : rowBlocked ? 'This address is on the suppression list' : 'Send this email now';

        const tr = document.createElement('tr');
        tr.innerHTML =
          `<td class="col-check">` +
            `<input type="checkbox" class="cb row-checkbox" data-email="${escapeHtml(normEmail)}" ${isChecked ? 'checked' : ''} aria-label="Select ${escapeHtml(item.name)}" />` +
          `</td>` +
          `<td><strong>${escapeHtml(item.name)}</strong></td>` +
          `<td><code>${escapeHtml(normEmail)}</code></td>` +
          `<td><span class="status-pill ${info.kind}">${escapeHtml(info.label)}</span></td>` +
          `<td><span class="status-pill ${item.sent ? 'sent' : ''}">${item.sent ? 'Sent' : 'Pending'}</span></td>` +
          `<td class="col-actions">` +
            `<div class="row-actions">` +
              fixBtnHtml +
              `<button type="button" class="btn btn-primary btn-sm row-send-btn" data-email="${escapeHtml(normEmail)}" title="${rowSendTitle}"${rowBlocked ? ' disabled' : ''}>SEND →</button>` +
              `<button type="button" class="btn btn-outline btn-sm row-remove-btn" data-email="${escapeHtml(normEmail)}">REMOVE</button>` +
            `</div>` +
          `</td>`;
        frag.appendChild(tr);
      });

      el.gmailsTbody.appendChild(frag);
    }

    updateSelectionControls(filtered);
  }

  function updateStepperSummary() {
    if (!el.stepperSummary || !el.specificRecipientSelect) return;
    const val = el.specificRecipientSelect.value;
    if (val) {
      el.stepperSummary.textContent = val.toUpperCase();
      el.stepperSummary.classList.add('is-ok');
      if (el.wsSubRecipient) el.wsSubRecipient.textContent = val;
    } else {
      el.stepperSummary.textContent = 'NO RECIPIENT';
      el.stepperSummary.classList.remove('is-ok');
      if (el.wsSubRecipient) el.wsSubRecipient.textContent = 'No recipient selected';
    }
  }

  function populateRecipientDropdowns() {
    const prevSpecific = el.specificRecipientSelect.value;
    const prevPreview = el.previewRecipientSelect.value;

    el.specificRecipientSelect.innerHTML = '';
    el.previewRecipientSelect.innerHTML = '';

    if (state.list.length === 0) {
      const opt1 = document.createElement('option');
      opt1.value = '';
      opt1.textContent = 'No emails in list';
      el.specificRecipientSelect.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = GM.FALLBACK_NAME;
      opt2.textContent = `${GM.FALLBACK_NAME} (Sample)`;
      el.previewRecipientSelect.appendChild(opt2);
      updateStepperSummary();
      return;
    }

    state.list.forEach((item, idx) => {
      const norm = normalizeEmail(item.email);
      const label = `${item.name} (${norm})${item.sent ? ' ✓' : ''}`;

      const optSpec = document.createElement('option');
      optSpec.value = norm;
      optSpec.textContent = label;
      if (norm === prevSpecific || (!prevSpecific && idx === 0)) optSpec.selected = true;
      el.specificRecipientSelect.appendChild(optSpec);

      const optPrev = document.createElement('option');
      optPrev.value = norm; /* email-based value avoids collisions with duplicate names */
      optPrev.textContent = label;
      if (norm === normalizeEmail(prevPreview) || (!prevPreview && idx === 0)) optPrev.selected = true;
      el.previewRecipientSelect.appendChild(optPrev);
    });
    updateStepperSummary();
  }

  /* Master refresh for every dashboard view */
  function renderAll() {
    renderStats();
    renderTable();
    populateRecipientDropdowns();
    GM.updateRecipientToLabel();
    GM.renderPreview();
  }

  /* ---------- Import / export helpers ---------- */
  /* CSV line parser that respects quoted fields containing commas and "" escapes */
  function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') { cur += '"'; i++; } else inQuotes = false;
        } else cur += ch;
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  function parseImportLines(text) {
    const lines = String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = [];

    for (const line of lines) {
      let parts;
      if (line.includes('|')) parts = line.split('|').map((p) => p.trim());
      else if (line.includes('\t')) parts = line.split('\t').map((p) => p.trim());
      else parts = parseCsvLine(line);
      parts = parts.filter(Boolean);

      const extras = (from) => {
        const rec = {};
        if (parts[from] && parts[from].trim()) rec.company = parts[from].trim();
        if (parts[from + 1] && parts[from + 1].trim()) rec.role = parts[from + 1].trim();
        return rec;
      };

      if (parts.length >= 2 && GM.isValidSyntax(parts[1])) {
        parsed.push({ name: parts[0], email: parts[1], ...extras(2) });
      } else if (parts.length >= 2 && GM.isValidSyntax(parts[0])) {
        parsed.push({ name: parts[1], email: parts[0], ...extras(2) });
      } else if (parts.length === 1 && GM.isValidSyntax(parts[0])) {
        parsed.push({ name: parts[0].split('@')[0], email: parts[0] });
      }
    }
    return parsed;
  }

  /* Friendly fallback when a simple-mode recipient is added with only an email */
  function nameFromEmail(email) {
    const local = String(email || '').split('@')[0] || '';
    const pretty = local
      .replace(/[._\-+]+/g, ' ')
      .trim()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
    return pretty || GM.FALLBACK_NAME;
  }

  /* ---------- Event wiring ---------- */
  function initChecker() {
    el.specificRecipientSelect.addEventListener('change', updateStepperSummary);

    /* Live email validation hint */
    el.newEmail.addEventListener('input', () => {
      const val = el.newEmail.value.trim();
      if (!val) {
        resetLiveHint();
        return;
      }
      const info = checkEmail(val);
      const isDup = state.list.some((r) => normalizeEmail(r.email) === normalizeEmail(val));
      if (isDup) {
        setLiveHint('ALREADY EXISTS IN YOUR LIST (DUPLICATE)', 'warn');
      } else if (info.typoSuggestion) {
        setLiveHint(`DID YOU MEAN ${info.typoSuggestion}?`, 'warn');
      } else if (!info.valid) {
        setLiveHint('INVALID EMAIL FORMAT', 'err');
      } else if (info.kind === 'gmail') {
        setLiveHint('VALID @GMAIL.COM, READY TO SEND', 'ok');
      } else {
        setLiveHint(`VALID ${val.split('@')[1] || 'DOMAIN'}, READY TO SEND`, 'ok');
      }
    });

    /* Add single email */
    el.addGmailForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const typedName = el.newName.value.trim();
      const email = el.newEmail.value.trim();
      const info = checkEmail(email);

      if (!info.valid || (state.devMode && !typedName)) {
        GM.showToast(state.devMode ? 'Please enter a valid name and email address.' : 'Please enter a valid email address.', 'error');
        return;
      }
      const name = typedName || nameFromEmail(email);

      if (info.typoSuggestion) {
        if (confirm(`Possible typo detected in "${email}". Use "${info.typoSuggestion}" instead?`)) {
          const res = addEntries([{ name, email: info.typoSuggestion }]);
          if (res.added > 0) {
            el.newName.value = '';
            el.newEmail.value = '';
            resetLiveHint();
            el.newName.focus();
            GM.showToast(`Added ${info.typoSuggestion}`, 'success');
          } else {
            GM.showToast('That email is already in your list.', 'error');
          }
          return;
        }
      }

      const res = addEntries([{ name, email }]);
      if (res.added > 0) {
        el.newName.value = '';
        el.newEmail.value = '';
        resetLiveHint();
        el.newName.focus();
        GM.showToast(`Added ${normalizeEmail(email)}`, 'success');
      } else {
        GM.showToast('That email is already in your list.', 'error');
      }
    });

    /* Export .TXT */
    el.exportTxtBtn.addEventListener('click', () => {
      if (state.list.length === 0) {
        GM.showToast('List is empty. Nothing to export.', 'error');
        return;
      }
      const lines = state.list.map((r) => `${r.name} | ${normalizeEmail(r.email)}`);
      GM.downloadTextFile('gmailman-recipients.txt', lines.join('\n'));
      GM.showToast(`Exported ${state.list.length} entries to gmailman-recipients.txt`, 'success');
    });

    el.exportEmailsTxtBtn.addEventListener('click', () => {
      if (state.list.length === 0) {
        GM.showToast('List is empty. Nothing to export.', 'error');
        return;
      }
      const lines = state.list.map((r) => normalizeEmail(r.email));
      GM.downloadTextFile('gmailman-emails.txt', lines.join('\n'));
      GM.showToast(`Exported ${state.list.length} email(s) to gmailman-emails.txt`, 'success');
    });

    /* Search & filters */
    el.searchGmails.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderTable();
    });

    el.filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        state.activeFilter = pill.dataset.filter;
        el.filterPills.forEach((p) => p.classList.toggle('active', p === pill));
        renderTable();
      });
    });

    /* Selection */
    el.selectAllCheckbox.addEventListener('change', (e) => {
      const filtered = getFilteredList();
      if (e.target.checked) {
        filtered.forEach((r) => state.selectedEmails.add(normalizeEmail(r.email)));
      } else {
        filtered.forEach((r) => state.selectedEmails.delete(normalizeEmail(r.email)));
      }
      renderTable();
    });

    el.gmailsTbody.addEventListener('change', (e) => {
      if (!e.target.classList.contains('row-checkbox')) return;
      const email = e.target.dataset.email;
      if (e.target.checked) state.selectedEmails.add(email);
      else state.selectedEmails.delete(email);
      updateSelectionControls();
    });

    /* Row actions */
    el.gmailsTbody.addEventListener('click', (e) => {
      const fixBtn = e.target.closest('.row-fix-btn');
      if (fixBtn) {
        fixTypo(fixBtn.dataset.email, fixBtn.dataset.fix);
        return;
      }

      const sendBtn = e.target.closest('.row-send-btn');
      if (sendBtn) {
        const target = state.list.find((r) => normalizeEmail(r.email) === sendBtn.dataset.email);
        if (target) {
          const emailNow = normalizeEmail(target.email);
          if (!checkEmail(emailNow).eligible) {
            GM.showToast('Fix or remove this email before sending.', 'error');
            return;
          }
          if (GM.isSuppressed && GM.isSuppressed(emailNow)) {
            GM.showToast(`${emailNow} is on the suppression list. Remove it there before sending.`, 'error');
            return;
          }
          /* In the simple workspace a row send is a real send, so confirm before leaving the list */
          if (!state.devMode) {
            const subject = (el.emailSubject?.value || '').trim() || 'this email';
            const recipient = target.name ? `${target.name} (${normalizeEmail(target.email)})` : normalizeEmail(target.email);
            if (!confirm(`Send "${subject}" to ${recipient} now?`)) return;
          }
          el.specificRecipientSelect.value = normalizeEmail(target.email);
          el.previewRecipientSelect.value = normalizeEmail(target.email);
          GM.switchTab('compose');
          GM.renderPreview();
          GM.dispatchToGmail([target]);
        }
        return;
      }

      const removeBtn = e.target.closest('.row-remove-btn');
      if (removeBtn) {
        const email = removeBtn.dataset.email;
        if (confirm(`Remove ${email}?`)) removeEmails([email]);
      }
    });

    el.removeSelectedBtn.addEventListener('click', () => {
      const count = state.selectedEmails.size;
      if (count === 0) return;
      if (confirm(`Remove ${count} selected email(s)?`)) {
        removeEmails(Array.from(state.selectedEmails));
      }
    });

    el.sendSelectedBtn.addEventListener('click', () => {
      el.sendTargetMode.value = 'selected';
      GM.switchTab('compose');
      const selected = getTargetRecipientsByMode('selected');
      if (selected.length === 1) {
        el.specificRecipientSelect.value = normalizeEmail(selected[0].email);
        el.previewRecipientSelect.value = normalizeEmail(selected[0].email);
        GM.renderPreview();
      }
      GM.updateRecipientToLabel();
      GM.showToast(`${selected.length} selected recipient(s) will be targeted. Choose a send action above.`, 'info');
    });

    el.resetStatusBtn.addEventListener('click', () => {
      state.list = state.list.map((r) => ({ ...r, sent: false }));
      GM.saveDatabase();
      renderAll();
      GM.showToast('All recipient statuses reset to Pending.', 'success');
    });

    el.clearAllBtn.addEventListener('click', () => {
      if (state.list.length === 0) return;
      if (confirm(`Delete all ${state.list.length} emails from localStorage?`)) {
        state.list = [];
        state.selectedEmails.clear();
        GM.saveDatabase();
        renderAll();
        GM.showToast('Cleared email database.', 'success');
      }
    });

    /* Import modal */
    const closeImport = () => el.importModal.classList.add('hidden');
    el.openImportModalBtn.addEventListener('click', () => el.importModal.classList.remove('hidden'));
    el.closeImportModal.addEventListener('click', closeImport);
    el.cancelImportBtn.addEventListener('click', closeImport);
    el.importModal.addEventListener('click', (e) => {
      if (e.target === el.importModal) closeImport();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.importModal.classList.contains('hidden')) closeImport();
    });

    el.importTxtFile.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      el.importTextarea.value = await file.text();
    });

    el.confirmImportBtn.addEventListener('click', () => {
      const parsed = parseImportLines(el.importTextarea.value);
      if (parsed.length === 0) {
        GM.showToast('No valid email addresses found in the .txt content.', 'error');
        return;
      }

      const modeRadio = document.querySelector('input[name="import-mode"]:checked');
      const replace = Boolean(modeRadio && modeRadio.value === 'replace');
      const res = addEntries(parsed, replace);

      el.importTextarea.value = '';
      el.importTxtFile.value = '';
      const addRadio = document.querySelector('input[name="import-mode"][value="add"]');
      if (addRadio) addRadio.checked = true;

      closeImport();
      GM.showToast(
        `Imported ${res.added} email(s)${res.skipped ? ` (${res.skipped} duplicate/invalid skipped)` : ''}.`,
        'success'
      );
    });
  }

  Object.assign(GM, {
    initChecker,
    renderAll,
    renderStats,
    renderTable,
    addEntries,
    removeEmails,
    fixTypo,
    getFilteredList,
    getTargetRecipientsByMode,
    markRecipientsSent,
    populateRecipientDropdowns,
  });
})();
