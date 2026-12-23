/* ============================================================
   G-MAILMAN - FILE ATTACHMENTS (LINK CARDS, RESIZE, DRAG DROP)
   Any file type, below 25 MB each and 25 MB total.
   Every block links to a Google Drive or other URL when supplied.
   Real attachments travel in the MIME message built by sender.js.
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
    ogg: 'audio/ogg',
    oga: 'audio/ogg',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    flac: 'audio/flac',
    opus: 'audio/opus',
    weba: 'audio/webm',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    m4v: 'video/x-m4v',
    ogv: 'video/ogg',
    '3gp': 'video/3gpp',
    html: 'text/html',
  };

  const AUDIO_EXT = new Set(['mp3', 'wav', 'ogg', 'oga', 'm4a', 'aac', 'flac', 'opus', 'weba']);
  const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv', '3gp']);
  const DOC_EXT = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'rtf', 'txt', 'csv']);
  const VALID_MODES = ['preview', 'card', 'button', 'audio', 'video'];

  let initialized = false;
  let editingId = null;
  let lastAutoLabel = '';
  let droppedFile = null;
  let selectedAttBlock = null;
  let attOverlay = null;
  let attDragState = null;
  let outgoingCacheSource = '';
  let outgoingCacheHtml = '';

  /* ---------- Small helpers ---------- */
  function formatMb(bytes) {
    const value = Math.max(0, Number(bytes) || 0) / MB;
    if (value > 0 && value < 0.01) return '<0.01';
    return value.toFixed(2);
  }

  function formatAudioTime(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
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
    if (droppedFile) return droppedFile;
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

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Could not read file'));
      reader.readAsDataURL(file);
    });
  }

  function fileCategory(name, mime) {
    const ext = extensionFor(name);
    const clean = normalizeMime(mime, name);
    if (/^audio\//.test(clean) || AUDIO_EXT.has(ext)) return 'audio';
    if (/^video\//.test(clean) || VIDEO_EXT.has(ext)) return 'video';
    if (ext === 'pdf' || clean === 'application/pdf') return 'pdf';
    if (DOC_EXT.has(ext)) return 'doc';
    return 'file';
  }

  function normalizeFileLink(value) {
    let raw = String(value || '').trim();
    if (!raw) return '';
    if (/^[a-zA-Z0-9_-]{20,}$/.test(raw) && GM.parseDriveId) {
      const id = GM.parseDriveId(raw);
      if (id) raw = `https://drive.google.com/file/d/${id}/view`;
    }
    if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`;
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      return null;
    }
    if (!/^https?:$/i.test(parsed.protocol)) return null;
    return parsed.href;
  }

  function safeLinkFor(att) {
    return normalizeFileLink(att && att.link) || '';
  }

  function openAttachmentLink(link) {
    const safe = normalizeFileLink(link);
    if (!safe) {
      if (GM.showToast) GM.showToast('Add a Google Drive or file link with EDIT first.', 'info');
      return false;
    }
    window.open(safe, '_blank', 'noopener');
    return true;
  }

  function clampDimension(value, min, max) {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number) || number < min) return 0;
    return Math.min(max, number);
  }

  function modeLabelFor(category, mode) {
    if (mode === 'preview') return category === 'pdf' ? 'PDF link preview' : 'Linked file preview';
    if (mode === 'audio') return 'Audio link (waveform)';
    if (mode === 'video') return 'Video link (poster)';
    if (mode === 'button') return 'Button (link)';
    return 'File card (link)';
  }

  function allowedModesFor(category) {
    if (category === 'audio') return ['audio', 'card', 'button'];
    if (category === 'video') return ['video', 'card', 'button'];
    return ['preview', 'card', 'button'];
  }

  function defaultModeFor(category) {
    if (category === 'audio') return 'audio';
    if (category === 'video') return 'video';
    if (category === 'pdf' || category === 'doc') return 'preview';
    return 'card';
  }

  function normalizeAttachmentMode(att) {
    const category = fileCategory(att && att.name, att && att.mime);
    const allowed = allowedModesFor(category);
    let mode = String((att && att.mode) || '');
    if (mode === 'embed') mode = 'preview';
    return allowed.includes(mode) ? mode : defaultModeFor(category);
  }

  function selectedOrEditingCategory() {
    const file = selectedFile();
    const editing = getEditing();
    if (file) return fileCategory(file.name || 'file', file.type);
    if (editing) return fileCategory(editing.name, editing.mime);
    return 'file';
  }

  function setFileModeOptions(category, desired) {
    if (!el.fileModeSelect) return;
    const allowed = allowedModesFor(category);
    const mode = allowed.includes(desired) ? desired : defaultModeFor(category);
    el.fileModeSelect.innerHTML = allowed
      .map((value) => `<option value="${value}">${escapeHtml(modeLabelFor(category, value))}</option>`)
      .join('');
    el.fileModeSelect.value = mode;
  }

  function syncModeOptionsForFile(autoPick = false) {
    const category = selectedOrEditingCategory();
    const editing = getEditing();
    const current = el.fileModeSelect && el.fileModeSelect.value ? el.fileModeSelect.value : ((editing && editing.mode) || 'card');
    let desired = current;
    if (autoPick && selectedFile()) {
      if (category === 'audio') desired = 'audio';
      else if (category === 'video') desired = 'video';
      else if (category === 'pdf' || category === 'doc') desired = 'preview';
      else desired = 'card';
    }
    setFileModeOptions(category, desired);
  }

  function findAttachment(id) {
    return (state.attachments || []).find((item) => item.id === id) || null;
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

  /* ---------- Draft size and limits ---------- */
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

  /* ---------- Link block HTML (used in editor, preview and sent Gmail) ---------- */
  function linkAttrs(link) {
    return `href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer"`;
  }

  function defaultWidthForMode(mode) {
    if (mode === 'card') return 600;
    if (mode === 'audio') return 460;
    if (mode === 'video') return 520;
    if (mode === 'button') return 560;
    return 560;
  }

  function defaultHeightForMode(mode) {
    if (mode === 'audio') return 56;
    if (mode === 'video') return 280;
    if (mode === 'preview') return 240;
    return 0;
  }

  function buildPreviewMode(att, link, name, size, badge) {
    const panelH = clampDimension(att.height, 90, 1200) || defaultHeightForMode('preview');
    const paddingTop = Math.max(16, Math.round((panelH - 108) / 2));
    const openPill = link
      ? `<a data-gm-attachment-open="1" ${linkAttrs(link)} style="display:inline-block; background-color:#171717; color:#ffffff; font-size:10px; font-weight:700; letter-spacing:0.4px; padding:6px 10px; border-radius:5px; text-decoration:none;">OPEN FILE</a>`
      : `<span style="display:inline-block; background-color:#6b7280; color:#ffffff; font-size:10px; font-weight:700; letter-spacing:0.4px; padding:6px 10px; border-radius:5px;">ATTACHED</span>`;
    const panelStyle = `display:block; width:100%; height:${panelH}px; box-sizing:border-box; background-color:#eef2f7; padding:${paddingTop}px 22px 22px 22px; text-align:center; text-decoration:none; color:#171717;`;
    const inner =
      `<span style="display:inline-block; background-color:#b91c1c; color:#ffffff; font-size:12px; font-weight:700; line-height:1; padding:8px 10px; border-radius:5px;">${badge}</span>` +
      `<div style="font-size:15px; font-weight:800; line-height:1.3; margin-top:10px; color:#171717;">Open ${badge} file</div>` +
      `<div style="font-size:11px; line-height:1.5; color:#6b7280; margin-top:5px; max-width:340px; margin-left:auto; margin-right:auto;">${link ? 'Opens the shared Google Drive or file link.' : 'No shared link set. The attached file is available in the attachment tray.'}</div>`;
    const panel = link
      ? `<a data-gm-attachment-open="1" data-gm-resize-surface="preview" ${linkAttrs(link)} style="${panelStyle}">${inner}</a>`
      : `<div data-gm-attachment-open="1" data-gm-resize-surface="preview" style="${panelStyle}">${inner}</div>`;
    return (
      `<div style="border:1px solid #d4d4d8; border-radius:12px; overflow:hidden; background-color:#ffffff;">` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse; background-color:#f3f4f6;">` +
          `<tr>` +
            `<td style="padding:10px 12px; font-size:12px; font-weight:700; line-height:1.4; color:#171717; overflow-wrap:anywhere;">${name}</td>` +
            `<td width="1" align="right" style="padding:10px 12px; white-space:nowrap;">${openPill}</td>` +
          `</tr>` +
        `</table>` +
        panel +
      `</div>` +
      `<div style="font-size:11px; line-height:1.5; color:#6b7280; margin-top:5px; text-align:center; overflow-wrap:anywhere;">${name} / ${size} MB estimated / Linked file preview</div>`
    );
  }

  function buildCardMode(att, link, name, size, badge) {
    const customHeight = clampDimension(att.height, 40, 1200);
    const style = `display:block; width:100%; box-sizing:border-box; text-decoration:none; color:inherit; ${customHeight ? `min-height:${customHeight}px;` : ''}`;
    const inner =
      `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f6f6f7; border:1px solid #e5e5e5; border-collapse:separate; border-radius:10px;">` +
        `<tr>` +
          `<td width="58" valign="middle" style="padding:12px 0 12px 14px;">` +
            `<span style="display:inline-block; background-color:#171717; color:#ffffff; font-family:Arial,Helvetica,sans-serif; font-size:12px; font-weight:700; letter-spacing:0.5px; padding:8px 7px; border-radius:6px;">${badge}</span>` +
          `</td>` +
          `<td valign="middle" style="padding:12px 12px 12px 12px; font-family:Arial,Helvetica,sans-serif;">` +
            `<div style="font-size:14px; font-weight:700; color:#171717; line-height:1.35; overflow-wrap:anywhere;">${name}</div>` +
            `<div style="font-size:12px; color:#6b7280; margin-top:3px;">${size} MB estimated / Attached file</div>` +
          `</td>` +
          `<td valign="middle" align="right" style="padding:12px 14px; white-space:nowrap;">` +
            `<span style="display:inline-block; background-color:${link ? '#171717' : '#6b7280'}; color:#ffffff; font-family:Arial,Helvetica,sans-serif; font-size:10px; font-weight:700; letter-spacing:0.4px; padding:6px 9px; border-radius:5px;">${link ? 'OPEN' : 'FILE'}</span>` +
          `</td>` +
        `</tr>` +
      `</table>`;
    return link
      ? `<a data-gm-attachment-open="1" data-gm-resize-surface="card" ${linkAttrs(link)} style="${style}">${inner}</a>`
      : `<div data-gm-attachment-open="1" data-gm-resize-surface="card" style="${style}">${inner}</div>`;
  }

  function buildButtonMode(att, link, label) {
    const customHeight = clampDimension(att.height, 34, 1200);
    const style = `display:block; width:100%; box-sizing:border-box; background-color:#171717; color:#ffffff; font-family:Arial,Helvetica,sans-serif; font-size:14px; font-weight:700; line-height:1.3; text-align:center; text-decoration:none; padding:12px 22px; border-radius:8px; ${customHeight ? `min-height:${customHeight}px;` : ''}`;
    return link
      ? `<a data-gm-attachment-open="1" data-gm-resize-surface="button" ${linkAttrs(link)} style="${style}">${label}</a>`
      : `<div data-gm-attachment-open="1" data-gm-resize-surface="button" style="${style}">${label}</div>`;
  }

  function buildAudioMode(att, link, name, size) {
    const pillH = clampDimension(att.height, 44, 1200) || defaultHeightForMode('audio');
    const time = formatAudioTime(att.duration || 0);
    const bars = [12, 20, 28, 16, 32, 24, 36, 18, 26, 32, 14, 22, 30, 18, 34, 24, 32, 16, 28, 22, 34, 18, 26, 30, 20, 14, 10]
      .map((height) => `<span style="display:inline-block; width:2px; height:${height}px; background-color:#111827; border-radius:2px; margin:0 1px; vertical-align:middle;"></span>`)
      .join('');
    const triangle = link
      ? `<a data-gm-attachment-open="1" ${linkAttrs(link)} aria-label="Open audio link for ${name}" style="display:inline-block; width:32px; height:32px; line-height:32px; text-align:center; border-radius:50%; background-color:#171717; color:#ffffff; font-size:13px; text-decoration:none;">▶</a>`
      : `<span data-gm-attachment-open="1" aria-label="Audio attached" style="display:inline-block; width:32px; height:32px; line-height:32px; text-align:center; border-radius:50%; background-color:#171717; color:#ffffff; font-size:13px;">▶</span>`;
    return (
      `<div data-gm-resize-surface="audio" style="height:${pillH}px; box-sizing:border-box; background-color:#f3f4f6; border:1px solid #d4d4d8; border-radius:999px; overflow:hidden;">` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width:100%; height:100%; border-collapse:collapse;">` +
          `<tr>` +
            `<td width="46" valign="middle" align="center" style="padding:6px 0 6px 12px;">${triangle}</td>` +
            `<td valign="middle" style="padding:6px 8px;">` +
              `<span aria-hidden="true" style="display:block; height:36px; line-height:36px; white-space:nowrap; overflow:hidden;">${bars}</span>` +
            `</td>` +
            `<td width="48" valign="middle" align="right" style="padding:6px 14px 6px 0; font-family:Arial,Helvetica,sans-serif; font-size:12px; font-weight:700; color:#374151; white-space:nowrap;">${time}</td>` +
          `</tr>` +
        `</table>` +
      `</div>` +
      `<div style="font-size:11px; line-height:1.5; color:#6b7280; margin-top:5px; text-align:center; overflow-wrap:anywhere;">${name} / ${size} MB estimated / Linked audio</div>`
    );
  }

  function buildVideoMode(att, link, name, size) {
    const stageH = clampDimension(att.height, 110, 1200) || defaultHeightForMode('video');
    const paddingTop = Math.max(18, Math.round((stageH - 112) / 2));
    const style = `display:block; width:100%; height:${stageH}px; box-sizing:border-box; background-color:#0b0b0f; border-radius:12px; padding:${paddingTop}px 24px 20px 24px; text-align:center; text-decoration:none; color:#ffffff; overflow:hidden;`;
    const inner =
      `<span style="display:inline-block; width:52px; height:52px; line-height:52px; border-radius:50%; background-color:#171717; color:#ffffff; font-size:20px; text-align:center;">▶</span>` +
      `<div style="font-family:Arial,Helvetica,sans-serif; font-size:13px; font-weight:700; line-height:1.3; margin-top:10px; color:#ffffff;">Play video</div>` +
      `<div style="font-family:Arial,Helvetica,sans-serif; font-size:11px; line-height:1.5; color:#cbd5e1; margin-top:4px;">${link ? 'Opens the shared Google Drive or file link.' : 'No shared link set. The attached video is available in the attachment tray.'}</div>`;
    const stage = link
      ? `<a data-gm-attachment-open="1" data-gm-resize-surface="video" ${linkAttrs(link)} style="${style}">${inner}</a>`
      : `<div data-gm-attachment-open="1" data-gm-resize-surface="video" style="${style}">${inner}</div>`;
    return (
      stage +
      `<div style="font-size:11px; line-height:1.5; color:#6b7280; margin-top:5px; text-align:center; overflow-wrap:anywhere;">${name} / ${size} MB estimated / Linked video</div>`
    );
  }

  function buildBlockHtml(att) {
    const id = escapeHtml(att.id);
    const name = escapeHtml(att.name || 'File');
    const size = formatMb(att.size);
    const badge = escapeHtml(fileBadge(att.name));
    const label = escapeHtml(att.label || makeAutoLabel(att.name));
    const mode = normalizeAttachmentMode(att);
    const link = safeLinkFor(att);
    const width = clampDimension(att.width, 160, 900) || defaultWidthForMode(mode);
    let content = '';
    if (mode === 'button') content = buildButtonMode(att, link, label);
    else if (mode === 'audio') content = buildAudioMode(att, link, name, size);
    else if (mode === 'video') content = buildVideoMode(att, link, name, size);
    else if (mode === 'preview') content = buildPreviewMode(att, link, name, size, badge);
    else content = buildCardMode(att, link, name, size, badge);
    const linkData = link ? ` data-gm-attachment-href="${escapeHtml(link)}"` : ' data-gm-attachment-fallback-download="1"';
    return (
      `<div data-gm-attachment="${id}" data-gm-attachment-mode="${mode}"${linkData} contenteditable="false" style="margin:14px auto; width:${width}px; max-width:100%; box-sizing:border-box; font-family:Arial,Helvetica,sans-serif;">` +
        content +
      `</div>`
    );
  }

  /* ---------- Outgoing Gmail HTML cleanup ---------- */
  function prepareOutgoingHtml(html) {
    const source = String(html || '');
    if (!source) return '';
    if (source === outgoingCacheSource) return outgoingCacheHtml;
    const doc = new DOMParser().parseFromString('<div id="gm-outgoing-root"></div>', 'text/html');
    const root = doc.getElementById('gm-outgoing-root');
    root.innerHTML = source;
    root.querySelectorAll('script, iframe, audio, video, object, embed').forEach((node) => node.remove());
    root.querySelectorAll('*').forEach((node) => {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        if (name === 'contenteditable' || name.startsWith('data-gm-')) node.removeAttribute(attr.name);
      });
    });
    outgoingCacheSource = source;
    outgoingCacheHtml = root.innerHTML;
    return outgoingCacheHtml;
  }

  /* ---------- Popover state ---------- */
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
      warning = 'Choose or drop a file to see its estimated size. Gmail requires each file to be below 25 MB.';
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
    const isButton = el.fileModeSelect && el.fileModeSelect.value === 'button';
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

  function resetDropHint() {
    if (!el.fileDropHint) return;
    el.fileDropHint.innerHTML = '<strong>Drag and drop a file here</strong><span>or use Choose File above</span>';
    if (el.fileDropzone) el.fileDropzone.classList.remove('is-ready', 'is-dragover');
  }

  function updateDropHint(file) {
    if (!el.fileDropHint) return;
    if (!file) {
      resetDropHint();
      return;
    }
    el.fileDropHint.innerHTML = `<strong>File ready</strong><span>${escapeHtml(file.name || 'file')} / ${formatMb(file.size)} MB estimated</span>`;
    if (el.fileDropzone) el.fileDropzone.classList.add('is-ready');
  }

  function openNew() {
    GM.closeAllPopovers();
    editingId = null;
    droppedFile = null;
    lastAutoLabel = '';
    setPopoverHeading('Attach a File', 'ATTACH FILE →');
    el.fileInput.value = '';
    setFileModeOptions('file', 'card');
    el.fileLinkInput.value = '';
    el.fileLabelInput.value = '';
    el.fileLabelInput.placeholder = 'e.g. Open report.pdf';
    el.fileEditHint.textContent = '';
    el.fileEditHint.classList.add('hidden');
    resetDropHint();
    syncModeUI();
    updateFormState();
    el.popoverFile.classList.remove('hidden');
    el.popoverFile.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  function openEditor(id) {
    const att = findAttachment(id);
    if (!att) return;
    hideAttachmentOverlay();
    GM.closeAllPopovers();
    editingId = id;
    droppedFile = null;
    const category = fileCategory(att.name, att.mime);
    setPopoverHeading('Edit File', 'SAVE FILE →');
    el.fileInput.value = '';
    setFileModeOptions(category, normalizeAttachmentMode(att));
    el.fileLinkInput.value = att.link || '';
    el.fileLabelInput.value = att.label || '';
    lastAutoLabel = makeAutoLabel(att.name);
    el.fileLabelInput.placeholder = lastAutoLabel;
    el.fileEditHint.textContent = `Current file: ${att.name} (${formatMb(att.size)} MB estimated). Choose a new file only to replace it.`;
    el.fileEditHint.classList.remove('hidden');
    resetDropHint();
    syncModeUI();
    updateFormState();
    el.popoverFile.classList.remove('hidden');
    el.popoverFile.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    el.fileLinkInput.focus();
  }

  function setPopoverHeading(title, confirmText) {
    el.popoverFile.querySelector('.popover-title').textContent = title;
    el.confirmFileBtn.textContent = confirmText;
  }

  function resetEditor() {
    editingId = null;
    droppedFile = null;
    lastAutoLabel = '';
    resetDropHint();
  }

  /* ---------- Tray and preview notice ---------- */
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
      const modeLabel = modeLabelFor(fileCategory(att.name, att.mime), normalizeAttachmentMode(att));
      const linked = safeLinkFor(att) ? ' / Linked' : '';
      return (
        `<div class="attachment-chip${over ? ' is-over' : ''}" data-attachment-id="${escapeHtml(att.id)}">` +
          `<span class="attachment-chip-badge" aria-hidden="true">${escapeHtml(fileBadge(att.name))}</span>` +
          `<span class="attachment-chip-copy">` +
            `<strong title="${escapeHtml(att.name)}">${escapeHtml(att.name)}</strong>` +
            `<span>${escapeHtml(formatMb(att.size))} MB estimated / ${escapeHtml(modeLabel)}${linked}${over ? ' / OVER 25 MB LIMIT' : ''}</span>` +
          `</span>` +
          `<span class="attachment-chip-actions">` +
            `<button type="button" class="attachment-chip-btn" data-attachment-download="${escapeHtml(att.id)}" title="Download this file">DOWNLOAD</button>` +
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
    if (selectedAttBlock && selectedAttBlock.getAttribute('data-gm-attachment') === id) hideAttachmentOverlay();
    state.attachments = state.attachments.filter((item) => item.id !== id);
    findBlocks(id).forEach((node) => node.remove());
    if (editingId === id) GM.closeAllPopovers();
    renderAttachmentTray();
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    if (GM.renderPreview) GM.renderPreview();
    if (GM.showToast) GM.showToast(`Removed ${att.name} from attachments.`, 'info');
  }

  function clearAttachments() {
    hideAttachmentOverlay();
    state.attachments = [];
    if (editingId) resetEditor();
    renderAttachmentTray();
  }

  function restoreAttachments(list) {
    hideAttachmentOverlay();
    const clean = (Array.isArray(list) ? list : [])
      .filter((att) => att && typeof att === 'object' && typeof att.dataUrl === 'string' && /^data:/i.test(att.dataUrl))
      .map((att, index) => {
        const name = String(att.name || `file_${index + 1}`);
        const mime = normalizeMime(att.mime, name);
        const category = fileCategory(name, mime);
        const allowed = allowedModesFor(category);
        let requested = String(att.mode || '');
        if (requested === 'embed') requested = 'preview';
        const mode = allowed.includes(requested) ? requested : defaultModeFor(category);
        const link = normalizeFileLink(att.link || '') || '';
        return {
          id: String(att.id || `att_restored_${Date.now()}_${index}`),
          name,
          size: Math.max(0, Number(att.size) || 0),
          mime,
          dataUrl: att.dataUrl,
          mode,
          label: String(att.label || makeAutoLabel(name)),
          link,
          width: clampDimension(att.width, 160, 900) || 0,
          height: clampDimension(att.height, 30, 1200) || 0,
          duration: Math.max(0, Number(att.duration) || 0),
        };
      });
    state.attachments = clean;
    clean.forEach((att) => {
      findBlocks(att.id).forEach((node) => {
        const holder = document.createElement('div');
        holder.innerHTML = buildBlockHtml(att).trim();
        const fresh = holder.firstElementChild;
        if (fresh) node.replaceWith(fresh);
      });
    });
    renderAttachmentTray();
    return clean;
  }

  function dataUrlToBlob(dataUrl) {
    const raw = String(dataUrl || '');
    const comma = raw.indexOf(',');
    if (comma < 0) return null;
    const header = raw.slice(0, comma);
    const body = raw.slice(comma + 1);
    const mimeMatch = /^data:([^;,]+)/i.exec(header);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    try {
      let bytes;
      if (/;base64/i.test(header)) {
        const binary = atob(body.replace(/\s+/g, ''));
        bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      } else {
        bytes = new TextEncoder().encode(decodeURIComponent(body));
      }
      return new Blob([bytes], { type: mime });
    } catch {
      return null;
    }
  }

  function downloadAttachment(id) {
    const att = findAttachment(id);
    if (!att) {
      if (GM.showToast) GM.showToast('That file is no longer attached to this draft.', 'warning');
      return false;
    }
    const blob = dataUrlToBlob(att.dataUrl);
    if (!blob) {
      if (GM.showToast) GM.showToast('Could not read the attached file bytes.', 'error');
      return false;
    }
    try {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = att.name || 'attachment';
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      state.downloadCount = (Number(state.downloadCount) || 0) + 1;
      if (GM.showToast) GM.showToast(`Downloaded ${att.name}.`, 'success');
      return true;
    } catch {
      if (GM.showToast) GM.showToast('Could not start the download.', 'error');
      return false;
    }
  }

  function buildPreviewNotice() {
    const list = Array.isArray(state.attachments) ? state.attachments : [];
    if (list.length === 0) return '';
    const total = totalBytes(list);
    const limitError = limitErrorFor(list);
    const rows = list.map((att) => {
      const over = Number(att.size) >= MAX_BYTES;
      const idAttr = escapeHtml(att.id);
      const label = modeLabelFor(fileCategory(att.name, att.mime), normalizeAttachmentMode(att));
      return (
        `<tr data-gm-attachment-download="${idAttr}" style="cursor: pointer;">` +
          `<td width="44" valign="top" style="padding: 8px 10px 8px 0;">` +
            `<span style="display: inline-block; background-color: ${over ? '#b91c1c' : '#171717'}; color: #ffffff; font-family: Arial, Helvetica, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.4px; padding: 5px 6px; border-radius: 5px;">${escapeHtml(fileBadge(att.name))}</span>` +
          `</td>` +
          `<td valign="top" style="padding: 6px 0; font-family: Arial, Helvetica, sans-serif;">` +
            `<div style="font-size: 13px; font-weight: 700; color: #171717; line-height: 1.35;">${escapeHtml(att.name)}</div>` +
            `<div style="font-size: 11px; color: ${over ? '#b91c1c' : '#6b7280'}; margin-top: 2px;">${escapeHtml(formatMb(att.size))} MB estimated / ${escapeHtml(label)} / Click to download</div>` +
          `</td>` +
          `<td valign="middle" align="right" style="padding: 6px 0 6px 8px; white-space: nowrap;">` +
            `<span style="display: inline-block; background-color: #ffffff; color: #171717; border: 1px solid #d4d4d4; border-radius: 5px; padding: 5px 8px; font-family: Arial, Helvetica, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.4px;">DOWNLOAD</span>` +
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
          `<div style="font-size: 11px; font-weight: 700; letter-spacing: 1.1px; color: #6b7280; text-transform: uppercase; margin-bottom: 4px;">Attachments (${list.length}) / ${escapeHtml(formatMb(total))} MB estimated</div>` +
          `<div style="font-size: 11px; color: #374151; margin-bottom: 6px;">Click a download row to save the attached file in this preview.</div>` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">${rows}</table>` +
          limitLine +
        `</div>` +
      `</div>`
    );
  }

  /* ---------- Resize and delete overlay for attachment blocks ---------- */
  function buildAttachmentOverlay() {
    if (attOverlay) return attOverlay;
    attOverlay = document.createElement('div');
    attOverlay.className = 'word-img-resizer attachment-resizer hidden';
    attOverlay.setAttribute('data-attachment-overlay', '1');
    attOverlay.setAttribute('role', 'group');
    attOverlay.setAttribute('aria-label', 'Selected file link actions');
    attOverlay.innerHTML =
      '<div class="word-resize-handle" data-dir="nw" title="Resize diagonally"></div>' +
      '<div class="word-resize-handle" data-dir="n" title="Resize height"></div>' +
      '<div class="word-resize-handle" data-dir="ne" title="Resize diagonally"></div>' +
      '<div class="word-resize-handle" data-dir="e" title="Resize width"></div>' +
      '<div class="word-resize-handle" data-dir="se" title="Resize diagonally"></div>' +
      '<div class="word-resize-handle" data-dir="s" title="Resize height"></div>' +
      '<div class="word-resize-handle" data-dir="sw" title="Resize diagonally"></div>' +
      '<div class="word-resize-handle" data-dir="w" title="Resize width"></div>' +
      '<div class="image-action-bar">' +
        '<span class="word-resize-badge"></span>' +
        '<button type="button" class="img-act" data-att-action="open" title="Open the saved Google Drive or file link">OPEN LINK</button>' +
        '<button type="button" class="img-act" data-att-action="edit" title="Edit file link, display mode and button text">EDIT</button>' +
        '<button type="button" class="img-act img-act--danger" data-att-action="delete" title="Delete this file block (Backspace / Delete)">DELETE</button>' +
      '</div>';
    document.body.appendChild(attOverlay);
    return attOverlay;
  }

  function positionAttachmentOverlay() {
    if (!attOverlay) return;
    if (!selectedAttBlock || !document.body.contains(selectedAttBlock) || !el.richEditor.contains(selectedAttBlock)) {
      hideAttachmentOverlay();
      return;
    }
    const rect = selectedAttBlock.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      hideAttachmentOverlay();
      return;
    }
    attOverlay.style.left = `${rect.left}px`;
    attOverlay.style.top = `${rect.top}px`;
    attOverlay.style.width = `${rect.width}px`;
    attOverlay.style.height = `${rect.height}px`;
    const badge = attOverlay.querySelector('.word-resize-badge');
    if (badge) badge.textContent = `${Math.round(rect.width)} x ${Math.round(rect.height)} px`;
    attOverlay.classList.toggle('is-flipped', rect.bottom + 86 > window.innerHeight);
  }

  function selectAttachmentBlock(block) {
    if (!block || !el.richEditor || !el.richEditor.contains(block)) return;
    if (selectedAttBlock && selectedAttBlock !== block) selectedAttBlock.classList.remove('is-selected');
    selectedAttBlock = block;
    block.classList.add('is-selected');
    const overlay = buildAttachmentOverlay();
    const att = findAttachment(block.getAttribute('data-gm-attachment'));
    const openBtn = overlay.querySelector('[data-att-action="open"]');
    if (openBtn) openBtn.style.display = att && safeLinkFor(att) ? '' : 'none';
    overlay.classList.remove('hidden');
    overlay.dataset.container = 'editor';
    positionAttachmentOverlay();
  }

  function hideAttachmentOverlay() {
    if (attDragState && attDragState.handle) attDragState.handle.classList.remove('is-active');
    attDragState = null;
    if (selectedAttBlock) selectedAttBlock.classList.remove('is-selected');
    selectedAttBlock = null;
    if (attOverlay) {
      attOverlay.classList.add('hidden');
      attOverlay.classList.remove('is-flipped');
      delete attOverlay.dataset.container;
    }
  }

  function minSurfaceHeightFor(mode) {
    if (mode === 'audio') return 44;
    if (mode === 'video') return 110;
    if (mode === 'card') return 40;
    if (mode === 'button') return 34;
    return 90;
  }

  function replaceAttachmentBlock(att, block) {
    if (!att || !block || !block.parentNode) return null;
    const holder = document.createElement('div');
    holder.innerHTML = buildBlockHtml(att).trim();
    const fresh = holder.firstElementChild;
    if (!fresh) return null;
    block.replaceWith(fresh);
    return fresh;
  }

  function rebuildAttachmentBlocks(att) {
    if (!att) return;
    const blocks = findBlocks(att.id);
    blocks.forEach((node) => {
      const holder = document.createElement('div');
      holder.innerHTML = buildBlockHtml(att).trim();
      const fresh = holder.firstElementChild;
      if (fresh) node.replaceWith(fresh);
    });
  }

  function initAttachmentOverlay() {
    buildAttachmentOverlay();

    document.addEventListener('mousedown', (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const handle = target.closest('.attachment-resizer .word-resize-handle');
      if (handle && selectedAttBlock) {
        e.preventDefault();
        e.stopPropagation();
        const block = selectedAttBlock;
        const surface = block.querySelector('[data-gm-resize-surface]');
        const att = findAttachment(block.getAttribute('data-gm-attachment'));
        if (!att) return;
        const blockRect = block.getBoundingClientRect();
        const surfaceRect = surface ? surface.getBoundingClientRect() : blockRect;
        const mode = normalizeAttachmentMode(att);
        attDragState = {
          handle,
          block,
          surface,
          att,
          dir: handle.dataset.dir || 'se',
          startX: e.clientX,
          startY: e.clientY,
          startW: blockRect.width,
          startSurfaceH: surfaceRect.height,
          minHeight: minSurfaceHeightFor(mode),
        };
        handle.classList.add('is-active');
        return;
      }
      if (target.closest('.attachment-resizer')) return;
      if (selectedAttBlock) hideAttachmentOverlay();
    }, true);

    document.addEventListener('mousemove', (e) => {
      if (!attDragState) return;
      e.preventDefault();
      const drag = attDragState;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const dir = drag.dir;
      const affectsX = dir.includes('e') || dir.includes('w');
      const affectsY = dir.includes('n') || dir.includes('s');
      const newW = affectsX ? Math.max(160, drag.startW + (dir.includes('e') ? dx : -dx)) : drag.startW;
      const newH = affectsY ? Math.max(drag.minHeight, drag.startSurfaceH + (dir.includes('s') ? dy : -dy)) : drag.startSurfaceH;
      drag.block.style.width = `${Math.round(newW)}px`;
      if (drag.surface && affectsY) drag.surface.style.height = `${Math.round(newH)}px`;
      positionAttachmentOverlay();
    });

    document.addEventListener('mouseup', () => {
      if (!attDragState) return;
      const drag = attDragState;
      attDragState = null;
      if (drag.handle) drag.handle.classList.remove('is-active');
      if (!drag.att) return;
      const width = Math.round(drag.block.getBoundingClientRect().width);
      const height = drag.surface ? Math.round(drag.surface.getBoundingClientRect().height) : 0;
      drag.att.width = clampDimension(width, 160, 900);
      if (height > 0) drag.att.height = clampDimension(height, 30, 1200);
      const fresh = replaceAttachmentBlock(drag.att, drag.block);
      if (fresh) {
        if (GM.pushEditorHistory) GM.pushEditorHistory(true);
        if (GM.renderPreview) GM.renderPreview();
        selectAttachmentBlock(fresh);
      }
    });

    attOverlay.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-att-action]');
      if (!btn || !selectedAttBlock) return;
      const id = selectedAttBlock.getAttribute('data-gm-attachment');
      const att = findAttachment(id);
      if (!att) return;
      const action = btn.getAttribute('data-att-action');
      if (action === 'open') {
        const link = safeLinkFor(att);
        if (link) openAttachmentLink(link);
        else if (GM.showToast) GM.showToast('Add a Google Drive or file link with EDIT first.', 'info');
      } else if (action === 'edit') {
        openEditor(id);
      } else if (action === 'delete') {
        removeAttachment(id);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!selectedAttBlock) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const id = selectedAttBlock.getAttribute('data-gm-attachment');
        removeAttachment(id);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        hideAttachmentOverlay();
      }
    }, true);

    window.addEventListener('scroll', positionAttachmentOverlay, true);
    window.addEventListener('resize', positionAttachmentOverlay);
    el.richEditor?.addEventListener('input', positionAttachmentOverlay);
  }

  /* ---------- Insert / save ---------- */
  function insertAttachmentBlock(att) {
    const html = buildBlockHtml(att);
    if (GM.insertHtmlAtCaret) GM.insertHtmlAtCaret(html);
    if (findBlocks(att.id).length === 0 && el.richEditor) {
      el.richEditor.insertAdjacentHTML('beforeend', html);
      if (GM.pushEditorHistory) GM.pushEditorHistory(true);
      if (GM.renderPreview) GM.renderPreview();
    }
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
    let rawLink = '';
    try {
      rawLink = el.fileLinkInput ? el.fileLinkInput.value : '';
    } catch { rawLink = ''; }
    const link = normalizeFileLink(rawLink);
    if (link === null) {
      GM.showToast('Enter a valid http or https Google Drive or file link, or leave the field empty.', 'error');
      if (el.fileLinkInput) {
        el.fileLinkInput.focus();
        el.fileLinkInput.select();
      }
      return;
    }

    const editing = info.editing;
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
    const category = fileCategory(name, mime);
    const allowed = allowedModesFor(category);
    const mode = allowed.includes(el.fileModeSelect.value) ? el.fileModeSelect.value : defaultModeFor(category);

    if (editing) {
      hideAttachmentOverlay();
      editing.name = name;
      editing.size = size;
      editing.mime = mime;
      editing.dataUrl = dataUrl;
      editing.mode = mode;
      editing.label = label;
      editing.link = link;
      editing.width = clampDimension(editing.width, 160, 900) || 0;
      editing.height = clampDimension(editing.height, 30, 1200) || 0;
      const blocks = findBlocks(editing.id);
      if (blocks.length > 0) {
        blocks.forEach((node) => {
          const holder = document.createElement('div');
          holder.innerHTML = buildBlockHtml(editing).trim();
          const fresh = holder.firstElementChild;
          if (fresh) node.replaceWith(fresh);
        });
      } else {
        insertAttachmentBlock(editing);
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
        link,
        width: 0,
        height: 0,
        duration: 0,
      };
      state.attachments.push(att);
      insertAttachmentBlock(att);
    }

    droppedFile = null;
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

  /* ---------- Events ---------- */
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
      syncModeOptionsForFile(true);
      syncModeUI();
      if (file) {
        updateAutoLabelFor(file.name || 'file');
        updateDropHint(file);
      } else {
        resetDropHint();
      }
      updateFormState();
    });

    el.fileModeSelect?.addEventListener('change', () => {
      syncModeUI();
      updateFormState();
    });

    el.confirmFileBtn?.addEventListener('click', confirmFile);

    const dropzone = el.fileDropzone;
    if (dropzone) {
      const onDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        dropzone.classList.add('is-dragover');
      };
      dropzone.addEventListener('dragenter', onDragOver);
      dropzone.addEventListener('dragover', onDragOver);
      dropzone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        if (!dropzone.contains(e.relatedTarget)) dropzone.classList.remove('is-dragover');
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('is-dragover');
        const files = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files : null;
        const file = files && files[0] ? files[0] : null;
        if (!file) return;
        droppedFile = file;
        try {
          const transfer = new DataTransfer();
          transfer.items.add(file);
          if (el.fileInput) el.fileInput.files = transfer.files;
        } catch { /* droppedFile is used as the fallback */ }
        if (el.fileInput) el.fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      });
      dropzone.addEventListener('click', (e) => {
        if (e.target === el.fileInput) return;
        if (e.target.closest && e.target.closest('input')) return;
        if (el.fileInput) el.fileInput.click();
      });
    }

    el.attachmentList?.addEventListener('click', (e) => {
      const downloadBtn = e.target.closest('[data-attachment-download]');
      if (downloadBtn) {
        downloadAttachment(downloadBtn.getAttribute('data-attachment-download'));
        return;
      }
      const editBtn = e.target.closest('[data-attachment-edit]');
      if (editBtn) {
        openEditor(editBtn.getAttribute('data-attachment-edit'));
        return;
      }
      const removeBtn = e.target.closest('[data-attachment-remove]');
      if (removeBtn) removeAttachment(removeBtn.getAttribute('data-attachment-remove'));
    });

    el.richEditor?.addEventListener('click', (e) => {
      const block = e.target.closest && e.target.closest('[data-gm-attachment]');
      if (!block || !el.richEditor.contains(block)) return;
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      selectAttachmentBlock(block);
    });

    initAttachmentOverlay();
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
    download: downloadAttachment,
    prepareOutgoingHtml,
    buildBlockHtml,
    buildPreviewNotice,
    normalizeFileLink,
    openLink: openAttachmentLink,
    selectBlock: selectAttachmentBlock,
    hideOverlay: hideAttachmentOverlay,
    limitError: limitErrorFor,
  };

  GM.getDraftSizeInfo = draftSizeInfo;
  GM.updateDraftSizeLabel = updateDraftSizeLabel;
  GM.getAttachmentLimitError = limitErrorFor;
  GM.restoreAttachments = restoreAttachments;
  GM.pruneOrphanAttachments = pruneOrphanBlocks;
  GM.clearAttachments = clearAttachments;
  GM.downloadAttachment = downloadAttachment;
  GM.prepareOutgoingHtml = prepareOutgoingHtml;
  GM.openAttachmentLink = openAttachmentLink;
  GM.buildAttachmentPreviewHtml = buildPreviewNotice;
  GM.renderAttachmentTray = renderAttachmentTray;
  GM.initAttachments = initAttachments;
})();
