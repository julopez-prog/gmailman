/* ============================================================
   G-MAILMAN - FILE ATTACHMENTS (COMPOSER, PREVIEW, 25 MB LIMIT)
   Any file type, shown in the email as a file card or a button.
   Actual attachments travel in the MIME message built by sender.js.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  if (!state || !el) return;
  const { escapeHtml } = GM;

  const MAX_BYTES = 25 * 1024 * 1024;
  const MB = 1024 * 1024;
  const MIME_BY_EXT = {
    pdf: 'application/pdf',
    zip: 'application/zip',
    rar: 'application/vnd.rar',
    '7z': 'application/x-7z-compressed',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    csv: 'text/csv',
    txt: 'text/plain',
    json: 'application/json',
    xml: 'application/xml',
    rtf: 'application/rtf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    html: 'text/html',
  };

  let initialized = false;
  let editingId = null;
  let lastAutoLabel = '';

  function formatMb(bytes) {
    const value = Math.max(0, Number(bytes) || 0) / MB;
    if (value > 0 && value < 0.01) return '<0.01';
    return value.toFixed(2);
  }

  function extensionFor(name) {
    const match = /\.([a-z0-9]{1,8})$/i.exec(String(name || '').trim());
    return match ? match[1].toLowerCase() : '';
  }

  function fileBadge(name) {
    const ext = extensionFor(name);
    return ext ? ext.slice(0, 5).toUpperCase() : 'FILE';
  }

  function normalizeMime(mime, name) {
    const clean = String(mime || '').split(';')[0].trim().toLowerCase();
    if (/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(clean)) return clean;
    return MIME_BY_EXT[extensionFor(name)] || 'application/octet-stream';
  }

  function makeAutoLabel(name) {
    return `Open ${String(name || 'file')}`;
  }

  function getEditing() {
    return editingId ? state.attachments.find((att) => att.id === editingId) || null : null;
  }

  function selectedFile() {
    return el.fileInput && el.fileInput.files ? el.fileInput.files[0] || null : null;
  }

  function totalBytes(list = state.attachments) {
    return (Array.isArray(list) ? list : []).reduce((sum, att) => sum + (Number(att && att.size) || 0), 0);
  }

  function base64ByteLength(value) {
    const clean = String(value || '').replace(/\s+/g, '');
    if (!clean) return 0;
    let padding = 0;
    if (clean.endsWith('==')) padding = 2;
    else if (clean.endsWith('=')) padding = 1;
    return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
  }

  function utf8ByteLength(value) {
    const text = String(value ?? '');
    try {
      return new TextEncoder().encode(text).length;
    } catch {
      try { return unescape(encodeURIComponent(text)).length; } catch { return text.length; }
    }
  }

  function draftSizeInfo(source = {}) {
    const html = source.html !== undefined ? String(source.html || '') : String((el.richEditor && el.richEditor.innerHTML) || '');
    const subject = source.subject !== undefined ? String(source.subject || '') : String((el.emailSubject && el.emailSubject.value) || '');
    const cc = source.cc !== undefined ? String(source.cc || '') : String((el.ccInput && el.ccInput.value) || state.cc || '');
    const bcc = source.bcc !== undefined ? String(source.bcc || '') : String((el.bccInput && el.bccInput.value) || state.bcc || '');
    const attachments = Array.isArray(source.attachments)
      ? source.attachments
      : (source.html !== undefined ? [] : (Array.isArray(state.attachments) ? state.attachments : []));
    let embeddedBytes = 0;
    const htmlWithoutImages = html.replace(/src="data:image\/[^;"]+;base64,([^"]+)"/gi, (_, b64) => {
      embeddedBytes += base64ByteLength(b64);
      return 'src=""';
    });
    const textBytes = utf8ByteLength(`${subject}\n${cc}\n${bcc}\n${htmlWithoutImages}`);
    const attachmentBytes = totalBytes(attachments);
    const total = textBytes + embeddedBytes + attachmentBytes;
    return {
      textBytes,
      embeddedBytes,
      attachmentBytes,
      totalBytes: total,
      totalMb: formatMb(total),
      textMb: formatMb(textBytes),
      embeddedMb: formatMb(embeddedBytes),
      attachmentMb: formatMb(attachmentBytes),
      attachmentCount: attachments.length,
    };
  }

  function updateDraftSizeLabel() {
    if (!el.draftSizeLabel) return;
    const info = draftSizeInfo();
    const label = `DRAFT SIZE: ${info.totalMb} MB`;
    const title = `Estimated draft size: message ${info.textMb} MB, embedded images ${info.embeddedMb} MB, attachments ${info.attachmentMb} MB.`;
    if (el.draftSizeLabel.textContent !== label) el.draftSizeLabel.textContent = label;
    if (el.draftSizeLabel.title !== title) el.draftSizeLabel.title = title;
  }

  function limitErrorFor(list) {
    const items = Array.isArray(list) ? list : [];
    const badFile = items.find((att) => att && Number(att.size) >= MAX_BYTES);
    if (badFile) {
      return `"${badFile.name || 'This file'}" is ${formatMb(badFile.size)} MB. Gmail requires each file to be below 25 MB.`;
    }
    const total = totalBytes(items);
    if (total >= MAX_BYTES) {
      return `Attachments total ${formatMb(total)} MB. Gmail requires the total below 25 MB.`;
    }
    return '';
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Could not read file'));
      reader.readAsDataURL(file);
    });
  }

  function buildBlockHtml(att) {
    const id = escapeHtml(att.id);
    const name = escapeHtml(att.name);
    const size = formatMb(att.size);
    if (att.mode === 'button') {
      const label = escapeHtml(att.label || makeAutoLabel(att.name));
      return (
        `<div data-gm-attachment="${id}" data-gm-attachment-mode="button" contenteditable="false" style="margin: 14px 0; text-align: center;">` +
          `<span style="display: inline-block; background-color: #171717; color: #ffffff; font-family: Arial, Helvetica, sans-serif; font-size: 14px; font-weight: 700; line-height: 1.3; text-decoration: none; padding: 12px 26px; border-radius: 8px;">${label}</span>` +
        `</div>`
      );
    }
    const badge = escapeHtml(fileBadge(att.name));
    return (
      `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" data-gm-attachment="${id}" data-gm-attachment-mode="card" contenteditable="false" style="margin: 14px 0; background-color: #f6f6f7; border: 1px solid #e5e5e5; border-collapse: separate; border-radius: 10px;">` +
        `<tr>` +
          `<td width="58" valign="middle" style="padding: 12px 0 12px 14px;">` +
            `<span style="display: inline-block; background-color: #171717; color: #ffffff; font-family: Arial, Helvetica, sans-serif; font-size: 12px; font-weight: 700; letter-spacing: 0.5px; padding: 8px 7px; border-radius: 6px;">${badge}</span>` +
          `</td>` +
          `<td valign="middle" style="padding: 12px 14px 12px 12px; font-family: Arial, Helvetica, sans-serif;">` +
            `<div style="font-size: 14px; font-weight: 700; color: #171717; line-height: 1.35;">${name}</div>` +
            `<div style="font-size: 12px; color: #6b7280; margin-top: 3px;">${size} MB estimated / Attached file</div>` +
          `</td>` +
        `</tr>` +
      `</table>`
    );
  }

  function findBlocks(id) {
    if (!el.richEditor) return [];
    return Array.from(el.richEditor.querySelectorAll('[data-gm-attachment]'))
      .filter((node) => node.getAttribute('data-gm-attachment') === id);
  }

  function pruneOrphanBlocks() {
    if (!el.richEditor) return;
    const ids = new Set((state.attachments || []).map((att) => att.id));
    el.richEditor.querySelectorAll('[data-gm-attachment]').forEach((node) => {
      if (!ids.has(node.getAttribute('data-gm-attachment'))) node.remove();
    });
  }

  function candidateState() {
    const file = selectedFile();
    const editing = getEditing();
    const candidate = file
      ? { name: file.name || 'file', size: Number(file.size) || 0 }
      : (editing ? { name: editing.name, size: Number(editing.size) || 0 } : null);
    const baseList = state.attachments.filter((att) => !editing || att.id !== editing.id);
    const baseTotal = totalBytes(baseList);
    const nextTotal = candidate ? baseTotal + candidate.size : baseTotal;
    const overFile = Boolean(candidate && candidate.size >= MAX_BYTES);
    const overTotal = Boolean(candidate && nextTotal >= MAX_BYTES);
    return { file, editing, candidate, baseTotal, nextTotal, overFile, overTotal };
  }

  function updateFormState() {
    if (!el.popoverFile) return;
    const info = candidateState();
    el.fileSizeEstimate.textContent = info.candidate
      ? `Estimated size: ${formatMb(info.candidate.size)} MB`
      : 'Estimated size: 0.00 MB';
    el.fileTotalEstimate.textContent = `Attachments total: ${formatMb(info.nextTotal)} MB / 25 MB limit`;
    el.fileTotalEstimate.classList.toggle('is-over', info.overTotal);
    let warning = 'Gmail requires each file to be below 25 MB. Files at or above the 25MB limit will not attach or send.';
    if (!info.candidate) {
      warning = 'Choose a file to see its estimated size. Gmail requires each file to be below 25 MB.';
    } else if (info.overFile) {
      warning = `This file is ${formatMb(info.candidate.size)} MB. Gmail requires each file to be below 25 MB. Choose a smaller file.`;
    } else if (info.overTotal) {
      warning = `With this file, attachments total ${formatMb(info.nextTotal)} MB. Gmail requires the total below 25 MB. Remove or replace another file first.`;
    }
    el.fileSizeWarning.textContent = warning;
    el.fileSizeBox.classList.toggle('is-over', Boolean(info.overFile || info.overTotal));
    el.fileSizeBox.classList.toggle('is-empty', !info.candidate);
    el.confirmFileBtn.disabled = !info.candidate || info.overFile || info.overTotal;
  }

  function syncModeUI() {
    const isButton = el.fileModeSelect.value === 'button';
    el.fileLabelField.classList.toggle('hidden', !isButton);
    if (isButton) {
      const info = candidateState();
      if (info.candidate) {
        const auto = makeAutoLabel(info.candidate.name);
        const current = el.fileLabelInput.value.trim();
        if (!current || current === lastAutoLabel) el.fileLabelInput.value = auto;
        lastAutoLabel = auto;
      }
    }
  }

  function updateAutoLabelFor(name) {
    const auto = makeAutoLabel(name);
    const current = el.fileLabelInput.value.trim();
    if (!current || current === lastAutoLabel) el.fileLabelInput.value = auto;
    lastAutoLabel = auto;
  }

  function openNew() {
    GM.closeAllPopovers();
    editingId = null;
    lastAutoLabel = '';
    setPopoverHeading('Attach a File', 'ATTACH FILE →');
    el.fileInput.value = '';
    el.fileModeSelect.value = 'card';
    el.fileLabelInput.value = '';
    el.fileLabelInput.placeholder = 'e.g. Open report.pdf';
    el.fileEditHint.textContent = '';
    el.fileEditHint.classList.add('hidden');
    syncModeUI();
    updateFormState();
    el.popoverFile.classList.remove('hidden');
    el.popoverFile.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    el.fileInput.focus({ preventScroll: true });
  }

  function openEditor(id) {
    const att = state.attachments.find((item) => item.id === id);
    if (!att) return;
    GM.closeAllPopovers();
    editingId = att.id;
    lastAutoLabel = makeAutoLabel(att.name);
    setPopoverHeading('Edit File', 'SAVE FILE →');
    el.fileInput.value = '';
    el.fileModeSelect.value = att.mode === 'button' ? 'button' : 'card';
    el.fileLabelInput.value = att.label || lastAutoLabel;
    el.fileLabelInput.placeholder = `Leave blank to use ${lastAutoLabel}`;
    el.fileEditHint.textContent = `Current file: ${att.name} (${formatMb(att.size)} MB estimated). Choose a new file only to replace it.`;
    el.fileEditHint.classList.remove('hidden');
    syncModeUI();
    updateFormState();
    el.popoverFile.classList.remove('hidden');
    el.popoverFile.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    if (el.fileModeSelect.value === 'button') el.fileLabelInput.focus();
    else el.fileModeSelect.focus();
  }

  function setPopoverHeading(title, confirmText) {
    const titleEl = el.popoverFile ? el.popoverFile.querySelector('.popover-title') : null;
    if (titleEl) titleEl.textContent = title;
    if (el.confirmFileBtn) el.confirmFileBtn.textContent = confirmText;
  }

  function resetEditor() {
    editingId = null;
    lastAutoLabel = '';
    if (el.popoverFile) el.popoverFile.classList.add('hidden');
    if (el.fileInput) el.fileInput.value = '';
    if (el.fileEditHint) {
      el.fileEditHint.textContent = '';
      el.fileEditHint.classList.add('hidden');
    }
    setPopoverHeading('Attach a File', 'ATTACH FILE →');
  }

  function renderAttachmentTray() {
    if (!el.attachmentTray || !el.attachmentList) return;
    const list = Array.isArray(state.attachments) ? state.attachments : [];
    el.attachmentTray.classList.toggle('hidden', list.length === 0);
    if (list.length === 0) {
      el.attachmentList.innerHTML = '';
      if (el.attachmentTotal) el.attachmentTotal.textContent = 'TOTAL 0.00 MB / 25 MB LIMIT';
      return;
    }
    const total = totalBytes(list);
    const hasOver = list.some((att) => Number(att.size) >= MAX_BYTES) || total >= MAX_BYTES;
    if (el.attachmentTotal) {
      el.attachmentTotal.textContent = `TOTAL ${formatMb(total)} MB / 25 MB LIMIT`;
      el.attachmentTotal.classList.toggle('is-over', hasOver);
    }
    if (el.attachmentWarning) {
      el.attachmentWarning.textContent = hasOver
        ? 'One or more files are at or above the 25 MB limit. Gmail will not send this message until you remove or replace them.'
        : 'Gmail requires each file to be below 25 MB for email to send correctly.';
      el.attachmentWarning.classList.toggle('is-over', hasOver);
    }
    el.attachmentList.innerHTML = list.map((att) => {
      const over = Number(att.size) >= MAX_BYTES;
      const modeLabel = att.mode === 'button' ? 'Button' : 'File card';
      return (
        `<div class="attachment-chip${over ? ' is-over' : ''}" data-attachment-id="${escapeHtml(att.id)}">` +
          `<span class="attachment-chip-badge" aria-hidden="true">${escapeHtml(fileBadge(att.name))}</span>` +
          `<span class="attachment-chip-copy">` +
            `<strong title="${escapeHtml(att.name)}">${escapeHtml(att.name)}</strong>` +
            `<span>${escapeHtml(formatMb(att.size))} MB estimated / ${modeLabel}${over ? ' / OVER 25 MB LIMIT' : ''}</span>` +
          `</span>` +
          `<span class="attachment-chip-actions">` +
            `<button type="button" class="attachment-chip-btn" data-attachment-edit="${escapeHtml(att.id)}" title="Edit how this file appears">EDIT</button>` +
            `<button type="button" class="attachment-chip-btn attachment-chip-btn--danger" data-attachment-remove="${escapeHtml(att.id)}" title="Remove this attachment">REMOVE</button>` +
          `</span>` +
        `</div>`
      );
    }).join('');
  }

  function removeAttachment(id) {
    const att = state.attachments.find((item) => item.id === id);
    if (!att) return;
    state.attachments = state.attachments.filter((item) => item.id !== id);
    findBlocks(id).forEach((node) => node.remove());
    if (editingId === id) GM.closeAllPopovers();
    renderAttachmentTray();
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    if (GM.renderPreview) GM.renderPreview();
    if (GM.showToast) GM.showToast(`Removed ${att.name} from attachments.`, 'info');
  }

  function clearAttachments() {
    state.attachments = [];
    if (editingId) resetEditor();
    renderAttachmentTray();
  }

  function restoreAttachments(list) {
    const clean = (Array.isArray(list) ? list : [])
      .filter((att) => att && typeof att === 'object' && typeof att.dataUrl === 'string' && /^data:/i.test(att.dataUrl))
      .map((att, index) => {
        const name = String(att.name || `file_${index + 1}`);
        return {
          id: String(att.id || `att_restored_${Date.now()}_${index}`),
          name,
          size: Math.max(0, Number(att.size) || 0),
          mime: normalizeMime(att.mime, name),
          dataUrl: att.dataUrl,
          mode: att.mode === 'button' ? 'button' : 'card',
          label: String(att.label || makeAutoLabel(name)),
        };
      });
    state.attachments = clean;
    renderAttachmentTray();
    return clean;
  }

  function buildPreviewNotice() {
    const list = Array.isArray(state.attachments) ? state.attachments : [];
    if (list.length === 0) return '';
    const total = totalBytes(list);
    const limitError = limitErrorFor(list);
    const rows = list.map((att) => {
      const over = Number(att.size) >= MAX_BYTES;
      return (
        `<tr>` +
          `<td width="44" valign="top" style="padding: 8px 10px 8px 0;">` +
            `<span style="display: inline-block; background-color: ${over ? '#b91c1c' : '#171717'}; color: #ffffff; font-family: Arial, Helvetica, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.4px; padding: 5px 6px; border-radius: 5px;">${escapeHtml(fileBadge(att.name))}</span>` +
          `</td>` +
          `<td valign="top" style="padding: 6px 0; font-family: Arial, Helvetica, sans-serif;">` +
            `<div style="font-size: 13px; font-weight: 700; color: #171717; line-height: 1.35;">${escapeHtml(att.name)}</div>` +
            `<div style="font-size: 11px; color: ${over ? '#b91c1c' : '#6b7280'}; margin-top: 2px;">${escapeHtml(formatMb(att.size))} MB estimated / ${att.mode === 'button' ? 'Shown as button' : 'Shown as file card'}</div>` +
          `</td>` +
        `</tr>`
      );
    }).join('');
    const limitLine = limitError
      ? `<div style="font-size: 11px; font-weight: 700; color: #b91c1c; margin-top: 8px;">${escapeHtml(limitError)}</div>`
      : `<div style="font-size: 11px; color: #6b7280; margin-top: 8px;">Gmail requires each file to be below 25 MB.</div>`;
    return (
      `<div data-gm-preview-attachments="1" style="max-width: 600px; margin: 0 auto; padding: 0 10px 18px; background-color: transparent; font-family: Arial, Helvetica, sans-serif;">` +
        `<div style="background-color: #f6f6f7; border: 1px solid #e5e5e5; border-radius: 12px; padding: 12px 14px;">` +
          `<div style="font-size: 11px; font-weight: 700; letter-spacing: 1.1px; color: #6b7280; text-transform: uppercase; margin-bottom: 6px;">Attachments (${list.length}) / ${escapeHtml(formatMb(total))} MB estimated</div>` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">${rows}</table>` +
          limitLine +
        `</div>` +
      `</div>`
    );
  }

  async function confirmFile() {
    if (el.confirmFileBtn.disabled) return;
    const info = candidateState();
    if (!info.candidate) {
      GM.showToast('Choose a file to attach.', 'error');
      return;
    }
    if (info.overFile || info.overTotal) {
      updateFormState();
      GM.showToast('Gmail requires files to be below 25 MB. Choose a smaller file.', 'error');
      return;
    }
    const editing = info.editing;
    const mode = el.fileModeSelect.value === 'button' ? 'button' : 'card';
    let dataUrl = editing ? editing.dataUrl : '';
    let name = editing ? editing.name : '';
    let size = editing ? Number(editing.size) || 0 : 0;
    let mime = editing ? normalizeMime(editing.mime, editing.name) : 'application/octet-stream';

    if (info.file) {
      try {
        dataUrl = await readFileAsDataUrl(info.file);
      } catch {
        GM.showToast('Could not read that file. Try another file.', 'error');
        return;
      }
      name = info.file.name || 'file';
      size = Number(info.file.size) || 0;
      mime = normalizeMime(info.file.type, name);
    }
    if (!dataUrl || !/^data:/i.test(dataUrl)) {
      GM.showToast('Choose a file to attach.', 'error');
      return;
    }

    let label = el.fileLabelInput.value.trim();
    if (!label || label === lastAutoLabel || (editing && label === makeAutoLabel(editing.name))) {
      label = makeAutoLabel(name);
    }

    if (editing) {
      editing.name = name;
      editing.size = size;
      editing.mime = mime;
      editing.dataUrl = dataUrl;
      editing.mode = mode;
      editing.label = label;
      const blocks = findBlocks(editing.id);
      if (blocks.length > 0) {
        blocks.forEach((node) => {
          node.outerHTML = buildBlockHtml(editing);
        });
      } else if (GM.insertHtmlAtCaret) {
        GM.insertHtmlAtCaret(buildBlockHtml(editing));
      }
    } else {
      const att = {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name,
        size,
        mime,
        dataUrl,
        mode,
        label,
      };
      state.attachments.push(att);
      if (GM.insertHtmlAtCaret) GM.insertHtmlAtCaret(buildBlockHtml(att));
    }

    renderAttachmentTray();
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    if (GM.renderPreview) GM.renderPreview();
    GM.closeAllPopovers();
    if (GM.showToast) {
      GM.showToast(
        editing
          ? `Updated ${name} (${formatMb(size)} MB estimated).`
          : `Attached ${name} (${formatMb(size)} MB estimated).`,
        'success'
      );
    }
  }

  function initAttachments() {
    if (initialized) return;
    initialized = true;

    el.tbFileBtn?.addEventListener('click', () => {
      if (el.popoverFile && !el.popoverFile.classList.contains('hidden') && !editingId) {
        GM.closeAllPopovers();
        return;
      }
      openNew();
    });

    el.fileInput?.addEventListener('change', () => {
      const file = selectedFile();
      if (file) updateAutoLabelFor(file.name || 'file');
      updateFormState();
    });

    el.fileModeSelect?.addEventListener('change', () => {
      syncModeUI();
      updateFormState();
    });

    el.confirmFileBtn?.addEventListener('click', confirmFile);

    el.attachmentList?.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-attachment-edit]');
      if (editBtn) {
        openEditor(editBtn.getAttribute('data-attachment-edit'));
        return;
      }
      const removeBtn = e.target.closest('[data-attachment-remove]');
      if (removeBtn) removeAttachment(removeBtn.getAttribute('data-attachment-remove'));
    });

    renderAttachmentTray();
  }

  GM.attachments = {
    MAX_BYTES,
    init: initAttachments,
    openNew,
    openEditor,
    resetEditor,
    renderTray: renderAttachmentTray,
    remove: removeAttachment,
    clear: clearAttachments,
    restore: restoreAttachments,
    pruneOrphans: pruneOrphanBlocks,
    buildBlockHtml,
    buildPreviewNotice,
    formatMb,
    totalBytes,
    draftSizeInfo,
    limitError: limitErrorFor,
    readFileAsDataUrl,
  };

  GM.initAttachments = initAttachments;
  GM.getDraftSizeInfo = draftSizeInfo;
  GM.updateDraftSizeLabel = updateDraftSizeLabel;
  GM.getAttachmentLimitError = limitErrorFor;
  GM.buildAttachmentPreviewHtml = buildPreviewNotice;
  GM.restoreAttachments = restoreAttachments;
  GM.pruneOrphanAttachments = pruneOrphanBlocks;
  GM.clearAttachments = clearAttachments;
  GM.renderAttachmentTray = renderAttachmentTray;
  GM.formatAttachmentMb = formatMb;
})();
