/* ============================================================
   G-MAILMAN - SHARED UTILITIES
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const K = GM.STORAGE_KEYS;

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function isValidSyntax(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
  }

  /* Classify an email: invalid / typo / gmail / other valid domain */
  function checkEmail(email) {
    const clean = normalizeEmail(email);
    if (!isValidSyntax(clean)) {
      return { valid: false, eligible: false, typoSuggestion: null, label: 'Invalid format', kind: 'invalid' };
    }

    const at = clean.lastIndexOf('@');
    const local = clean.slice(0, at);
    const domain = clean.slice(at + 1);
    const fixDomain = GM.TYPO_DOMAIN_MAP[domain];

    if (fixDomain) {
      return {
        valid: true,
        eligible: false,
        typoSuggestion: `${local}@${fixDomain}`,
        label: `Typo? → ${fixDomain}`,
        kind: 'typo',
      };
    }

    if (domain === 'gmail.com' || domain === 'googlemail.com') {
      return { valid: true, eligible: true, typoSuggestion: null, label: 'Valid @gmail.com', kind: 'gmail' };
    }

    return { valid: true, eligible: true, typoSuggestion: null, label: `Valid (${domain})`, kind: 'other' };
  }

  function driveImgUrl(fileId) {
    const cleanId = String(fileId || '').trim();
    return cleanId ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(cleanId)}&sz=w1200` : '';
  }

  function parseDriveId(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    const patterns = [
      /\/d\/([a-zA-Z0-9_-]{10,})/,
      /[?&]id=([a-zA-Z0-9_-]{10,})/,
      /^([a-zA-Z0-9_-]{20,})$/,
    ];
    for (const pattern of patterns) {
      const match = raw.match(pattern);
      if (match) return match[1];
    }
    return '';
  }

  function resolveImageSource(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw) || /^data:image\//i.test(raw)) return raw;
    const driveId = parseDriveId(raw);
    return driveId ? driveImgUrl(driveId) : raw;
  }

  function parseEmailList(value) {
    return String(value || '')
      .split(/[,;\s]+/)
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);
  }

  function validateEmailField(value, label) {
    const emails = parseEmailList(value);
    const bad = emails.find((email) => !isValidSyntax(email));
    if (bad) return { ok: false, emails, message: `${label} contains an invalid address: ${bad}` };
    return { ok: true, emails, message: '' };
  }

  function formatScheduleDate(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return 'Unknown time';
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  /* ---------- Local storage helpers ---------- */
  function readJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJsonStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      showToast('Browser storage is unavailable; changes will last only for this session.', 'error');
    }
  }

  /* ---------- Toast messages (toolkit style: tone bar + title + body) ---------- */
  const TOAST_META = {
    success: { title: 'Success', icon: '✓' },
    error: { title: 'Error', icon: '!' },
    warning: { title: 'Warning', icon: '!' },
    info: { title: 'Notice', icon: 'i' },
  };

  function showToast(message, type = 'info', title = '') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const safeType = TOAST_META[type] ? type : 'info';
    const meta = TOAST_META[safeType];

    const toast = document.createElement('div');
    toast.className = `toast toast--${safeType}`;
    toast.setAttribute('role', safeType === 'error' ? 'alert' : 'status');

    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = meta.icon;

    const body = document.createElement('div');
    body.className = 'toast-body';

    const titleEl = document.createElement('div');
    titleEl.className = 'toast-title';
    titleEl.textContent = title || meta.title;

    const msgEl = document.createElement('div');
    msgEl.className = 'toast-msg';
    msgEl.textContent = message;

    body.append(titleEl, msgEl);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '\u00d7';

    const dismiss = () => {
      if (!document.body.contains(toast) || toast.classList.contains('is-leaving')) return;
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 220);
    };

    closeBtn.addEventListener('click', dismiss);
    toast.append(icon, body, closeBtn);
    container.appendChild(toast);

    while (container.children.length > 4) {
      container.firstElementChild.remove();
    }
    setTimeout(dismiss, safeType === 'error' ? 6000 : 4200);
  }

  /* ---------- Button loading state (toolkit spinner) ---------- */
  function setButtonLoading(btn, loading, label) {
    if (!btn) return;
    if (loading) {
      if (!btn.dataset.originalHtml) btn.dataset.originalHtml = btn.innerHTML;
      btn.disabled = true;
      btn.classList.add('is-loading');
      btn.innerHTML = '';
      const spinner = document.createElement('span');
      spinner.className = 'spinner spinner-sm';
      spinner.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.textContent = label || 'Working...';
      btn.append(spinner, text);
    } else {
      btn.disabled = false;
      btn.classList.remove('is-loading');
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
        delete btn.dataset.originalHtml;
      }
    }
  }

  /* ---------- Files ---------- */
  function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* Convert an uploaded/pasted image into a lightweight data URL (keeps GIF animation) */
  function fileToResizedDataUrl(file, maxWidth = 800) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        if (file && file.type === 'image/gif') {
          resolve(reader.result);
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          resolve(canvas.toDataURL(mime, 0.86));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  Object.assign(GM, {
    escapeHtml,
    normalizeEmail,
    isValidSyntax,
    checkEmail,
    driveImgUrl,
    parseDriveId,
    resolveImageSource,
    parseEmailList,
    validateEmailField,
    formatScheduleDate,
    readJsonStorage,
    writeJsonStorage,
    showToast,
    setButtonLoading,
    downloadTextFile,
    fileToResizedDataUrl,
  });
})();
