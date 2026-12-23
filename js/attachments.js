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

  let initialized = false;
  let editingId = null;
  let lastAutoLabel = '';
  let activeAudioId = '';
  const mediaUrlCache = new Map();
  const audioCache = new Map();
  const AUDIO_EXT = new Set(['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'opus', 'weba']);
  const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv', '3gp']);
  const DOC_EXT = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'rtf', 'txt', 'csv']);
  const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const PDF_PREVIEW_MAX_PAGES = 3;
  const PDF_PREVIEW_MAX_WIDTH = 600;
  const PDF_PREVIEW_QUALITY = 0.72;
  const PDF_PREVIEW_MAX_TOTAL_BYTES = 1400 * 1024;
  let pdfJsPromise = null;
  const pdfPreviewCache = new Map();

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

  function pdfPreviewBytesFor(list) {
    return (Array.isArray(list) ? list : []).reduce((sum, att) => {
      const entry = getPdfPreviewInfo(att);
      if (!entry || entry.status !== 'done' || !entry.images || entry.images.length === 0) return sum;
      return sum + entry.images.reduce((acc, img) => {
        const comma = String(img || '').indexOf(',');
        return acc + (comma >= 0 ? base64ByteLength(img.slice(comma + 1)) : 0);
      }, 0);
    }, 0);
  }

  function limitErrorFor(list) {
    const items = Array.isArray(list) ? list : [];
    const badFile = items.find((att) => att && Number(att.size) >= MAX_BYTES);
    if (badFile) {
      return `"${badFile.name || 'This file'}" is ${formatMb(badFile.size)} MB. Gmail requires each file to be below 25 MB.`;
    }
    const previewBytes = pdfPreviewBytesFor(items);
    const total = totalBytes(items) + previewBytes;
    if (total >= MAX_BYTES) {
      return previewBytes > 0
        ? `Attachments plus inline PDF preview images total ${formatMb(total)} MB. Gmail requires the total below 25 MB.`
        : `Attachments total ${formatMb(total)} MB. Gmail requires the total below 25 MB.`;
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

  function fileCategory(name, mime) {
    const ext = extensionFor(name);
    const clean = normalizeMime(mime, name);
    if (/^audio\//.test(clean) || AUDIO_EXT.has(ext)) return 'audio';
    if (/^video\//.test(clean) || VIDEO_EXT.has(ext)) return 'video';
    if (ext === 'pdf' || clean === 'application/pdf') return 'pdf';
    if (DOC_EXT.has(ext)) return 'doc';
    return 'file';
  }

  function modeLabelFor(category, mode) {
    if (mode === 'audio') return 'Audio player (embedded)';
    if (mode === 'video') return 'Video player (embedded)';
    if (mode === 'embed') return category === 'pdf' ? 'Embedded PDF viewer' : 'Embedded document preview';
    if (mode === 'button') return 'Button';
    return 'File card (as is)';
  }

  function allowedModesFor(category) {
    if (category === 'audio') return ['audio', 'card', 'button'];
    if (category === 'video') return ['video', 'card', 'button'];
    if (category === 'pdf' || category === 'doc') return ['card', 'button', 'embed'];
    return ['card', 'button'];
  }

  function defaultModeFor(category) {
    if (category === 'pdf') return 'embed';
    if (category === 'audio') return 'audio';
    if (category === 'video') return 'video';
    return 'card';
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
      else if (category === 'pdf') desired = 'embed';
      else if (category === 'doc') desired = editing && editing.mode === 'embed' ? 'embed' : 'card';
      else if (current === 'audio' || current === 'video' || current === 'embed') desired = 'card';
    }
    setFileModeOptions(category, desired);
  }

  function findAttachment(id) {
    return (state.attachments || []).find((item) => item.id === id) || null;
  }

  function getMediaUrl(att) {
    if (!att) return '';
    const cached = mediaUrlCache.get(att.id);
    if (cached && cached.dataUrl === att.dataUrl) return cached.url;
    if (cached && cached.url) URL.revokeObjectURL(cached.url);
    let url = '';
    try {
      const blob = dataUrlToBlob(att.dataUrl);
      if (blob) url = URL.createObjectURL(blob);
    } catch { url = ''; }
    mediaUrlCache.set(att.id, { dataUrl: att.dataUrl, url });
    return url;
  }

  function revokeMediaUrl(id) {
    const cached = mediaUrlCache.get(id);
    if (cached) {
      if (cached.url) URL.revokeObjectURL(cached.url);
      mediaUrlCache.delete(id);
    }
    const entry = audioCache.get(id);
    if (entry) {
      try { entry.audio.pause(); } catch { /* ignore */ }
      audioCache.delete(id);
      if (activeAudioId === id) activeAudioId = '';
    }
    pdfPreviewCache.delete(id);
  }

  function revokeAllMediaUrls() {
    Array.from(mediaUrlCache.keys()).forEach((id) => revokeMediaUrl(id));
    Array.from(audioCache.keys()).forEach((id) => revokeMediaUrl(id));
    pdfPreviewCache.clear();
  }

  function formatAudioTime(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }

  function collectPreviewDocs() {
    const docs = [document];
    [el.emailPreviewFrame, el.previewExpandFrame].forEach((frame) => {
      try {
        if (frame && frame.contentDocument) docs.push(frame.contentDocument);
      } catch { /* iframe not ready */ }
    });
    return docs;
  }

  function updateAudioUI(id) {
    const entry = audioCache.get(id);
    const playing = Boolean(entry && activeAudioId === id && !entry.audio.paused && !entry.audio.ended);
    const seconds = entry ? (playing || entry.audio.currentTime > 0 ? entry.audio.currentTime : (entry.duration || 0)) : 0;
    const timeLabel = formatAudioTime(seconds);
    collectPreviewDocs().forEach((doc) => {
      doc.querySelectorAll('[data-gm-audio-toggle]').forEach((node) => {
        if (node.getAttribute('data-gm-audio-toggle') !== id) return;
        node.textContent = playing ? 'II' : '▶';
        node.setAttribute('aria-label', playing ? 'Pause audio' : 'Play audio');
        node.title = playing ? 'Pause audio' : 'Play audio';
      });
      doc.querySelectorAll('[data-gm-audio-time]').forEach((node) => {
        if (node.getAttribute('data-gm-audio-time') !== id) return;
        node.textContent = timeLabel;
      });
    });
  }

  function ensureAudio(att) {
    const existing = audioCache.get(att.id);
    if (existing && existing.dataUrl === att.dataUrl) return existing;
    if (existing) revokeMediaUrl(att.id);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = att.dataUrl;
    const entry = { dataUrl: att.dataUrl, audio, duration: 0 };
    audioCache.set(att.id, entry);
    audio.addEventListener('loadedmetadata', () => {
      if (audioCache.get(att.id) !== entry) return;
      entry.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (activeAudioId !== att.id) updateAudioUI(att.id);
    });
    audio.addEventListener('timeupdate', () => {
      if (audioCache.get(att.id) !== entry) return;
      updateAudioUI(att.id);
    });
    audio.addEventListener('play', () => {
      if (audioCache.get(att.id) !== entry) return;
      activeAudioId = att.id;
      updateAudioUI(att.id);
    });
    audio.addEventListener('pause', () => {
      if (audioCache.get(att.id) !== entry) return;
      updateAudioUI(att.id);
    });
    audio.addEventListener('ended', () => {
      if (audioCache.get(att.id) !== entry) return;
      if (activeAudioId === att.id) activeAudioId = '';
      updateAudioUI(att.id);
    });
    audio.addEventListener('error', () => {
      if (audioCache.get(att.id) !== entry) return;
      if (activeAudioId === att.id) activeAudioId = '';
      updateAudioUI(att.id);
    });
    return entry;
  }

  function toggleAudio(id) {
    const att = findAttachment(id);
    if (!att) {
      if (GM.showToast) GM.showToast('That audio file is no longer attached to this draft.', 'warning');
      return false;
    }
    const entry = ensureAudio(att);
    if (activeAudioId === id && !entry.audio.paused) {
      entry.audio.pause();
      return true;
    }
    if (activeAudioId && activeAudioId !== id) {
      const previous = audioCache.get(activeAudioId);
      if (previous) previous.audio.pause();
    }
    if (entry.audio.ended) entry.audio.currentTime = 0;
    const promise = entry.audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        if (GM.showToast) GM.showToast('Could not play this audio file. Check the format or download it instead.', 'warning');
        updateAudioUI(id);
      });
    }
    return true;
  }

  function hydrateAttachmentMedia(root, previewMode = false) {
    if (!root) return;
    if (previewMode) {
      root.querySelectorAll('[data-gm-video-element]').forEach((video) => {
        const att = findAttachment(video.getAttribute('data-gm-video-element'));
        const url = att ? getMediaUrl(att) : '';
        if (url && video.getAttribute('src') !== url) {
          video.src = url;
          try { video.load(); } catch { /* ignore */ }
        }
      });
      root.querySelectorAll('[data-gm-doc-frame]').forEach((frame) => {
        const att = findAttachment(frame.getAttribute('data-gm-doc-frame'));
        const url = att ? getMediaUrl(att) : '';
        if (url && frame.getAttribute('src') !== url) frame.src = url;
      });
    }
    root.querySelectorAll('[data-gm-audio-toggle], [data-gm-audio-time]').forEach((node) => {
      const id = node.getAttribute('data-gm-audio-toggle') || node.getAttribute('data-gm-audio-time');
      const entry = audioCache.get(id);
      if (node.hasAttribute('data-gm-audio-toggle')) {
        const playing = Boolean(entry && activeAudioId === id && !entry.audio.paused && !entry.audio.ended);
        node.textContent = playing ? 'II' : '▶';
      } else if (entry) {
        const playing = activeAudioId === id && !entry.audio.paused && !entry.audio.ended;
        const seconds = playing || entry.audio.currentTime > 0 ? entry.audio.currentTime : (entry.duration || 0);
        node.textContent = formatAudioTime(seconds);
      }
    });
  }

  let outgoingCacheKey = '';
  let outgoingCacheHtml = '';

  /* ---------- Gmail PDF preview rendering (inline CID page images) ---------- */
  function loadPdfJs() {
    if (window.pdfjsLib) {
      try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN; } catch { /* ignore */ }
      return Promise.resolve(window.pdfjsLib);
    }
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise((resolve) => {
      let settled = false;
      const finish = (lib) => {
        if (settled) return;
        settled = true;
        if (lib && lib.GlobalWorkerOptions) {
          try { lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN; } catch { /* ignore */ }
        }
        if (!lib) pdfJsPromise = null;
        resolve(lib || null);
      };
      const script = document.createElement('script');
      script.src = PDFJS_CDN;
      script.async = true;
      script.onload = () => finish(window.pdfjsLib || null);
      script.onerror = () => finish(null);
      document.head.appendChild(script);
      setTimeout(() => finish(window.pdfjsLib || null), 15000);
    });
    return pdfJsPromise;
  }

  function getPdfPreviewInfo(att) {
    if (!att || !att.id) return null;
    const entry = pdfPreviewCache.get(att.id);
    if (!entry || entry.dataUrl !== att.dataUrl) return null;
    return entry;
  }

  function ensurePdfPreviewImages(att) {
    if (!att || fileCategory(att.name, att.mime) !== 'pdf' || !att.dataUrl) return Promise.resolve(null);
    const existing = getPdfPreviewInfo(att);
    if (existing) {
      if (existing.promise) return existing.promise.then(() => (existing.images.length ? existing : null));
      return Promise.resolve(existing.images.length ? existing : null);
    }
    const entry = { dataUrl: att.dataUrl, status: 'pending', images: [], pageCount: 0, error: '', revision: 0, promise: null };
    pdfPreviewCache.set(att.id, entry);
    entry.promise = (async () => {
      try {
        const lib = await loadPdfJs();
        if (!lib || typeof lib.getDocument !== 'function') throw new Error('PDF renderer unavailable');
        const blob = dataUrlToBlob(att.dataUrl);
        if (!blob) throw new Error('PDF bytes unavailable');
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const pdf = await lib.getDocument({ data: bytes, disableAutoFetch: true }).promise;
        const total = Math.max(0, Number(pdf.numPages) || 0);
        const images = [];
        let totalBytes = 0;
        const maxPages = Math.min(total, PDF_PREVIEW_MAX_PAGES);
        for (let pageNumber = 1; pageNumber <= maxPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          const baseViewport = page.getViewport({ scale: 1 });
          const scale = Math.min(1.6, PDF_PREVIEW_MAX_WIDTH / Math.max(1, baseViewport.width));
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.ceil(viewport.width));
          canvas.height = Math.max(1, Math.ceil(viewport.height));
          const context = canvas.getContext('2d', { alpha: false });
          if (!context) throw new Error('Canvas unavailable');
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: context, viewport }).promise;
          const jpeg = canvas.toDataURL('image/jpeg', PDF_PREVIEW_QUALITY);
          page.cleanup();
          if (!jpeg || !/^data:image\/jpeg;base64,/i.test(jpeg)) continue;
          const comma = jpeg.indexOf(',');
          const imgBytes = base64ByteLength(jpeg.slice(comma + 1));
          if (images.length > 0 && totalBytes + imgBytes > PDF_PREVIEW_MAX_TOTAL_BYTES) break;
          images.push(jpeg);
          totalBytes += imgBytes;
          if (totalBytes >= PDF_PREVIEW_MAX_TOTAL_BYTES) break;
        }
        try { pdf.destroy(); } catch { /* ignore */ }
        if (images.length === 0) throw new Error('No PDF pages rendered');
        entry.status = 'done';
        entry.images = images;
        entry.pageCount = total;
        entry.error = '';
      } catch (err) {
        entry.status = 'error';
        entry.images = [];
        entry.error = (err && err.message) || 'PDF preview unavailable';
      }
      entry.revision += 1;
      return entry.images.length ? entry : null;
    })();
    return entry.promise;
  }

  function ensureAllPdfPreviews(list) {
    const items = Array.isArray(list) ? list : [];
    const targets = items.filter((att) => att && att.mode === 'embed' && fileCategory(att.name, att.mime) === 'pdf');
    return Promise.all(targets.map((att) => ensurePdfPreviewImages(att).catch(() => null)));
  }

  function buildGmailPdfPreviewHtml(att, images, totalPages) {
    const name = escapeHtml(att.name);
    const size = formatMb(att.size);
    const shown = images.length;
    const total = Math.max(shown, Number(totalPages) || shown);
    const rangeText = total > shown
      ? `Pages 1 to ${shown} of ${total} shown`
      : (total === 1 ? '1 page shown' : `${shown} pages shown`);
    const pagesHtml = images.map((src, index) => (
      `<tr><td align="center" style="padding:${index === 0 ? '12px' : '4px'} 12px 8px 12px; background-color:#e2e8f0;">` +
        `<img src="${src}" alt="PDF preview page ${index + 1} of ${shown} for ${name}" width="560" style="display:block; width:100%; max-width:560px; height:auto; border:1px solid #94a3b8; border-radius:4px; background-color:#ffffff;" />` +
      `</td></tr>`
    )).join('');
    return (
      `<div style="margin:14px 0; font-family:Arial,Helvetica,sans-serif;">` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; border:1px solid #94a3b8; border-radius:10px; border-collapse:separate; background-color:#e2e8f0;">` +
          `<tr>` +
            `<td style="padding:10px 12px; background-color:#171717; color:#ffffff; font-size:12px; font-weight:700; line-height:1.4; overflow-wrap:anywhere;">` +
              `${name} <span style="display:inline-block; margin-left:6px; padding:2px 6px; border:1px solid #64748b; border-radius:4px; font-size:10px; letter-spacing:0.5px; color:#e2e8f0;">PDF PREVIEW</span>` +
            `</td>` +
          `</tr>` +
          pagesHtml +
          `<tr>` +
            `<td align="center" style="padding:8px 12px 11px 12px; background-color:#e2e8f0; font-size:11px; line-height:1.5; color:#334155;">` +
              `${rangeText} / ${size} MB PDF attached below for the full document, search and print.` +
            `</td>` +
          `</tr>` +
        `</table>` +
      `</div>`
    );
  }

  function buildGmailAudioCardHtml(att) {
    const name = escapeHtml(att.name || 'Audio file');
    const kind = (extensionFor(att.name) || 'MP3').toUpperCase();
    const size = formatMb(att.size);
    const bars = [12, 20, 28, 16, 32, 24, 36, 18, 26, 32, 14, 22, 30, 18, 34, 24, 32, 16, 28, 22, 34, 18, 26, 30, 20, 14, 10]
      .map((height) => `<span style="display:inline-block; width:2px; height:${Math.max(6, Math.round(height * 0.72))}px; background-color:#111827; border-radius:2px; margin:0 1px;"></span>`)
      .join('');
    return (
      `<div style="margin:14px 0; font-family:Arial,Helvetica,sans-serif;">` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:460px; margin:0 auto; border:1px solid #cbd5e1; border-radius:12px; border-collapse:separate; background-color:#f1f5f9;">` +
          `<tr>` +
            `<td width="46" valign="middle" style="padding:12px 0 12px 14px;">` +
              `<span style="display:inline-block; width:30px; height:30px; line-height:30px; text-align:center; border-radius:50%; background-color:#171717; color:#ffffff; font-size:13px;">▶</span>` +
            `</td>` +
            `<td valign="middle" style="padding:10px 12px 10px 8px; font-family:Arial,Helvetica,sans-serif;">` +
              `<div style="font-size:12px; font-weight:700; line-height:1.4; color:#171717; overflow-wrap:anywhere;">${name}</div>` +
              `<div style="margin:5px 0 0 0; line-height:1;">${bars}</div>` +
              `<div style="margin-top:6px; font-size:11px; line-height:1.5; color:#475569;">${escapeHtml(kind)} audio attached. Open the audio attachment in Gmail below to play it with Gmail's audio player. ${size} MB estimated.</div>` +
            `</td>` +
          `</tr>` +
        `</table>` +
      `</div>`
    );
  }

  /* Gmail strips audio, video, iframes, and editor-only overlays. Media
     blocks become Gmail-safe cards, PDF embeds become inline page images,
     and the real files still travel as MIME attachments. */
  function prepareOutgoingHtml(html, attachmentsList = null, options = {}) {
    const source = String(html || '');
    if (!source) return '';
    const inlinePdfImages = !(options && options.inlinePdfImages === false);
    const attachments = Array.isArray(attachmentsList) ? attachmentsList : (Array.isArray(state.attachments) ? state.attachments : []);
    const previewSignature = attachments.map((a) => {
      const entry = a ? getPdfPreviewInfo(a) : null;
      return entry ? `${a.id}:${entry.revision}` : `${a && a.id}:0`;
    }).join(',');
    const cacheKey = `${inlinePdfImages ? 'pdfimg' : 'card'}|${attachments.map((a) => `${a && a.id}:${a && a.name}:${a && a.size}:${a && a.mime}`).join('|')}|${previewSignature}\n${source}`;
    if (cacheKey === outgoingCacheKey) return outgoingCacheHtml;
    const findOutgoingAttachment = (id) => attachments.find((item) => item && item.id === id) || null;
    const doc = new DOMParser().parseFromString('<div id="gm-outgoing-root"></div>', 'text/html');
    doc.getElementById('gm-outgoing-root').innerHTML = source;
    const root = doc.getElementById('gm-outgoing-root');
    root.querySelectorAll('[data-gm-attachment]').forEach((node) => {
      const mode = node.getAttribute('data-gm-attachment-mode') || '';
      if (mode !== 'audio' && mode !== 'video' && mode !== 'embed') return;
      const att = findOutgoingAttachment(node.getAttribute('data-gm-attachment'));
      if (!att) {
        node.querySelectorAll('[data-gm-editor-only], video, audio, iframe').forEach((child) => child.remove());
        return;
      }
      const category = fileCategory(att.name, att.mime);
      const holder = doc.createElement('div');
      if (mode === 'audio') {
        holder.innerHTML = buildGmailAudioCardHtml(att);
        node.replaceWith(...Array.from(holder.childNodes));
        return;
      }
      if (mode === 'embed' && category === 'pdf' && inlinePdfImages) {
        const preview = getPdfPreviewInfo(att);
        if (preview && preview.status === 'done' && preview.images.length > 0) {
          holder.innerHTML = buildGmailPdfPreviewHtml(att, preview.images, preview.pageCount);
          node.replaceWith(...Array.from(holder.childNodes));
          return;
        }
      }
      holder.innerHTML = buildBlockHtml({ ...att, mode: 'card' });
      node.replaceWith(...Array.from(holder.childNodes));
    });
    root.querySelectorAll('[data-gm-editor-only], video, audio, iframe, object, embed, script').forEach((node) => node.remove());
    root.querySelectorAll('*').forEach((node) => {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        if (name === 'contenteditable' || name.startsWith('data-gm-')) node.removeAttribute(attr.name);
      });
    });
    outgoingCacheKey = cacheKey;
    outgoingCacheHtml = root.innerHTML;
    return outgoingCacheHtml;
  }

  function buildDocumentPreviewInner(att) {
    const kind = extensionFor(att.name);
    if (kind === 'xls' || kind === 'xlsx' || kind === 'csv' || kind === 'ods') {
      const rows = [0, 1, 2, 3].map((r) => (
        `<tr>` +
          [0, 1, 2, 3].map((c) => `<td style="border:1px solid #cbd5e1; padding:5px 6px; height:16px; background-color:${r === 0 ? '#e8f5ee' : '#ffffff'};"></td>`).join('') +
        `</tr>`
      )).join('');
      return (
        `<div style="font-size:11px; font-weight:700; letter-spacing:1px; color:#15803d; margin-bottom:10px;">SPREADSHEET PREVIEW</div>` +
        `<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse; margin-bottom:12px;">${rows}</table>` +
        `<div style="height:7px; background-color:#e2e8f0; border-radius:4px; width:72%;"></div>`
      );
    }
    if (kind === 'ppt' || kind === 'pptx' || kind === 'odp') {
      return (
        `<div style="font-size:11px; font-weight:700; letter-spacing:1px; color:#c2410c; margin-bottom:10px;">SLIDE PREVIEW</div>` +
        `<div style="background-color:#1e293b; border-radius:6px; padding:16px 14px; color:#ffffff; margin-bottom:12px;">` +
          `<div style="font-size:16px; font-weight:800; line-height:1.25; margin-bottom:8px;">Presentation title</div>` +
          `<div style="height:6px; background-color:#64748b; border-radius:3px; width:72%; margin-bottom:6px;"></div>` +
          `<div style="height:6px; background-color:#475569; border-radius:3px; width:52%;"></div>` +
        `</div>` +
        `<div style="height:7px; background-color:#e2e8f0; border-radius:4px; width:86%;"></div>`
      );
    }
    return (
      `<div style="font-size:11px; font-weight:700; letter-spacing:1px; color:#1d4ed8; margin-bottom:10px;">DOCUMENT PREVIEW</div>` +
      `<div style="height:10px; background-color:#1e293b; border-radius:4px; width:64%; margin-bottom:14px;"></div>` +
      `<div style="height:7px; background-color:#e2e8f0; border-radius:4px; margin-bottom:8px;"></div>` +
      `<div style="height:7px; background-color:#e2e8f0; border-radius:4px; margin-bottom:8px;"></div>` +
      `<div style="height:7px; background-color:#e2e8f0; border-radius:4px; width:78%; margin-bottom:14px;"></div>` +
      `<div style="height:7px; background-color:#e2e8f0; border-radius:4px; margin-bottom:8px;"></div>` +
      `<div style="height:7px; background-color:#e2e8f0; border-radius:4px; width:58%;"></div>`
    );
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
    if (att.mode === 'audio') {
      const bars = [12, 20, 28, 16, 32, 24, 36, 18, 26, 32, 14, 22, 30, 18, 34, 24, 32, 16, 28, 22, 34, 18, 26, 30, 20, 14, 10]
        .map((height) => `<span style="display:inline-block; width:2px; height:${height}px; background-color:#111827; border-radius:2px;"></span>`)
        .join('');
      return (
        `<div data-gm-attachment="${id}" data-gm-attachment-mode="audio" contenteditable="false" style="margin: 14px 0; font-family: Arial, Helvetica, sans-serif;">` +
          `<div style="max-width: 440px; margin: 0 auto;">` +
            `<div data-gm-audio-shell="${id}" style="display: flex; align-items: center; gap: 12px; padding: 10px 14px; background-color: #f3f4f6; border: 1px solid #d4d4d8; border-radius: 999px;">` +
              `<span data-gm-audio-toggle="${id}" role="button" tabindex="0" aria-label="Play audio ${name}" title="Play audio" style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex: none; border-radius: 50%; background-color: #171717; color: #ffffff; font-size: 12px; line-height: 1; cursor: pointer;">▶</span>` +
              `<span aria-hidden="true" style="display: inline-flex; align-items: center; gap: 2px; flex: 1; height: 40px; overflow: hidden;">${bars}</span>` +
              `<span data-gm-audio-time="${id}" style="min-width: 36px; text-align: right; font-size: 12px; font-weight: 700; color: #374151;">0:00</span>` +
            `</div>` +
            `<div style="font-size: 11px; line-height: 1.5; color: #6b7280; margin-top: 5px; text-align: center;">${name} / ${size} MB estimated / Embedded audio</div>` +
          `</div>` +
        `</div>`
      );
    }
    if (att.mode === 'video') {
      return (
        `<div data-gm-attachment="${id}" data-gm-attachment-mode="video" contenteditable="false" style="margin: 14px 0; font-family: Arial, Helvetica, sans-serif;">` +
          `<div style="max-width: 520px; margin: 0 auto; position: relative; background-color: #0b0b0f; border: 1px solid #d4d4d8; border-radius: 12px; overflow: hidden;">` +
            `<video data-gm-video-element="${id}" controls playsinline preload="metadata" style="display: block; width: 100%; max-width: 100%; height: auto; min-height: 220px; background-color: #000000;"></video>` +
            `<div data-gm-video-launch="${id}" data-gm-editor-only="1" role="button" tabindex="0" aria-label="Play video ${name}" style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background-color: rgba(11, 11, 15, 0.72); color: #ffffff; font-family: Arial, Helvetica, sans-serif; cursor: pointer;">` +
              `<span style="display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 50%; background-color: #171717; color: #ffffff; font-size: 18px;">▶</span>` +
              `<span style="font-size: 12px; font-weight: 700; letter-spacing: 0.3px;">Play video</span>` +
            `</div>` +
          `</div>` +
          `<div style="font-size: 11px; line-height: 1.5; color: #6b7280; margin-top: 5px; text-align: center;">${name} / ${size} MB estimated / Embedded video</div>` +
        `</div>`
      );
    }
    if (att.mode === 'embed') {
      const category = fileCategory(att.name, att.mime);
      const badge = escapeHtml(fileBadge(att.name));
      const downloadPill = `<span data-gm-attachment-download="${id}" role="button" tabindex="0" aria-label="Download ${name}" style="display: inline-block; background-color: #171717; color: #ffffff; font-size: 10px; font-weight: 700; letter-spacing: 0.4px; padding: 5px 9px; border-radius: 5px; cursor: pointer;">DOWNLOAD</span>`;
      if (category === 'pdf') {
        return (
          `<div data-gm-attachment="${id}" data-gm-attachment-mode="embed" data-gm-embed-kind="pdf" contenteditable="false" style="margin: 14px 0; font-family: Arial, Helvetica, sans-serif;">` +
            `<div style="max-width: 560px; margin: 0 auto; border: 1px solid #d4d4d8; border-radius: 12px; overflow: hidden; background-color: #ffffff;">` +
              `<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; background-color: #f3f4f6; border-bottom: 1px solid #d4d4d8;">` +
                `<span style="font-size: 12px; font-weight: 700; color: #171717; overflow-wrap: anywhere;">${name}</span>` +
                `<span style="display: inline-flex; align-items: center; gap: 6px; flex: none;"><span style="font-size: 10px; font-weight: 700; letter-spacing: 0.5px; color: #6b7280;">PDF</span>${downloadPill}</span>` +
              `</div>` +
              `<div style="position: relative; background-color: #f8fafc;">` +
                `<iframe data-gm-doc-frame="${id}" title="Embedded PDF preview: ${name}" style="display: block; width: 100%; height: 520px; border: 0; background-color: #ffffff;"></iframe>` +
                `<div data-gm-doc-open="${id}" data-gm-editor-only="1" role="button" tabindex="0" aria-label="Open PDF preview ${name}" style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background-color: #eef2f7; color: #171717; cursor: pointer; text-align: center; padding: 18px;">` +
                  `<span style="display: inline-block; background-color: #b91c1c; color: #ffffff; font-size: 12px; font-weight: 700; padding: 8px 10px; border-radius: 6px;">PDF</span>` +
                  `<span style="font-size: 13px; font-weight: 700;">Open embedded PDF preview</span>` +
                  `<span style="font-size: 11px; line-height: 1.5; color: #6b7280; max-width: 320px;">The PDF viewer opens here in the app. The file is also attached for Gmail.</span>` +
                `</div>` +
              `</div>` +
            `</div>` +
            `<div style="font-size: 11px; line-height: 1.5; color: #6b7280; margin-top: 5px; text-align: center;">${name} / ${size} MB estimated / Embedded PDF</div>` +
          `</div>`
        );
      }
      return (
        `<div data-gm-attachment="${id}" data-gm-attachment-mode="embed" data-gm-embed-kind="${escapeHtml(extensionFor(att.name) || 'doc')}" contenteditable="false" style="margin: 14px 0; font-family: Arial, Helvetica, sans-serif;">` +
          `<div style="max-width: 560px; margin: 0 auto; border: 1px solid #d4d4d8; border-radius: 12px; overflow: hidden; background-color: #ffffff;">` +
            `<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; background-color: #f3f4f6; border-bottom: 1px solid #d4d4d8;">` +
              `<span style="font-size: 12px; font-weight: 700; color: #171717; overflow-wrap: anywhere;">${name}</span>` +
              `<span style="display: inline-flex; align-items: center; gap: 6px; flex: none;"><span style="font-size: 10px; font-weight: 700; letter-spacing: 0.5px; color: #6b7280;">${badge}</span>${downloadPill}</span>` +
            `</div>` +
            `<div style="background-color: #eef2f7; padding: 18px;">` +
              `<div style="max-width: 360px; margin: 0 auto; background-color: #ffffff; border: 1px solid #d4d4d8; border-radius: 6px; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12); padding: 18px 20px; min-height: 230px;">${buildDocumentPreviewInner(att)}</div>` +
            `</div>` +
            `<div style="padding: 8px 12px; background-color: #f8fafc; border-top: 1px solid #e5e5e5; font-size: 11px; color: #6b7280; text-align: center;">Embedded document preview / ${name} / ${size} MB estimated</div>` +
          `</div>` +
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
    const baseTotal = totalBytes(baseList) + pdfPreviewBytesFor(baseList);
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
    setFileModeOptions('file', 'card');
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
    setFileModeOptions(fileCategory(att.name, att.mime), att.mode || 'card');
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
    if (el.attachmentTray || el.attachmentList) hydrateAttachmentMedia(document, false);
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
      const modeLabel = modeLabelFor(fileCategory(att.name, att.mime), att.mode).replace(/ \((?:embedded|as is)\)$/i, '');
      return (
        `<div class="attachment-chip${over ? ' is-over' : ''}" data-attachment-id="${escapeHtml(att.id)}">` +
          `<span class="attachment-chip-badge" aria-hidden="true">${escapeHtml(fileBadge(att.name))}</span>` +
          `<span class="attachment-chip-copy">` +
            `<strong title="${escapeHtml(att.name)}">${escapeHtml(att.name)}</strong>` +
            `<span>${escapeHtml(formatMb(att.size))} MB estimated / ${modeLabel}${over ? ' / OVER 25 MB LIMIT' : ''}</span>` +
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
    if (mediaPreviewAttachmentId === id) closeMediaPreview();
    revokeMediaUrl(id);
    state.attachments = state.attachments.filter((item) => item.id !== id);
    findBlocks(id).forEach((node) => node.remove());
    if (editingId === id) GM.closeAllPopovers();
    renderAttachmentTray();
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    if (GM.renderPreview) GM.renderPreview();
    if (GM.showToast) GM.showToast(`Removed ${att.name} from attachments.`, 'info');
  }

  function clearAttachments() {
    if (mediaPreviewAttachmentId) closeMediaPreview();
    revokeAllMediaUrls();
    state.attachments = [];
    if (editingId) resetEditor();
    renderAttachmentTray();
  }

  function restoreAttachments(list) {
    const VALID_MODES = ['card', 'button', 'audio', 'video', 'embed'];
    if (mediaPreviewAttachmentId) closeMediaPreview();
    revokeAllMediaUrls();
    const clean = (Array.isArray(list) ? list : [])
      .filter((att) => att && typeof att === 'object' && typeof att.dataUrl === 'string' && /^data:/i.test(att.dataUrl))
      .map((att, index) => {
        const name = String(att.name || `file_${index + 1}`);
        const mime = normalizeMime(att.mime, name);
        const category = fileCategory(name, mime);
        const allowed = allowedModesFor(category);
        const requested = VALID_MODES.includes(att.mode) ? att.mode : '';
        return {
          id: String(att.id || `att_restored_${Date.now()}_${index}`),
          name,
          size: Math.max(0, Number(att.size) || 0),
          mime,
          dataUrl: att.dataUrl,
          mode: allowed.includes(requested) ? requested : defaultModeFor(category),
          label: String(att.label || makeAutoLabel(name)),
        };
      });
    state.attachments = clean;
    renderAttachmentTray();
    const embedPdfs = clean.filter((att) => att.mode === 'embed' && fileCategory(att.name, att.mime) === 'pdf');
    if (embedPdfs.length > 0) {
      setTimeout(() => {
        embedPdfs.forEach((att) => {
          if (state.attachments.includes(att)) ensurePdfPreviewImages(att).catch(() => null);
        });
      }, 60);
    }
    return clean;
  }

  function dataUrlToBlob(dataUrl) {
    const raw = String(dataUrl || '');
    const comma = raw.indexOf(',');
    if (comma < 0) return null;
    const meta = raw.slice(0, comma);
    const body = raw.slice(comma + 1);
    const mimeMatch = /^data:([^;,]+)/i.exec(meta);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    if (/;base64/i.test(meta)) {
      const binary = atob(body.replace(/\s+/g, ''));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(body)], { type: mime });
  }

  function downloadAttachment(id) {
    const att = (state.attachments || []).find((item) => item.id === id);
    if (!att) {
      if (GM.showToast) GM.showToast('That file is no longer attached to this draft.', 'warning');
      return false;
    }
    let blob = null;
    try { blob = dataUrlToBlob(att.dataUrl); } catch { blob = null; }
    if (!blob) {
      if (GM.showToast) GM.showToast(`Could not prepare ${att.name}. Try attaching the file again.`, 'error');
      return false;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = att.name || 'attachment';
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    if (GM.showToast) GM.showToast(`Download started for ${att.name}.`, 'success');
    return true;
  }

  let lastMediaPreviewFocus = null;
  let mediaPreviewAttachmentId = '';

  function openMediaPreview(id) {
    const att = findAttachment(id);
    if (!att) {
      if (GM.showToast) GM.showToast('That file is no longer attached to this draft.', 'warning');
      return;
    }
    if (!el.mediaPreviewModal || !el.mediaPreviewBody) {
      downloadAttachment(id);
      return;
    }
    const category = fileCategory(att.name, att.mime);
    lastMediaPreviewFocus = document.activeElement;
    mediaPreviewAttachmentId = id;
    if (el.mediaPreviewTitle) el.mediaPreviewTitle.textContent = att.name || 'File preview';
    el.mediaPreviewBody.innerHTML = '';
    if (category === 'video') {
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.className = 'media-preview-video';
      video.src = getMediaUrl(att);
      el.mediaPreviewBody.appendChild(video);
    } else if (category === 'pdf') {
      const frame = document.createElement('iframe');
      frame.src = getMediaUrl(att);
      frame.title = `Embedded PDF preview: ${att.name}`;
      frame.className = 'media-preview-frame';
      el.mediaPreviewBody.appendChild(frame);
    } else {
      const note = document.createElement('p');
      note.className = 'muted text-sm media-preview-note';
      note.textContent = 'This file has no in-app preview. Use Download File to open it with your computer.';
      el.mediaPreviewBody.appendChild(note);
    }
    el.mediaPreviewModal.classList.remove('hidden');
    const video = el.mediaPreviewBody.querySelector('video');
    if (video) {
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
    }
  }

  function closeMediaPreview() {
    if (!el.mediaPreviewModal || el.mediaPreviewModal.classList.contains('hidden')) return;
    const video = el.mediaPreviewBody ? el.mediaPreviewBody.querySelector('video') : null;
    if (video) {
      try { video.pause(); } catch { /* ignore */ }
      video.removeAttribute('src');
      try { video.load(); } catch { /* ignore */ }
    }
    if (el.mediaPreviewBody) el.mediaPreviewBody.innerHTML = '';
    el.mediaPreviewModal.classList.add('hidden');
    mediaPreviewAttachmentId = '';
    if (lastMediaPreviewFocus && typeof lastMediaPreviewFocus.focus === 'function') {
      try { lastMediaPreviewFocus.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
    lastMediaPreviewFocus = null;
  }

  function buildPreviewNotice() {
    const list = Array.isArray(state.attachments) ? state.attachments : [];
    if (list.length === 0) return '';
    const total = totalBytes(list);
    const limitError = limitErrorFor(list);
    const rows = list.map((att) => {
      const over = Number(att.size) >= MAX_BYTES;
      const idAttr = escapeHtml(att.id);
      return (
        `<tr data-gm-attachment-download="${idAttr}" style="cursor: pointer;">` +
          `<td width="44" valign="top" style="padding: 8px 10px 8px 0;">` +
            `<span style="display: inline-block; background-color: ${over ? '#b91c1c' : '#171717'}; color: #ffffff; font-family: Arial, Helvetica, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.4px; padding: 5px 6px; border-radius: 5px;">${escapeHtml(fileBadge(att.name))}</span>` +
          `</td>` +
          `<td valign="top" style="padding: 6px 0; font-family: Arial, Helvetica, sans-serif;">` +
            `<div style="font-size: 13px; font-weight: 700; color: #171717; line-height: 1.35;">${escapeHtml(att.name)}</div>` +
            `<div style="font-size: 11px; color: ${over ? '#b91c1c' : '#6b7280'}; margin-top: 2px;">${escapeHtml(formatMb(att.size))} MB estimated / ${escapeHtml(({ card: 'Shown as file card', button: 'Shown as button', audio: 'Embedded audio player', video: 'Embedded video player', embed: fileCategory(att.name, att.mime) === 'pdf' ? 'Embedded PDF viewer' : 'Embedded document preview' })[att.mode] || 'Shown as file card')} / Click to download</div>` +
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
          `<div style="font-size: 11px; color: #374151; margin-bottom: 6px;">Click a file button, file card or download row to save the file in this preview.</div>` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">${rows}</table>` +
          limitLine +
        `</div>` +
      `</div>`
    );
  }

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
    const requestedMode = el.fileModeSelect.value;
    const mode = allowed.includes(requestedMode) ? requestedMode : defaultModeFor(category);

    if (editing) {
      revokeMediaUrl(editing.id);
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
      };
      state.attachments.push(att);
      insertAttachmentBlock(att);
    }

    const activeAtt = editing || (state.attachments.length ? state.attachments[state.attachments.length - 1] : null);
    if (activeAtt && activeAtt.mode === 'embed' && fileCategory(activeAtt.name, activeAtt.mime) === 'pdf') {
      ensurePdfPreviewImages(activeAtt).catch(() => null);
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
      syncModeOptionsForFile(true);
      syncModeUI();
      if (file) updateAutoLabelFor(file.name || 'file');
      updateFormState();
    });

    el.fileModeSelect?.addEventListener('change', () => {
      syncModeUI();
      updateFormState();
    });

    el.confirmFileBtn?.addEventListener('click', confirmFile);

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

    const handleEditorMediaAction = (target) => {
      if (!target || typeof target.closest !== 'function') return false;
      const audioBtn = target.closest('[data-gm-audio-toggle]');
      if (audioBtn) {
        toggleAudio(audioBtn.getAttribute('data-gm-audio-toggle'));
        return true;
      }
      const downloadBtn = target.closest('[data-gm-attachment-download]');
      if (downloadBtn) {
        downloadAttachment(downloadBtn.getAttribute('data-gm-attachment-download'));
        return true;
      }
      const videoOpen = target.closest('[data-gm-video-launch]');
      if (videoOpen) {
        openMediaPreview(videoOpen.getAttribute('data-gm-video-launch'));
        return true;
      }
      const docOpen = target.closest('[data-gm-doc-open]');
      if (docOpen) {
        openMediaPreview(docOpen.getAttribute('data-gm-doc-open'));
        return true;
      }
      return false;
    };

    el.richEditor?.addEventListener('click', (e) => {
      if (!handleEditorMediaAction(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    });

    el.richEditor?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target && e.target.closest
        ? e.target.closest('[data-gm-audio-toggle], [data-gm-attachment-download], [data-gm-video-launch], [data-gm-doc-open]')
        : null;
      if (!target) return;
      e.preventDefault();
      e.stopPropagation();
      handleEditorMediaAction(target);
    });

    el.closeMediaPreviewModal?.addEventListener('click', closeMediaPreview);
    el.mediaPreviewDoneBtn?.addEventListener('click', closeMediaPreview);
    el.mediaPreviewModal?.addEventListener('click', (e) => {
      if (e.target === el.mediaPreviewModal) closeMediaPreview();
    });
    el.mediaPreviewDownloadBtn?.addEventListener('click', () => {
      if (mediaPreviewAttachmentId) downloadAttachment(mediaPreviewAttachmentId);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.mediaPreviewModal && !el.mediaPreviewModal.classList.contains('hidden')) closeMediaPreview();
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
    download: downloadAttachment,
    toggleAudio,
    hydrateMedia: hydrateAttachmentMedia,
    prepareOutgoingHtml,
    openMediaPreview,
    closeMediaPreview,
    buildBlockHtml,
    buildPreviewNotice,
    ensurePdfPreviewImages,
    ensureAllPdfPreviews,
    getPdfPreviewInfo,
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
  GM.downloadAttachment = downloadAttachment;
  GM.toggleAttachmentAudio = toggleAudio;
  GM.hydrateAttachmentMedia = hydrateAttachmentMedia;
  GM.prepareOutgoingHtml = prepareOutgoingHtml;
  GM.ensurePdfPreviewImages = ensurePdfPreviewImages;
  GM.ensureAllPdfPreviews = ensureAllPdfPreviews;
  GM.getPdfPreviewInfo = getPdfPreviewInfo;
  GM.openAttachmentPreview = openMediaPreview;
  GM.renderAttachmentTray = renderAttachmentTray;
  GM.formatAttachmentMb = formatMb;
})();
