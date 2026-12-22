/* ============================================================
   G-MAILMAN - PERSONALIZATION TOKEN ENGINE
   Built-in tokens + custom campaign/recipient tokens with
   `| default:"…"` fallbacks, subject-line opt-in and linter.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const K = GM.STORAGE_KEYS;

  const BUILTINS = [
    { key: 'name', desc: 'Recipient full name. Falls back to “Friend”.' },
    { key: 'first_name', desc: 'First word of the recipient name.' },
    { key: 'last_name', desc: 'Remaining words of the recipient name.' },
    { key: 'email', desc: 'Recipient email address.' },
    { key: 'company', desc: 'Recipient company (import column 3 or campaign value).' },
    { key: 'role', desc: 'Recipient role (import column 4 or campaign value).' },
    { key: 'date', desc: 'Today’s date (e.g., December 22, 2026).' },
    { key: 'sender_name', desc: 'Brand-kit sender name or connected Gmail address.' },
    { key: 'unsubscribe_url', desc: 'Pre-filled unsubscribe mailto link for each recipient.' },
  ];
  const BUILTIN_KEYS = new Set(BUILTINS.map((b) => b.key));

  const TOKEN_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:\|\s*default\s*:\s*(?:"([^"]*)"|'([^']*)'))?\s*\}\}/g;
  const BROAD_RE = /\{\{([\s\S]*?)\}\}/g;
  const INNER_RE = /^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:\|\s*default\s*:\s*(?:"([^"]*)"|'([^']*)'))?\s*$/;

  /* ---------- Persisted configuration ---------- */
  const STORE_KEY = K.CUSTOM_TOKENS || 'gmailman_tokens_v1';
  let store = loadStore();

  function loadStore() {
    const saved = GM.readJsonStorage(STORE_KEY, null);
    const base = { subjectTokens: false, custom: [] };
    if (!saved || typeof saved !== 'object') return base;
    return {
      subjectTokens: Boolean(saved.subjectTokens),
      custom: Array.isArray(saved.custom)
        ? saved.custom.filter((t) => t && typeof t.key === 'string').map((t) => ({
            key: t.key.toLowerCase().replace(/[^a-z0-9_]/g, ''),
            source: t.source === 'recipient' ? 'recipient' : 'campaign',
            value: String(t.value || ''),
            fallback: String(t.fallback || ''),
          }))
        : [],
    };
  }

  function save() {
    GM.writeJsonStorage(STORE_KEY, store);
  }

  function getCustomDefs() {
    return store.custom;
  }

  function isSubjectTokensEnabled() {
    return Boolean(store.subjectTokens);
  }

  function setSubjectTokens(enabled) {
    store.subjectTokens = Boolean(enabled);
    save();
  }

  function customMap() {
    const map = {};
    store.custom.forEach((t) => { if (t.key) map[t.key] = t; });
    return map;
  }

  function knownKeys() {
    return new Set([...BUILTIN_KEYS, ...store.custom.map((t) => t.key).filter(Boolean)]);
  }

  /* ---------- Rendering ---------- */
  function buildContext(recipient, extra = {}) {
    const r = recipient || {};
    const name = String(r.name || '').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    const brand = extra.brandKit || (GM.brandKit ? GM.brandKit.get() : GM.DEFAULT_BRAND_KIT) || GM.DEFAULT_BRAND_KIT;
    const toEmail = String(r.email || '').trim().toLowerCase();
    const unsubEmail = brand.unsubscribeEmail || 'unsubscribe@example.com';
    const unsubSubject = encodeURIComponent('Unsubscribe request');
    const unsubBody = encodeURIComponent(`Please unsubscribe ${toEmail || 'this address'} from future emails.`);
    const senderName = (brand.senderName || '').trim() || (GM.state && GM.state.senderEmail) || 'G-Mailman';
    return {
      recipient: r,
      custom: customMap(),
      values: {
        name,
        first_name: String(r.first_name || parts[0] || '').trim(),
        last_name: String(r.last_name || parts.slice(1).join(' ') || '').trim(),
        email: toEmail,
        company: String(r.company || (r.meta && r.meta.company) || '').trim(),
        role: String(r.role || (r.meta && r.meta.role) || '').trim(),
        date: new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }),
        sender_name: senderName,
        unsubscribe_url: `mailto:${unsubEmail}?subject=${unsubSubject}&body=${unsubBody}`,
      },
    };
  }

  function resolveValue(key, inlineDefault, ctx) {
    const custom = ctx.custom[key];
    let value = '';

    if (Object.prototype.hasOwnProperty.call(ctx.values, key)) {
      value = ctx.values[key];
    } else if (custom) {
      if (custom.source === 'recipient') {
        const r = ctx.recipient || {};
        value = String(r[custom.value] ?? (r.meta ? r.meta[custom.value] : '') ?? '').trim();
      } else {
        value = String(custom.value || '').trim();
      }
      if (!value) value = String(custom.fallback || '').trim();
    }

    if (!value && inlineDefault !== undefined) value = inlineDefault;
    if (!value && key === 'name') value = GM.FALLBACK_NAME || 'Friend';
    return value;
  }

  function escapeValue(value, forSubject) {
    const s = String(value ?? '');
    if (forSubject) return s.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    return GM.escapeHtml(s);
  }

  /* Replace all valid tokens in text. Unknown tokens use inline defaults or become empty. */
  function render(text, ctx, opts = {}) {
    const forSubject = Boolean(opts.forSubject);
    return String(text ?? '').replace(TOKEN_RE, (_, key, dq, sq) => {
      const inlineDefault = dq !== undefined ? dq : sq;
      const raw = resolveValue(key, inlineDefault, ctx);
      const safe = escapeValue(raw, forSubject);
      if (key === 'unsubscribe_url' && !forSubject) {
        return GM.escapeHtml(raw); /* URL already safe; escaped for attribute context */
      }
      return safe;
    });
  }

  /* Render subject only when the explicit opt-in toggle is enabled */
  function renderSubject(subject, ctx) {
    if (!store.subjectTokens) return String(subject ?? '');
    return render(subject, ctx, { forSubject: true });
  }

  /* ---------- Linter ---------- */
  function lint(text) {
    const known = knownKeys();
    const result = { tokens: [], unknown: [], malformed: [] };
    const src = String(text || '');
    let m;
    BROAD_RE.lastIndex = 0;
    while ((m = BROAD_RE.exec(src))) {
      const inner = m[1];
      const parsed = inner.match(INNER_RE);
      if (!parsed) {
        result.malformed.push({ raw: m[0], inner: inner.trim() });
        continue;
      }
      const key = parsed[1].toLowerCase();
      const hasDefault = parsed[2] !== undefined || parsed[3] !== undefined;
      const token = { raw: m[0], key, known: known.has(key), hasDefault };
      result.tokens.push(token);
      if (!token.known) result.unknown.push(token);
    }
    return result;
  }

  function countUnknown(text) {
    const res = lint(text);
    return { unknown: res.unknown.length, malformed: res.malformed.length, total: res.unknown.length + res.malformed.length };
  }

  /* Replace unknown & malformed tokens with inline defaults (or remove them) */
  function replaceMissing(text) {
    let changed = 0;
    const known = knownKeys();
    const out = String(text || '').replace(BROAD_RE, (full, inner) => {
      const parsed = inner.match(INNER_RE);
      if (parsed && known.has(parsed[1].toLowerCase())) return full; /* valid token: keep */
      changed++;
      if (parsed) {
        if (parsed[2] !== undefined) return parsed[2];
        if (parsed[3] !== undefined) return parsed[3];
      }
      return '';
    });
    return { text: out, changed };
  }

  /* Collect unique unknown token keys for human-readable messages */
  function describeUnknown(text) {
    const res = lint(text);
    const names = [];
    res.unknown.forEach((t) => { const label = `{{${t.key}}}`; if (!names.includes(label)) names.push(label); });
    res.malformed.forEach((t) => { const label = t.raw.length > 28 ? `${t.raw.slice(0, 28)}…` : t.raw; if (!names.includes(label)) names.push(label); });
    return names;
  }

  /* ---------- Token reference UI ---------- */
  function renderTokenUI() {
    const list = GM.el && GM.el.tokensBuiltin;
    if (list) {
      list.innerHTML = BUILTINS.map((b) =>
        `<button type="button" class="token-chip" data-insert-token="{{${b.key}}}" title="${GM.escapeHtml(b.desc)} / Click to insert"><code>{{${b.key}}}</code></button>`
      ).join('');
    }

    const rows = GM.el && GM.el.tokenRows;
    if (rows) {
      if (store.custom.length === 0) {
        rows.innerHTML = '<p class="muted text-xs">No custom tokens yet. Add one to map campaign values or recipient fields (e.g., <code>{{event_date}}</code> or <code>{{chapter}}</code>).</p>';
      } else {
        rows.innerHTML = store.custom.map((t, i) =>
          `<div class="token-row" data-token-index="${i}">` +
            `<div class="field"><label>Token key</label><input class="input token-key" type="text" value="${GM.escapeHtml(t.key)}" placeholder="event_date" /></div>` +
            `<div class="field"><label>Source</label><select class="select-input token-source">` +
              `<option value="campaign"${t.source === 'campaign' ? ' selected' : ''}>Campaign value</option>` +
              `<option value="recipient"${t.source === 'recipient' ? ' selected' : ''}>Recipient field / meta key</option>` +
            `</select></div>` +
            `<div class="field"><label>${t.source === 'recipient' ? 'Field name' : 'Value'}</label><input class="input token-value" type="text" value="${GM.escapeHtml(t.value)}" placeholder="${t.source === 'recipient' ? 'company' : 'March 14, 2026'}" /></div>` +
            `<div class="field"><label>Fallback</label><input class="input token-fallback" type="text" value="${GM.escapeHtml(t.fallback)}" placeholder="Your fallback text" /></div>` +
            `<button type="button" class="icon-btn token-remove" title="Remove token" aria-label="Remove token">&times;</button>` +
          `</div>`
        ).join('');
      }
    }

    if (GM.el && GM.el.subjectTokensToggle) GM.el.subjectTokensToggle.checked = store.subjectTokens;
    updateLintUI();
  }

  function updateLintUI() {
    const box = GM.el && GM.el.tokensLint;
    if (!box) return;
    const html = GM.el.richEditor ? GM.el.richEditor.innerHTML : '';
    const subject = GM.el.emailSubject ? GM.el.emailSubject.value : '';
    const combined = `${html}\n${subject}`;
    const res = lint(combined);
    const names = describeUnknown(combined);

    box.classList.remove('is-ok', 'is-warn', 'is-err');
    const summary = GM.el.tokensSummary;
    if (summary) summary.classList.remove('is-ok', 'is-warn', 'is-err');

    if (res.malformed.length > 0 || res.unknown.length > 0) {
      const hasMalformed = res.malformed.length > 0;
      const issues = res.malformed.length + res.unknown.length;
      box.classList.add(hasMalformed ? 'is-err' : 'is-warn');
      const parts = [];
      if (res.unknown.length) parts.push(`${res.unknown.length} unknown token${res.unknown.length === 1 ? '' : 's'}`);
      if (res.malformed.length) parts.push(`${res.malformed.length} malformed token${res.malformed.length === 1 ? '' : 's'}`);
      box.textContent = `LINTER: ${parts.join(', ')} (${names.join(', ')})`;
      if (summary) {
        summary.textContent = `${issues} TOKEN ISSUE${issues === 1 ? '' : 'S'}`;
        summary.classList.add(hasMalformed ? 'is-err' : 'is-warn');
      }
      const meta = GM.el.wsMetaTokens;
      if (meta) {
        meta.textContent = `${issues} ISSUE${issues === 1 ? '' : 'S'}`;
        meta.classList.remove('is-ok', 'is-warn', 'is-err');
        meta.classList.add(hasMalformed ? 'is-err' : 'is-warn');
      }
      if (GM.el.fixTokensBtn) GM.el.fixTokensBtn.disabled = false;
    } else {
      box.classList.add('is-ok');
      box.textContent = res.tokens.length
        ? `LINTER: ${res.tokens.length} token${res.tokens.length === 1 ? '' : 's'} recognised, all mapped`
        : 'LINTER: No personalization tokens used yet';
      if (summary) {
        if (res.tokens.length) {
          summary.textContent = `${res.tokens.length} TOKEN${res.tokens.length === 1 ? '' : 'S'} OK`;
          summary.classList.add('is-ok');
        } else {
          summary.textContent = 'NO TOKENS';
        }
      }
      const meta = GM.el.wsMetaTokens;
      if (meta) {
        meta.classList.remove('is-warn', 'is-err');
        if (res.tokens.length) {
          meta.textContent = `${res.tokens.length} TOKEN${res.tokens.length === 1 ? '' : 'S'} OK`;
          meta.classList.add('is-ok');
        } else {
          meta.textContent = 'NO TOKENS';
          meta.classList.remove('is-ok');
        }
      }
      if (GM.el.fixTokensBtn) GM.el.fixTokensBtn.disabled = true;
    }
  }

  function insertTokenAtCaret(token) {
    if (GM.insertHtmlAtCaret) {
      GM.insertHtmlAtCaret(token);
      if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    }
  }

  function initTokens() {
    renderTokenUI();

    const panel = GM.el && GM.el.tokensPanel;
    if (!panel) return;

    /* Insert built-in token chips at the editor caret */
    panel.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-insert-token]');
      if (!chip) return;
      insertTokenAtCaret(chip.dataset.insertToken);
      if (GM.showToast) GM.showToast(`Inserted ${chip.dataset.insertToken} into the message.`, 'success');
    });

    GM.el.addTokenBtn?.addEventListener('click', () => {
      store.custom.push({ key: '', source: 'campaign', value: '', fallback: '' });
      renderTokenUI();
      const rows = panel.querySelectorAll('.token-row');
      rows[rows.length - 1]?.querySelector('.token-key')?.focus();
    });

    GM.el.tokenRows?.addEventListener('input', (e) => {
      const row = e.target.closest('[data-token-index]');
      if (!row) return;
      const idx = Number(row.dataset.tokenIndex);
      const def = store.custom[idx];
      if (!def) return;
      if (e.target.classList.contains('token-key')) {
        def.key = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
        if (BUILTIN_KEYS.has(def.key) && def.key) {
          /* Built-in keys cannot be redefined - mark with suffix to keep linter predictable */
          def.key = `${def.key}_custom`;
          e.target.value = def.key;
        }
      } else if (e.target.classList.contains('token-value')) {
        def.value = e.target.value;
      } else if (e.target.classList.contains('token-fallback')) {
        def.fallback = e.target.value;
      }
      save();
      updateLintUI();
      if (GM.renderPreview) GM.renderPreview();
    });

    GM.el.tokenRows?.addEventListener('change', (e) => {
      const row = e.target.closest('[data-token-index]');
      if (!row) return;
      if (e.target.classList.contains('token-source')) {
        const idx = Number(row.dataset.tokenIndex);
        const def = store.custom[idx];
        if (!def) return;
        def.source = e.target.value === 'recipient' ? 'recipient' : 'campaign';
        save();
        renderTokenUI();
      }
    });

    GM.el.tokenRows?.addEventListener('click', (e) => {
      const btn = e.target.closest('.token-remove');
      if (!btn) return;
      const row = btn.closest('[data-token-index]');
      const idx = Number(row.dataset.tokenIndex);
      store.custom.splice(idx, 1);
      save();
      renderTokenUI();
      if (GM.renderPreview) GM.renderPreview();
    });

    GM.el.subjectTokensToggle?.addEventListener('change', () => {
      setSubjectTokens(GM.el.subjectTokensToggle.checked);
      if (GM.renderPreview) GM.renderPreview();
      if (GM.updatePreflight) GM.updatePreflight();
      if (GM.showToast) {
        GM.showToast(
          GM.el.subjectTokensToggle.checked
            ? 'Subject-line tokens enabled. Tokens in the subject will be resolved per recipient.'
            : 'Subject-line tokens disabled. Subjects are sent exactly as typed.',
          'info'
        );
      }
    });

    GM.el.fixTokensBtn?.addEventListener('click', () => {
      const editorResult = replaceMissing(GM.el.richEditor.innerHTML);
      const subjectResult = replaceMissing(GM.el.emailSubject.value);
      if (editorResult.changed === 0 && subjectResult.changed === 0) {
        if (GM.showToast) GM.showToast('No unknown tokens needed fixing.', 'info');
        return;
      }
      if (editorResult.changed > 0) {
        GM.el.richEditor.innerHTML = editorResult.text;
        if (GM.pushEditorHistory) GM.pushEditorHistory(true);
      }
      if (subjectResult.changed > 0) GM.el.emailSubject.value = subjectResult.text;
      if (GM.renderPreview) GM.renderPreview();
      updateLintUI();
      if (GM.updatePreflight) GM.updatePreflight();
      if (GM.showToast) {
        GM.showToast(`Replaced ${editorResult.changed + subjectResult.changed} unknown token(s) with fallbacks.`, 'success');
      }
    });
  }

  GM.tokens = {
    BUILTINS,
    renderTokenUI,
    updateLintUI,
    initTokens,
    getCustomDefs,
    isSubjectTokensEnabled,
    buildContext,
    render,
    renderSubject,
    lint,
    replaceMissing,
    countUnknown,
    describeUnknown,
  };
})();
