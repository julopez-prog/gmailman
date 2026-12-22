/* ============================================================
   G-MAILMAN - GMAIL TRANSPORTS
   Google OAuth (Gmail REST API) / Standalone Apps Script URL
   Delivery orchestration (throttle, retry, queue, reports) lives
   in js/delivery.js.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  const K = GM.STORAGE_KEYS;
  const { escapeHtml, normalizeEmail } = GM;

  /* ---------- Sender status UI ---------- */
  function updateSenderStatusUI() {
    const hasOAuth = Boolean(state.oauthToken);
    const hasScript = Boolean(state.autoSenderUrl);

    if (hasOAuth) {
      const label = state.senderEmail || 'Connected Gmail';
      el.topbarSenderBtn.classList.add('connected');
      el.topbarSenderText.textContent = `Sender: ${label}`;
      el.senderBanner.classList.add('connected');
      el.senderBannerTitle.textContent = `Sending as Current User: ${label}`;
      el.senderBannerDesc.textContent = 'Every email will automatically send from your signed-in Gmail with the full personalized template.';
      el.bannerConnectBtn.textContent = 'SWITCH GMAIL ACCOUNT';
    } else if (hasScript) {
      el.topbarSenderBtn.classList.add('connected');
      el.topbarSenderText.textContent = 'Sender: Standalone Script';
      el.senderBanner.classList.add('connected');
      el.senderBannerTitle.textContent = 'Connected: Standalone Gmail Script Auto-Sender';
      el.senderBannerDesc.textContent = 'Clicking Send will automatically dispatch personalized emails via your deployed Gmail script.';
      el.bannerConnectBtn.textContent = 'CHANGE SENDER';
    } else {
      el.topbarSenderBtn.classList.remove('connected');
      el.topbarSenderText.textContent = 'Sender: Not Connected';
      el.senderBanner.classList.remove('connected');
      el.senderBannerTitle.textContent = 'Connect Your Gmail to Auto-Send';
      el.senderBannerDesc.textContent = 'Connect Google Sign-In (sends as the current user’s Gmail) or paste a standalone Gmail script URL.';
      el.bannerConnectBtn.textContent = 'CONNECT MY GMAIL';
    }
  }

  /* ---------- MIME encoding helpers ---------- */
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function utf8ToBase64Url(str) {
    return utf8ToBase64(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function encodeSubjectHeader(subject) {
    return `=?UTF-8?B?${utf8ToBase64(String(subject || '').replace(/[\r\n]+/g, ' '))}?=`;
  }

  /* Build an RFC 2822 MIME message with inline images, Cc/Bcc and confidential headers */
  function buildMimeMessage({ from, to, cc, bcc, subject, html, confidential }) {
    const relatedParts = [];
    let imgIndex = 0;

    const htmlWithCids = String(html || '').replace(/src="data:(image\/[^;]+);base64,([^"]+)"/gi, (_, mime, b64) => {
      const ext = mime.split('/')[1]?.replace(/[^a-z0-9]/gi, '') || 'png';
      const cid = `gm_img_${++imgIndex}@mailman`;
      const filename = `image_${imgIndex}.${ext}`;
      relatedParts.push(
        [
          `Content-Type: ${mime}; name="${filename}"`,
          'Content-Transfer-Encoding: base64',
          `Content-ID: <${cid}>`,
          `Content-Disposition: inline; filename="${filename}"`,
          '',
          b64.replace(/(.{76})/g, '$1\r\n'),
        ].join('\r\n')
      );
      return `src="cid:${cid}"`;
    });

    const headers = [
      from ? `From: ${from}` : null,
      `To: ${to}`,
      cc ? `Cc: ${cc}` : null,
      bcc ? `Bcc: ${bcc}` : null,
      `Subject: ${encodeSubjectHeader(subject)}`,
      confidential ? 'X-Confidential-Mode: true' : null,
      confidential ? `X-Confidential-Expiry: ${confidential.expiresAt}` : null,
      'MIME-Version: 1.0',
    ].filter(Boolean);

    if (relatedParts.length === 0) {
      return [
        ...headers,
        'Content-Type: text/html; charset="UTF-8"',
        'Content-Transfer-Encoding: base64',
        '',
        utf8ToBase64(htmlWithCids).replace(/(.{76})/g, '$1\r\n'),
      ].join('\r\n');
    }

    const boundary = `----=_GM_MAILMAN_MIME_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const htmlPart = [
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      utf8ToBase64(htmlWithCids).replace(/(.{76})/g, '$1\r\n'),
    ].join('\r\n');

    return [
      ...headers,
      `Content-Type: multipart/related; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      htmlPart,
      ...relatedParts.map((part) => `--${boundary}\r\n${part}`),
      `--${boundary}--`,
    ].join('\r\n');
  }

  function newBatchId() {
    try {
      if (window.crypto && crypto.randomUUID) return `gm_${crypto.randomUUID()}`;
    } catch { /* ignore */ }
    return `gm_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  /* ---------- Google Sign-In (OAuth token client) ---------- */
  function resetOAuthButtons() {
    GM.setButtonLoading(el.oauthConnectBtn, false);
    GM.setButtonLoading(el.bannerConnectBtn, false);
  }

  function connectGoogleOAuth() {
    if (window.location.protocol === 'file:') {
      GM.showToast('Google Sign-In requires https:// or http://localhost (it cannot run from file://).', 'error');
      return;
    }

    const clientId = el.oauthClientId.value.trim() || state.oauthClientId || GM.DEFAULT_OAUTH_CLIENT_ID;
    if (!clientId) {
      GM.showToast('Please paste your Google OAuth Client ID first.', 'error');
      el.oauthClientId.focus();
      return;
    }

    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      GM.showToast('Google Sign-In library is still loading or blocked. Check your internet connection.', 'error');
      return;
    }

    state.oauthClientId = clientId;
    localStorage.setItem(K.OAUTH_CLIENT_ID, clientId);

    GM.setButtonLoading(el.oauthConnectBtn, true, 'WAITING FOR GOOGLE...');
    GM.setButtonLoading(el.bannerConnectBtn, true, 'WAITING FOR GOOGLE...');

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email',
      error_callback: (err) => {
        resetOAuthButtons();
        GM.showToast(`Google Sign-In popup error (${err?.type || 'closed'}). Allow popups or try Option B.`, 'error');
      },
      callback: async (resp) => {
        if (resp.error) {
          resetOAuthButtons();
          const hint = resp.error === 'access_denied'
            ? 'Add your Gmail under Test Users in Google Cloud Console, or use Option B.'
            : resp.error;
          GM.showToast(`Google Sign-In failed: ${hint}`, 'error');
          return;
        }

        state.oauthToken = resp.access_token;
        try {
          const infoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${state.oauthToken}` },
          });
          const userInfo = await infoRes.json();
          state.senderEmail = userInfo.email || 'Connected Gmail';
        } catch {
          state.senderEmail = 'Connected Gmail';
        }

        resetOAuthButtons();
        updateSenderStatusUI();
        el.senderSetupModal.classList.add('hidden');
        GM.showToast(`Connected as ${state.senderEmail}. Ready to auto-send.`, 'success');
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  }

  /* ---------- Gmail REST API: single recipient ---------- */
  async function sendOneViaOAuth(person, payload, options = {}) {
    const toEmail = normalizeEmail(person.email);
    const ctx = GM.tokens.buildContext(person);
    const subject = GM.tokens.isSubjectTokensEnabled()
      ? GM.tokens.renderSubject(payload.subject, ctx)
      : payload.subject;
    const html = GM.getComposedHtml(person, payload.htmlTemplate, payload);

    const mime = buildMimeMessage({
      from: state.senderEmail || undefined,
      to: toEmail,
      cc: options.stripCcBcc ? undefined : (payload.cc || undefined),
      bcc: options.stripCcBcc ? undefined : (payload.bcc || undefined),
      subject,
      html,
      confidential: payload.confidential,
    });

    try {
      const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${state.oauthToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: utf8ToBase64Url(mime) }),
      });

      if (res.status === 401) {
        state.oauthToken = '';
        updateSenderStatusUI();
        return { ok: false, detail: 'Gmail session expired. Reconnect your Gmail sender.', retryable: false };
      }

      let data = {};
      try { data = await res.json(); } catch { /* non-JSON error body */ }
      if (!res.ok) {
        const message = data.error?.message || `HTTP ${res.status}`;
        const retryable = res.status === 429 || res.status >= 500;
        return { ok: false, detail: message, retryable, status: res.status };
      }

      return {
        ok: true,
        detail: `Sent from ${state.senderEmail || 'your Gmail'}${payload.cc && !options.stripCcBcc ? ' (Cc included)' : ''}`,
        id: data.id || '',
        retryable: false,
      };
    } catch (err) {
      return { ok: false, detail: err.message || 'Network error', retryable: true };
    }
  }

  /* ---------- Standalone Apps Script Web App: batch ---------- */
  async function sendBatchViaScript(batch, payload, batchId) {
    const htmlTemplate = GM.decorateTemplate(payload.htmlTemplate, payload);
    const subjectTokens = GM.tokens.isSubjectTokensEnabled();
    /* Each recipient gets client-rendered HTML + subject so every token (not just {{name}}) resolves */
    const recipients = batch.map((t) => {
      const ctx = GM.tokens.buildContext(t);
      return {
        name: t.name,
        email: normalizeEmail(t.email),
        subject: subjectTokens ? GM.tokens.renderSubject(payload.subject, ctx) : payload.subject,
        html: GM.tokens.render(htmlTemplate, ctx),
        idempotencyKey: `${batchId}:${normalizeEmail(t.email)}`,
      };
    });

    let response;
    try {
      response = await fetch(state.autoSenderUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          batchId,
          subject: payload.subject,
          htmlTemplate,
          cc: payload.cc || '',
          bcc: payload.bcc || '',
          confidential: payload.confidential || null,
          recipients,
        }),
      });
    } catch (err) {
      const error = new Error(err.message || 'Network error while contacting the Gmail script.');
      error.retryable = true;
      throw error;
    }

    let data;
    try {
      data = await response.json();
    } catch {
      const error = new Error('The standalone script returned an unreadable response. Check its deployment access settings.');
      error.retryable = response.status >= 500 || response.status === 429;
      throw error;
    }
    if (!data.ok) {
      const error = new Error(data.error || 'Standalone script send failed.');
      error.retryable = true;
      throw error;
    }
    return { results: Array.isArray(data.results) ? data.results : [] };
  }

  /* ---------- Event wiring (sender setup modal) ---------- */
  function initSender() {
    const openSenderModal = () => el.senderSetupModal.classList.remove('hidden');
    const closeSenderModal = () => el.senderSetupModal.classList.add('hidden');

    el.topbarSenderBtn.addEventListener('click', openSenderModal);
    el.openSenderSetupBtn.addEventListener('click', openSenderModal);
    el.bannerConnectBtn.addEventListener('click', () => {
      if (state.oauthClientId && !state.autoSenderUrl) connectGoogleOAuth();
      else openSenderModal();
    });
    el.closeSenderModal.addEventListener('click', closeSenderModal);
    el.doneSenderModalBtn.addEventListener('click', closeSenderModal);
    el.senderSetupModal.addEventListener('click', (e) => {
      if (e.target === el.senderSetupModal) closeSenderModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !state.tutorActive && !el.senderSetupModal.classList.contains('hidden')) {
        closeSenderModal();
      }
    });

    el.oauthConnectBtn.addEventListener('click', connectGoogleOAuth);

    el.saveAutoSenderBtn.addEventListener('click', () => {
      const url = el.autoSenderUrl.value.trim();
      if (!url) {
        GM.showToast('Please paste your standalone script Web App URL.', 'error');
        return;
      }
      state.autoSenderUrl = url;
      localStorage.setItem(K.AUTO_SENDER_URL, url);
      updateSenderStatusUI();
      closeSenderModal();
      GM.showToast('Standalone Gmail Sender connected.', 'success');
    });

    el.disconnectSenderBtn.addEventListener('click', () => {
      state.oauthToken = '';
      state.senderEmail = '';
      state.autoSenderUrl = '';
      el.autoSenderUrl.value = '';
      localStorage.removeItem(K.AUTO_SENDER_URL);
      updateSenderStatusUI();
      GM.showToast('Disconnected Gmail sender.', 'info');
    });
  }

  Object.assign(GM, {
    initSender,
    updateSenderStatusUI,
    buildMimeMessage,
    newBatchId,
    sendOneViaOAuth,
    sendBatchViaScript,
  });
})();
