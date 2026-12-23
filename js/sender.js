/* ============================================================
   G-MAILMAN - GMAIL TRANSPORTS AND CONNECTION DIALOG
   Google OAuth (Gmail REST API) / Shared Apps Script URL
   Delivery orchestration (throttle, retry, queue, reports) lives
   in js/delivery.js.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  const K = GM.STORAGE_KEYS;
  const { escapeHtml, normalizeEmail } = GM;

  const DEPLOY = GM.DEPLOY_CONFIG || { oauthClientId: '', appsScriptUrl: '', allowUserOverride: true, label: 'G-Mailman Shared Sender' };
  const CLIENT_ID_RE = /^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/;
  const CLIENT_PREFIX_RE = /^[0-9]+-[A-Za-z0-9_-]{8,}$/;

  let pendingStartedAt = 0;
  let pendingFocusTimer = 0;

  /* ============================================================
     CONFIG RESOLUTION (deploy defaults + visitor overrides)
     ============================================================ */
  function getUserClientId() {
    if (!DEPLOY.allowUserOverride) return '';
    return String(localStorage.getItem(K.OAUTH_CLIENT_ID) || '').trim();
  }

  function getUserScriptUrl() {
    if (!DEPLOY.allowUserOverride) return '';
    return String(localStorage.getItem(K.AUTO_SENDER_URL) || '').trim().replace(/\/+$/, '');
  }

  function isSharedScriptOff() {
    return localStorage.getItem(K.SHARED_SCRIPT_OFF) === '1';
  }

  function effectiveClientId() {
    return getUserClientId() || DEPLOY.oauthClientId || '';
  }

  function effectiveScriptUrl() {
    const user = getUserScriptUrl();
    if (user) return user;
    if (!isSharedScriptOff() && DEPLOY.appsScriptUrl) return DEPLOY.appsScriptUrl;
    return '';
  }

  function syncEffectiveSenderState() {
    const userClient = getUserClientId();
    const userScript = getUserScriptUrl();
    state.oauthClientId = effectiveClientId();
    state.oauthClientIdSource = userClient ? 'user' : (DEPLOY.oauthClientId ? 'deploy' : 'none');
    state.autoSenderUrl = effectiveScriptUrl();
    state.autoSenderSource = userScript ? 'user' : (state.autoSenderUrl && state.autoSenderUrl === DEPLOY.appsScriptUrl ? 'deploy' : '');
  }

  function validateClientId(value) {
    const raw = String(value || '').trim();
    if (!raw) {
      return { ok: false, message: 'Paste your Google OAuth Client ID first, or switch to the Shared Gmail Script tab which needs no Google Cloud setup.' };
    }
    if (!CLIENT_ID_RE.test(raw) || !CLIENT_PREFIX_RE.test(raw.replace(/\.apps\.googleusercontent\.com$/, ''))) {
      return { ok: false, message: 'That is not a Web application Client ID. It should look like 1234567890-xxxxxxxx.apps.googleusercontent.com and come from Credentials > OAuth client ID > Web application.' };
    }
    return { ok: true, value: raw };
  }

  function validateScriptUrl(value) {
    const raw = String(value || '').trim().replace(/\/+$/, '');
    if (!raw) return { ok: false, message: 'Paste the deployed Web App URL that ends in /exec.' };
    let url;
    try {
      url = new URL(raw);
    } catch {
      return { ok: false, message: 'That does not look like a valid URL. Copy the Web App URL from Deploy > Manage deployments.' };
    }
    if (url.protocol !== 'https:' || url.hostname !== 'script.google.com') {
      return { ok: false, message: 'Use the https://script.google.com/macros/s/.../exec URL from the Apps Script Web App deployment.' };
    }
    if (/\/dev$/i.test(url.pathname)) {
      return { ok: false, message: 'That is the /dev test URL. Deploy the script and use the /exec URL instead.' };
    }
    if (!/\/exec$/i.test(url.pathname)) {
      return { ok: false, message: 'The Web App URL must end in /exec. Copy it from Deploy > Manage deployments.' };
    }
    return { ok: true, value: raw };
  }

  function originInfo() {
    const loc = window.location;
    const host = loc.hostname;
    const localHost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1';
    if (loc.protocol === 'https:' || (loc.protocol === 'http:' && localHost)) {
      return { allowed: true, origin: loc.origin, display: loc.origin, reason: '', note: '' };
    }
    if (loc.protocol === 'file:') {
      return {
        allowed: false,
        origin: '',
        display: 'file:// (blocked by Google)',
        reason: 'file',
        note: 'This page was opened directly from a file. Google Sign-In cannot run on file://. Serve the folder from http://localhost or https://, then come back. Example: python -m http.server 8765 and open http://localhost:8765.',
      };
    }
    return {
      allowed: false,
      origin: loc.origin,
      display: loc.origin,
      reason: 'insecure',
      note: 'Google Sign-In only runs on https://, http://localhost or http://127.0.0.1. This page uses plain http:// on another host, which Google blocks.',
    };
  }

  function maskClientId(clientId) {
    const id = String(clientId || '');
    if (id.length <= 26) return id || 'not set';
    return `${id.slice(0, 14)}...${id.slice(-14)}`;
  }

  /* ============================================================
     SERVER-SIDE OAUTH BROKER (recommended sign-in)
     The functions/ folder serves /auth/google/* and /api/* on the
     same origin, or set oauthBrokerUrl to a full https:// URL.
     The browser only holds an HttpOnly session cookie.
     ============================================================ */
  let brokerInFlight = null;

  function brokerBase() {
    const raw = String(DEPLOY.oauthBrokerUrl || '').trim().replace(/\/+$/, '');
    if (!raw || raw === 'same-origin' || raw === '/') return '';
    if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
    if (/^https?:\/\//i.test(raw)) return raw;
    return '';
  }

  function brokerEnabled() {
    /* Local file previews cannot host the same-origin broker; keep the manual fallback there */
    if (window.location.protocol === 'file:') return false;
    const raw = String(DEPLOY.oauthBrokerUrl || '').trim();
    if (!raw) return false;
    if (raw === 'same-origin' || raw === '/' || raw === 'same-origin/') return true;
    if (raw.startsWith('/') && !raw.startsWith('//')) return true;
    return /^https?:\/\//i.test(raw);
  }

  function brokerPath(path) {
    return `${brokerBase()}${path || ''}`;
  }

  function hasGoogleTransport() {
    return Boolean(state.brokerConnected) || Boolean(state.oauthToken);
  }

  function stripAuthParams(search) {
    try {
      const params = new URLSearchParams(search || '');
      ['auth', 'auth_code'].forEach((key) => params.delete(key));
      const query = params.toString();
      return query ? `?${query}` : '';
    } catch {
      return '';
    }
  }

  function startBrokerSignIn() {
    if (!brokerEnabled()) return false;
    /* The redirect reloads the app, so keep the current draft and any failed batch for afterwards */
    if (GM.saveSessionDraft) GM.saveSessionDraft();
    try {
      const run = state.lastRun;
      if (run && run.failed > 0 && run.payload && Array.isArray(run.targets) && !run.testMode) {
        sessionStorage.setItem(K.PENDING_RETRY, JSON.stringify({ savedAt: Date.now(), run }));
      }
    } catch { /* ignore storage errors */ }
    const returnTo = `${window.location.pathname || '/'}${stripAuthParams(window.location.search)}`;
    const target = `${brokerPath('/auth/google/start')}?return=${encodeURIComponent(returnTo)}`;
    if (el.brokerSigninBtn) GM.setButtonLoading(el.brokerSigninBtn, true, 'REDIRECTING TO GOOGLE...');
    setTimeout(() => { window.location.assign(target); }, 60);
    return true;
  }

  function brokerEndpointLabel() {
    const raw = String(DEPLOY.oauthBrokerUrl || '').trim().replace(/\/+$/, '');
    let base = window.location.origin;
    if (/^https?:\/\//i.test(raw)) base = raw.replace(/\/+$/, '');
    else if (raw && raw !== 'same-origin' && raw !== '/' && raw.startsWith('/') && !raw.startsWith('//')) base = `${window.location.origin}${raw.replace(/\/+$/, '')}`;
    return base.replace(/^https?:\/\//, '');
  }

  async function refreshBrokerSession(options = {}) {
    if (!brokerEnabled()) return false;
    if (brokerInFlight) return brokerInFlight;
    brokerInFlight = (async () => {
      try {
        const res = await fetch(brokerPath('/api/me'), {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });
        let data = null;
        try { data = await res.json(); } catch { /* non-JSON response */ }
        if (!res.ok || !data || data.ok !== true) {
          state.brokerHealth = 'error';
          state.brokerChecked = true;
          if (options.notify) GM.showToast('The OAuth broker returned an unexpected response. Use CHECK BROKER in the Connect dialog for details.', 'error');
          refreshBrokerUI();
          return false;
        }
        state.brokerHealth = 'ok';
        state.brokerChecked = true;
        if (data.connected && data.email) {
          state.brokerConnected = true;
          state.brokerEmail = String(data.email);
          state.senderEmail = String(data.email);
          state.oauthState = 'connected';
          state.oauthTransport = 'broker';
          refreshBrokerUI();
          updateSenderStatusUI();
          return true;
        }
        state.brokerConnected = false;
        state.brokerEmail = '';
        if (!state.oauthToken) {
          state.oauthTransport = '';
          if (state.oauthState === 'connected') {
            state.oauthState = 'disconnected';
            state.senderEmail = '';
          }
        }
        refreshBrokerUI();
        updateSenderStatusUI();
        return false;
      } catch {
        state.brokerHealth = 'error';
        state.brokerChecked = true;
        if (options.notify) GM.showToast('Could not reach the OAuth broker. Check that functions/ is deployed with the site and oauthBrokerUrl is set in js/deploy-config.js.', 'error');
        refreshBrokerUI();
        return false;
      } finally {
        brokerInFlight = null;
      }
    })();
    return brokerInFlight;
  }

  async function brokerLogout(options = {}) {
    if (!brokerEnabled()) return true;
    try {
      const res = await fetch(brokerPath('/api/logout'), {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      let data = null;
      try { data = await res.json(); } catch { /* non-JSON response */ }
      if (!res.ok || !data || data.ok !== true) {
        if (options.notify !== false) GM.showToast('The broker could not sign out this session. Check the broker connection and try again.', 'error');
        return false;
      }
      return true;
    } catch {
      if (options.notify !== false) GM.showToast('Could not reach the broker to sign out. You can also revoke access at myaccount.google.com/permissions.', 'error');
      return false;
    }
  }

  function markBrokerExpired() {
    state.brokerConnected = false;
    state.brokerEmail = '';
    state.oauthToken = '';
    state.oauthExpiresAt = 0;
    state.oauthState = 'expired';
    state.oauthTransport = 'broker';
    state.senderEmail = '';
    refreshBrokerUI();
    updateSenderStatusUI();
  }

  function callbackUrlHint() {
    const base = brokerBase() || window.location.origin;
    return `${base}/auth/google/callback`;
  }

  function describeBrokerAuthError(code) {
    const key = String(code || '').toLowerCase();
    const callback = callbackUrlHint();
    if (key === 'server_not_configured') {
      return {
        title: 'OAuth broker is not configured',
        message: 'The broker is deployed but missing settings. Open the broker CHECK button (or /api/health) to see which of GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET or the SESSIONS KV binding is missing, then redeploy.',
      };
    }
    if (key === 'access_denied') {
      return {
        title: 'Google sign-in was denied',
        message: 'The Google window was closed or access was refused. If the OAuth app is in Testing status only listed test users can sign in: publish it to In production and complete Google verification so every account can sign in without limits.',
      };
    }
    if (key === 'redirect_uri_mismatch') {
      return {
        title: 'Redirect URI mismatch',
        message: `Add this exact Authorized redirect URI to the Web application OAuth client in Google Cloud Console: ${callback}. Then try again.`,
      };
    }
    if (key === 'invalid_client') {
      return {
        title: 'Broker client credentials were rejected',
        message: 'Google did not accept GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET. Re-copy the Web application OAuth client values into the broker environment variables and redeploy.',
      };
    }
    if (key === 'invalid_grant') {
      return {
        title: 'Authorization code expired',
        message: 'The Google authorization code was already used or expired. Click Sign in with Google again.',
      };
    }
    if (key === 'missing_refresh_token') {
      return {
        title: 'Google did not return a long-lived session',
        message: 'The broker needs offline access to keep you signed in. Remove G-Mailman from myaccount.google.com/permissions, then sign in again and approve the consent screen.',
      };
    }
    if (key === 'missing_gmail_scope') {
      return {
        title: 'Gmail send permission was not granted',
        message: 'Google sign-in succeeded but the permission to send email was left unchecked. Sign in again and keep the Gmail send permission enabled.',
      };
    }
    if (key === 'missing_code') {
      return {
        title: 'Google returned without a code',
        message: 'The sign-in did not complete. Click Sign in with Google again.',
      };
    }
    if (key === 'state_expired' || key === 'state_mismatch') {
      return {
        title: 'Sign-in attempt expired',
        message: 'The sign-in started too long ago or in another browser tab. Click Sign in with Google again and finish within 10 minutes.',
      };
    }
    if (key === 'token_exchange_failed' || key === 'token_exchange_network' || key === 'invalid_request') {
      return {
        title: 'Could not finish Google sign-in',
        message: `The broker could not exchange the authorization code for tokens. Check the broker logs, GOOGLE_CLIENT_SECRET and that ${callback} matches the OAuth client exactly.`,
      };
    }
    if (key === 'org_internal') {
      return {
        title: 'This Google account is outside the organization',
        message: 'The OAuth app is configured with User type Internal, so only Workspace organization accounts can sign in. Switch User type to External if everyone should sign in.',
      };
    }
    if (key === 'admin_policy_enforced') {
      return {
        title: 'Google Workspace policy blocked sign-in',
        message: 'Your Workspace administrator restricted this app. Ask them to allow the G-Mailman OAuth client, or sign in with a personal Gmail account.',
      };
    }
    if (key === 'disallowed_useragent') {
      return {
        title: 'This browser cannot complete Google sign-in',
        message: 'Open the site in Chrome, Edge, Firefox or Safari instead of an in-app browser or embedded webview.',
      };
    }
    if (key === 'id_token_invalid' || key === 'email_missing') {
      return {
        title: 'Google profile could not be verified',
        message: 'The broker could not verify your email from Google\'s response. Make sure the OAuth client and broker credentials belong to the same Google Cloud project, then try again.',
      };
    }
    if (key === 'session_store_failed') {
      return {
        title: 'Session could not be saved',
        message: 'The broker could not write to its SESSIONS KV namespace. Check the KV binding and that your Cloudflare account still has KV capacity.',
      };
    }
    if (key === 'server_error' || key === 'oauth_error_server_error') {
      return {
        title: 'Google sign-in failed on the server',
        message: 'Google returned a server error or the broker hit an unexpected condition. Wait a minute and click Sign in with Google again.',
      };
    }
    return {
      title: `Google sign-in did not finish (${code || 'unknown'})`,
      message: 'Click Sign in with Google to try again. If it keeps failing, run CHECK BROKER and review the Cloudflare Pages function logs.',
    };
  }

  /* ============================================================
     STATUS UI (banner, topbar pill, modal status strip)
     ============================================================ */
  function oauthIsActive() {
    const signedIn = Boolean(state.brokerConnected) || Boolean(state.oauthToken);
    return signedIn && state.oauthState === 'connected';
  }

  function minutesLeft() {
    if (!state.oauthExpiresAt) return 0;
    return Math.max(0, Math.round((state.oauthExpiresAt - Date.now()) / 60000));
  }

  function updateSenderStatusUI() {
    const active = oauthIsActive();
    const hasScript = Boolean(state.autoSenderUrl);

    el.topbarSenderBtn.classList.remove('connected');
    el.senderBanner.classList.remove('connected', 'expired');

    if (active) {
      const label = state.senderEmail || 'Connected Gmail';
      const msLeft = Math.max(0, state.oauthExpiresAt - Date.now());
      const mins = Math.max(0, Math.round(msLeft / 60000));
      el.topbarSenderBtn.classList.add('connected');
      el.topbarSenderText.textContent = `Sender: ${label}`;
      el.senderBanner.classList.add('connected');
      el.senderBannerTitle.textContent = state.devMode
        ? `Sending as Current User: ${label}`
        : `Connected as ${label}`;
      if (state.brokerConnected) {
        el.senderBannerDesc.textContent = state.devMode
          ? `Signed in through this site's secure OAuth broker. Emails send from ${label}; the session renews server-side for up to 30 days and the browser never holds a Google token.`
          : `Emails send from ${label}. You stay signed in on this browser for up to 30 days.`;
      } else {
        el.senderBannerDesc.textContent = state.devMode
          ? (msLeft <= GM.OAUTH_REFRESH_WINDOW_MS
            ? `Google Sign-In is connected. The session expires in about ${Math.max(1, mins)} minute${mins === 1 ? '' : 's'} and refreshes automatically when needed.`
            : `Google Sign-In is connected. The session is valid for about ${mins} more minute${mins === 1 ? '' : 's'} and refreshes automatically when Google allows.`)
          : `Emails send from ${label}. Your session refreshes automatically when Google allows it.`;
      }
      el.bannerConnectBtn.textContent = 'SWITCH GMAIL ACCOUNT';
    } else if (hasScript) {
      const shared = state.autoSenderSource === 'deploy';
      const oauthExpired = state.oauthState === 'expired';
      el.topbarSenderBtn.classList.add('connected');
      el.topbarSenderText.textContent = shared ? 'Sender: Shared Gmail Script' : 'Sender: Standalone Script';
      el.senderBanner.classList.add('connected');
      el.senderBannerTitle.textContent = state.devMode
        ? (shared ? 'Connected: Shared Gmail Script (Works for Every Visitor)' : 'Connected: Standalone Gmail Script Auto-Sender')
        : (shared ? 'Ready to send through the shared Gmail sender' : 'Ready to send through your Gmail script');
      if (state.devMode) {
        el.senderBannerDesc.textContent = oauthExpired
          ? `Your Google Sign-In session expired. Emails now send through ${shared ? 'the shared' : 'your'} Gmail script until you reconnect Google Sign-In.`
          : shared
            ? 'Every visitor is connected through the shared script in js/deploy-config.js. Emails go out from the script owner\'s Gmail with no sign-in needed.'
            : 'Clicking Send dispatches personalized emails through your deployed Gmail Apps Script.';
      } else {
        el.senderBannerDesc.textContent = oauthExpired
          ? 'Your Google sign-in expired. Emails now use the connected Gmail script until you sign in again.'
          : shared
            ? 'No sign-in is needed on this device. Emails are sent through the Gmail account configured for this site.'
            : 'Emails are sent through your connected Gmail script.';
      }
      el.bannerConnectBtn.textContent = oauthExpired && (effectiveClientId() || brokerEnabled()) ? 'RECONNECT GMAIL' : 'CHANGE SENDER';
    } else if (state.oauthState === 'expired') {
      el.topbarSenderText.textContent = 'Sender: Session Expired';
      el.senderBanner.classList.add('expired');
      el.senderBannerTitle.textContent = 'Gmail Session Expired';
      el.senderBannerDesc.textContent = 'Reconnect your Gmail to keep sending. Successful recipients are already saved; reconnect, then use Retry Failed Only in Delivery Progress for the rest.';
      el.bannerConnectBtn.textContent = 'RECONNECT GMAIL';
    } else {
      el.topbarSenderText.textContent = 'Sender: Not Connected';
      el.senderBannerTitle.textContent = state.devMode ? 'Connect Your Gmail to Auto-Send' : 'Connect your Gmail to start sending';
      el.senderBannerDesc.textContent = state.devMode
        ? 'Use Google Sign-In for your own Gmail, or a shared Gmail Script URL that lets every visitor send with no Google Cloud setup. Open Setup Guide for the exact steps.'
        : 'Sign in with your Google account to send from your own Gmail. If this site already has a shared sender, you can start sending right away.';
      el.bannerConnectBtn.textContent = 'CONNECT MY GMAIL';
    }

    updateConnectStatusUI();
  }

  function updateConnectStatusUI() {
    if (!el.connectStatus) return;
    const active = oauthIsActive();
    const hasScript = Boolean(state.autoSenderUrl);
    const status = el.connectStatus;
    status.classList.remove('is-on', 'is-warn');

    const show = (reconnect, disconnect) => {
      el.connectReconnectBtn?.classList.toggle('hidden', !reconnect);
      el.disconnectSenderBtn?.classList.toggle('hidden', !disconnect);
    };

    if (state.oauthPending) {
      status.classList.add('is-warn');
      el.connectStatusTitle.textContent = 'Waiting for Google sign-in...';
      el.connectStatusDetail.textContent = 'Finish choosing your Google account in the popup. Keep it open until Google returns to this page.';
      show(false, false);
      return;
    }

    if (active) {
      const mins = minutesLeft();
      const viaBroker = Boolean(state.brokerConnected);
      status.classList.add('is-on');
      el.connectStatusTitle.textContent = state.devMode
        ? `Google Sign-In connected: ${state.senderEmail || 'Gmail'}`
        : `Signed in as ${state.senderEmail || 'your Gmail'}`;
      if (state.devMode) {
        el.connectStatusDetail.textContent = viaBroker
          ? 'Signed in through this site\'s secure OAuth broker. Google tokens stay on the server, sessions renew automatically and the browser only holds an HttpOnly cookie for up to 30 days.'
          : `Session valid for about ${mins} min. Sends use the Gmail API as this account. The token stays in memory only and is never saved to localStorage.`;
      } else {
        el.connectStatusDetail.textContent = viaBroker
          ? 'You are signed in. Emails send from this Gmail and the session renews automatically.'
          : `Session active for about ${mins} more minute${mins === 1 ? '' : 's'}. It refreshes automatically when needed.`;
      }
      show(false, true);
    } else if (hasScript) {
      const shared = state.autoSenderSource === 'deploy';
      const oauthExpired = state.oauthState === 'expired';
      status.classList.add('is-on');
      el.connectStatusTitle.textContent = state.devMode
        ? (shared ? 'Shared Gmail Script connected for every visitor' : 'Standalone Gmail Script connected')
        : (shared ? 'Shared Gmail sender connected' : 'Gmail script connected');
      if (state.devMode) {
        el.connectStatusDetail.textContent = oauthExpired
          ? 'Google Sign-In expired, so sends use the script sender. Reconnect Google Sign-In or keep using the script.'
          : `Script URL: ${state.autoSenderUrl.replace(/^https:\/\//, '').slice(0, 64)}${state.autoSenderUrl.length > 72 ? '...' : ''}. Emails go out from the script owner's Gmail.`;
      } else {
        el.connectStatusDetail.textContent = oauthExpired
          ? 'Your Google sign-in expired, so emails now use the connected Gmail script.'
          : (shared ? 'Ready to send. No Google sign-in is needed on this device.' : 'Ready to send through your connected Gmail script.');
      }
      show(oauthExpired && (Boolean(effectiveClientId()) || brokerEnabled()), true);
    } else if (state.oauthState === 'expired') {
      status.classList.add('is-warn');
      el.connectStatusTitle.textContent = 'Gmail session expired';
      el.connectStatusDetail.textContent = 'Sign in with Google again to resume sending. Recipients that already succeeded are never emailed again; use Retry Failed Only afterwards for the rest.';
      show(Boolean(effectiveClientId()) || brokerEnabled(), true);
    } else {
      el.connectStatusTitle.textContent = state.devMode ? 'No Gmail sender connected' : 'Connect your Gmail to send';
      el.connectStatusDetail.textContent = state.devMode
        ? 'Pick a tab below: Google Sign-In (your own Gmail) or Shared Gmail Script (works for every visitor with no Google Cloud setup).'
        : 'Click Sign in with Google to send from your own Gmail account.';
      show(false, false);
    }
  }

  /* ============================================================
     CONNECT DIALOG UI
     ============================================================ */
  function setTab(tab) {
    let key = tab === 'script' ? 'script' : 'oauth';
    if (key === 'script' && !state.devMode) key = 'oauth';
    state.connectTab = key;
    el.connectTabs.forEach((btn) => {
      const on = btn.dataset.connectTab === key;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
    el.connectPanelOauth?.classList.toggle('hidden', key !== 'oauth');
    el.connectPanelScript?.classList.toggle('hidden', key !== 'script');
  }

  function refreshOriginUI() {
    const info = originInfo();
    if (el.connectOriginValue) el.connectOriginValue.textContent = info.display || 'unknown';
    document.querySelectorAll('.connect-inline-origin').forEach((code) => {
      code.textContent = info.origin || 'your deployed origin';
    });
    if (el.connectOriginNote) {
      el.connectOriginNote.textContent = info.allowed
        ? 'Add this exact value under Authorized JavaScript origins: scheme, host and port only, no path and no trailing slash.'
        : info.note;
    }
    el.connectOrigin?.classList.toggle('is-bad', !info.allowed);
    return info;
  }

  function refreshDeployBox() {
    if (!el.deploySenderBox) return;
    const parts = [];
    if (DEPLOY.oauthClientId) {
      parts.push('Shared OAuth Client ID is configured: visitors can click Sign in with Google and send from their own Gmail.');
    }
    if (DEPLOY.appsScriptUrl) {
      parts.push('Shared Apps Script URL is configured: every visitor is connected automatically and sends through the script owner\'s Gmail with no sign-in.');
    }
    const visible = parts.length > 0;
    el.deploySenderBox.classList.toggle('hidden', !visible);
    if (!visible) return;
    if (el.deploySenderName) el.deploySenderName.textContent = DEPLOY.label;
    if (el.deploySenderDesc) {
      el.deploySenderDesc.textContent = parts.join(' ') + (DEPLOY.allowUserOverride ? '' : ' Visitor overrides are locked by the site owner.');
    }
  }

  function setHint(hintEl, message, tone) {
    if (!hintEl) return;
    hintEl.textContent = message;
    hintEl.classList.remove('is-ok', 'is-warn', 'is-err');
    if (tone) hintEl.classList.add(`is-${tone}`);
  }

  function refreshOAuthClientUI() {
    const saved = getUserClientId();
    const deployId = DEPLOY.oauthClientId;
    const effective = effectiveClientId();
    const locked = !DEPLOY.allowUserOverride && Boolean(deployId);

    if (el.oauthClientId) {
      if (document.activeElement !== el.oauthClientId) el.oauthClientId.value = effective;
      el.oauthClientId.readOnly = locked;
    }
    el.oauthSaveClientBtn?.classList.toggle('hidden', !DEPLOY.allowUserOverride);
    el.oauthClearClientBtn?.classList.toggle('hidden', !DEPLOY.allowUserOverride || !saved);
    if (el.oauthErrorConsoleLink) el.oauthErrorConsoleLink.href = (GM.GOOGLE_LINKS && GM.GOOGLE_LINKS.clients) || 'https://console.cloud.google.com/apis/credentials';

    if (locked) {
      setHint(el.oauthClientHint, `Locked to the shared Client ID from js/deploy-config.js (${DEPLOY.label}). Visitors cannot override it.`, 'ok');
    } else if (saved) {
      setHint(el.oauthClientHint, 'Saved in this browser and used for Google Sign-In on this origin. Click Clear Saved to remove it.', 'ok');
    } else if (deployId) {
      setHint(el.oauthClientHint, 'Using the shared Client ID from js/deploy-config.js. Paste a different ID and save to override it in this browser.', 'ok');
    } else {
      setHint(el.oauthClientHint, 'No Client ID yet. Follow the one-time setup below, then paste the Client ID here (format: 1234567890-xxxxxxxx.apps.googleusercontent.com).', saved ? 'ok' : '');
    }
    updateOAuthConnectAvailability();
  }

  function updateOAuthConnectAvailability() {
    const pending = Boolean(state.oauthPending);
    if (el.oauthConnectBtn) el.oauthConnectBtn.disabled = pending;
    if (el.connectReconnectBtn) el.connectReconnectBtn.disabled = pending;
    if (el.oauthErrorRetryBtn) el.oauthErrorRetryBtn.disabled = pending;
  }

  function refreshScriptUI() {
    const userSaved = getUserScriptUrl();
    const deployUrl = DEPLOY.appsScriptUrl;
    const sharedOff = isSharedScriptOff();
    const effective = effectiveScriptUrl();

    if (el.autoSenderUrl && document.activeElement !== el.autoSenderUrl) {
      el.autoSenderUrl.value = effective || (sharedOff && deployUrl ? deployUrl : '');
      el.autoSenderUrl.readOnly = !DEPLOY.allowUserOverride && Boolean(deployUrl);
    }
    const sharedActive = !userSaved && !sharedOff && Boolean(deployUrl);
    if (sharedActive) {
      setHint(el.autoSenderHint, 'Connected automatically through the shared URL in js/deploy-config.js. Every visitor can send without signing in.', 'ok');
    } else if (userSaved) {
      setHint(el.autoSenderHint, 'Saved in this browser and active as the script sender.', 'ok');
    } else if (deployUrl && sharedOff) {
      setHint(el.autoSenderHint, 'The shared script sender is disconnected for this browser. Click Save and use script sender to reconnect it for everyone.', 'warn');
    } else {
      setHint(el.autoSenderHint, 'No script sender yet. Deploy the Apps Script below, paste its /exec URL here and save.', '');
    }
  }

  /* ---------- Broker UI (recommended sign-in) ---------- */
  function setBrokerTestResult(kind, message) {
    if (!el.brokerTestResult) return;
    el.brokerTestResult.classList.remove('hidden', 'is-ok', 'is-err', 'is-wait');
    if (!message) {
      el.brokerTestResult.classList.add('hidden');
      el.brokerTestResult.textContent = '';
      return;
    }
    if (kind === 'ok') el.brokerTestResult.classList.add('is-ok');
    else if (kind === 'err') el.brokerTestResult.classList.add('is-err');
    else el.brokerTestResult.classList.add('is-wait');
    el.brokerTestResult.textContent = message;
  }

  function refreshBrokerUI() {
    if (!el.brokerBox) return;
    const enabled = brokerEnabled();
    el.brokerBox.classList.toggle('hidden', !enabled);
    el.brokerPromo?.classList.toggle('hidden', enabled);
    if (el.oauthManualFlow) {
      el.oauthManualFlow.classList.toggle('hidden', enabled);
      el.oauthManualFlow.classList.toggle('is-primary', !enabled);
      if (!el.oauthManualFlow.dataset.initialized) {
        el.oauthManualFlow.open = !enabled;
        el.oauthManualFlow.dataset.initialized = '1';
      }
      if (enabled) el.oauthManualFlow.open = false;
    }
    if (!enabled) return;

    const active = oauthIsActive() && state.brokerConnected;
    const email = state.brokerEmail || state.senderEmail || '';
    if (el.brokerStatus) {
      el.brokerStatus.classList.remove('is-ok', 'is-warn', 'is-err');
      if (active) {
        el.brokerStatus.textContent = `SIGNED IN AS ${email.toUpperCase()}`;
        el.brokerStatus.classList.add('is-ok');
      } else if (state.oauthState === 'expired' && !state.oauthToken) {
        el.brokerStatus.textContent = 'SESSION EXPIRED. SIGN IN AGAIN.';
        el.brokerStatus.classList.add('is-warn');
      } else if (state.brokerHealth === 'error') {
        el.brokerStatus.textContent = 'BROKER UNREACHABLE. CHECK DEPLOYMENT.';
        el.brokerStatus.classList.add('is-err');
      } else {
        el.brokerStatus.textContent = 'NOT CONNECTED';
      }
    }
    if (el.brokerEndpoint) el.brokerEndpoint.textContent = `BROKER: ${brokerEndpointLabel()}`;
    if (el.brokerTitle) {
      el.brokerTitle.textContent = active
        ? `Signed in as ${email || 'your Gmail'}`
        : (state.devMode ? 'Sign in once. Stay connected on this browser.' : 'Sign in with Google to send');
    }
    if (el.brokerDesc) {
      if (state.devMode) {
        el.brokerDesc.textContent = active
          ? 'Your browser holds only an HttpOnly session cookie. Google tokens stay on the broker and refresh there, so you stay signed in for up to 30 days.'
          : 'Google sign-in runs through this site\'s OAuth broker. Refresh tokens stay encrypted on the server, sessions renew automatically and the browser never receives a Google token.';
      } else {
        el.brokerDesc.textContent = active
          ? 'You stay signed in on this browser for up to 30 days. Sign out at any time to disconnect your Gmail.'
          : 'Use your own Gmail to send. Your login is handled securely and stays active for up to 30 days.';
      }
    }
    if (el.brokerSigninBtn) el.brokerSigninBtn.textContent = active ? 'SWITCH GOOGLE ACCOUNT' : 'SIGN IN WITH GOOGLE';
    el.brokerSignoutBtn?.classList.toggle('hidden', !active);
  }

  let brokerTestSeq = 0;
  async function testBrokerHealth() {
    if (!brokerEnabled() || !el.brokerCheckBtn) return;
    const seq = ++brokerTestSeq;
    GM.setButtonLoading(el.brokerCheckBtn, true, 'CHECKING...');
    setBrokerTestResult('wait', 'Contacting the OAuth broker health endpoint...');
    try {
      const res = await fetch(brokerPath('/api/health'), { method: 'GET', credentials: 'include', headers: { Accept: 'application/json' } });
      let data = null;
      try { data = await res.json(); } catch { /* non-JSON response */ }
      if (seq !== brokerTestSeq) return;
      if (!res.ok || !data || data.ok !== true) {
        state.brokerHealth = 'error';
        setBrokerTestResult('err', `The broker answered with HTTP ${res.status} instead of a health report. Make sure functions/ is deployed at ${brokerBase() || window.location.origin}.`);
        return;
      }
      state.brokerHealth = 'ok';
      state.brokerChecked = true;
      const cfg = data.config || {};
      if (data.ready) {
        setBrokerTestResult('ok', `Broker ready. KV ${cfg.kv ? 'yes' : 'no'}, Client ID ${cfg.googleClientId ? 'yes' : 'no'}, Client secret ${cfg.googleClientSecret ? 'yes' : 'no'}, Session secret ${cfg.sessionSecret ? 'yes' : 'no'}. Redirect URI to register: ${data.redirectUri || callbackUrlHint()}. Sessions last ${data.sessionTtlDays || 30} days.`);
      } else {
        const missing = [];
        if (!cfg.kv) missing.push('SESSIONS KV binding');
        if (!cfg.googleClientId) missing.push('GOOGLE_CLIENT_ID');
        if (!cfg.googleClientSecret) missing.push('GOOGLE_CLIENT_SECRET');
        if (!cfg.sessionSecret) missing.push('SESSION_SECRET (16+ characters)');
        setBrokerTestResult('err', `Broker is online but not configured. Missing: ${missing.join(', ')}. Add them in Cloudflare Pages > Settings > Variables and bindings, then redeploy.`);
      }
    } catch {
      if (seq !== brokerTestSeq) return;
      state.brokerHealth = 'error';
      setBrokerTestResult('err', `Could not reach ${brokerBase() || window.location.origin}/api/health. Deploy the functions/ folder with the site or fix oauthBrokerUrl in js/deploy-config.js.`);
    } finally {
      if (seq === brokerTestSeq) GM.setButtonLoading(el.brokerCheckBtn, false);
      refreshBrokerUI();
    }
  }

  /* Runs after a redirect back from /auth/google/callback: ?auth=connected or ?auth=error&auth_code=... */
  async function handleBrokerRedirectReturn() {
    let params;
    try { params = new URLSearchParams(window.location.search || ''); } catch { return false; }
    const auth = params.get('auth');
    if (!auth) return false;
    const code = params.get('auth_code') || '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('auth');
      url.searchParams.delete('auth_code');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch { /* ignore history errors */ }

    if (typeof GM.switchTab === 'function') GM.switchTab('compose');
    if (auth === 'connected') {
      const ok = await refreshBrokerSession({ notify: false });
      if (ok) {
        const email = state.brokerEmail || state.senderEmail || 'your Gmail';
        GM.showToast(`Signed in as ${email}. You stay connected on this browser for up to 30 days.`, 'success');
        const pending = state.lastRun;
        if (state.pendingRetryRestored && pending && pending.failed > 0) {
          GM.showToast(`${pending.failed} failed recipient${pending.failed === 1 ? '' : 's'} from your previous batch were restored. Open Delivery Progress and click Retry Failed Only.`, 'info');
        }
      } else {
        openSenderModal('oauth');
        showOAuthError('Sign-in finished but no session was found', 'Google returned successfully, but the broker did not set a readable session cookie. Allow cookies for this site, or use a same-origin deployment (Cloudflare Pages with functions/) so HttpOnly cookies work.');
      }
      return true;
    }
    const details = describeBrokerAuthError(code);
    const setupCodes = ['redirect_uri_mismatch', 'invalid_client', 'server_not_configured', 'token_exchange_failed', 'token_exchange_network', 'invalid_request', 'session_store_failed'];
    openSenderModal('oauth');
    showOAuthError(details.title, details.message, { console: setupCodes.includes(String(code || '').toLowerCase()), retryLabel: 'SIGN IN AGAIN' });
    GM.showToast(details.title, 'error');
    return true;
  }

  function refreshSenderModalUI() {
    refreshOriginUI();
    refreshDeployBox();
    refreshOAuthClientUI();
    refreshScriptUI();
    refreshBrokerUI();
    if (el.connectScriptCode && GM.APPS_SCRIPT_SNIPPET) el.connectScriptCode.textContent = GM.APPS_SCRIPT_SNIPPET;
    updateConnectStatusUI();
  }

  function openSenderModal(tab) {
    el.senderSetupModal.classList.remove('hidden');
    refreshSenderModalUI();
    const requested = tab || state.connectTab || 'oauth';
    setTab(state.devMode ? requested : 'oauth');
  }

  function closeSenderModal() {
    el.senderSetupModal.classList.add('hidden');
  }

  function showOAuthError(title, message, options = {}) {
    state.lastAuthError = { title, message, at: Date.now() };
    if (el.oauthErrorTitle) el.oauthErrorTitle.textContent = title;
    if (el.oauthErrorText) el.oauthErrorText.textContent = message;
    el.oauthErrorConsoleLink?.classList.toggle('hidden', options.console === false);
    if (el.oauthErrorRetryBtn) el.oauthErrorRetryBtn.textContent = options.retryLabel || 'RETRY SIGN-IN';
    el.oauthErrorBox?.classList.remove('hidden');
    setTab('oauth');
    try { el.oauthErrorBox?.scrollIntoView({ block: 'nearest' }); } catch { /* ignore */ }
  }

  function clearOAuthError() {
    state.lastAuthError = null;
    el.oauthErrorBox?.classList.add('hidden');
  }

  /* ============================================================
     GOOGLE SIGN-IN (OAuth token model via Google Identity Services)
     ============================================================ */
  function resetBusyUI() {
    GM.setButtonLoading(el.oauthConnectBtn, false);
    GM.setButtonLoading(el.bannerConnectBtn, false);
    GM.setButtonLoading(el.connectReconnectBtn, false);
    updateOAuthConnectAvailability();
  }

  function setBusyUI() {
    updateOAuthConnectAvailability();
    GM.setButtonLoading(el.oauthConnectBtn, true, 'WAITING FOR GOOGLE...');
    GM.setButtonLoading(el.bannerConnectBtn, true, 'WAITING FOR GOOGLE...');
    GM.setButtonLoading(el.connectReconnectBtn, true, 'WAITING...');
  }

  function describeOAuthFailure(code) {
    const origin = originInfo().origin || 'this origin';
    const client = maskClientId(effectiveClientId());
    const key = String(code || '').toLowerCase();
    if (key === 'access_denied') {
      return {
        title: 'Google sign-in was denied (access_denied)',
        message: `Google did not allow this account to authorize the app (${client}) for ${origin}. If the OAuth app is still in Testing status, only the test users you added can sign in: add this Gmail as a Test user, or publish the app to In production so any Google account can sign in. Canceled Google windows show this code too.`,
      };
    }
    if (key === 'popup_closed') {
      return {
        title: 'Google sign-in window was closed',
        message: 'The Google popup closed before sign-in finished. Click Sign in with Google again and keep the popup open until Google returns to this page.',
      };
    }
    if (key === 'popup_failed_to_open') {
      return {
        title: 'Google sign-in popup was blocked',
        message: `The browser blocked Google's sign-in window for ${origin}. Allow popups for this site from the address bar and click Retry sign-in. Strict privacy modes and popup blockers can also cause this.`,
      };
    }
    if (key === 'origin_mismatch') {
      return {
        title: 'Error 400: origin_mismatch',
        message: `This page's origin (${origin}) is not listed under Authorized JavaScript origins for ${client}. Copy the origin above, open Google Cloud Console > Credentials > your Web application OAuth client, add it exactly (no path, no trailing slash), wait a few minutes and retry.`,
      };
    }
    if (key === 'invalid_client' || key === 'deleted_client' || key === 'unauthorized_client') {
      return {
        title: 'Google did not accept this Client ID',
        message: `${client} was rejected (${key}). Check the Client ID belongs to a Web application OAuth client in your own Google Cloud project and the Gmail API is enabled there.`,
      };
    }
    if (key === 'immediate_failed' || key === 'interaction_required' || key === 'login_required' || key === 'consent_required' || key === 'account_select_required') {
      return {
        title: 'Google needs you to finish signing in',
        message: 'Google could not complete sign-in silently. Click Sign in with Google again and finish the account chooser and consent screen in the popup.',
      };
    }
    if (key === 'redirect_uri_mismatch') {
      return {
        title: 'OAuth client type mismatch',
        message: 'Google reported a redirect URI mismatch. Make sure the Client ID was created as a Web application OAuth client, not a Desktop or TV client.',
      };
    }
    if (key === 'gmail_api_disabled' || key === 'accessnotconfigured' || key === 'service_disabled') {
      return {
        title: 'Gmail API is not enabled',
        message: `The Google Cloud project for ${client} does not have the Gmail API enabled. Enable it at console.cloud.google.com > APIs > Gmail API and wait a few minutes before retrying.`,
      };
    }
    return {
      title: `Google sign-in failed${code ? ` (${code})` : ''}`,
      message: `Google did not return an access token for ${origin}. Check that the origin is listed on the Web application OAuth client, the Client ID is correct, and the OAuth app is published to In production. You can also switch to the Shared Gmail Script tab, which needs no Google Cloud setup.`,
    };
  }

  function handleOAuthFailure(code) {
    state.oauthPending = false;
    resetBusyUI();
    const details = describeOAuthFailure(code);
    openSenderModal('oauth');
    showOAuthError(details.title, details.message);
    updateConnectStatusUI();
    GM.showToast(details.title, 'error');
  }

  function cancelPendingSignIn(message) {
    if (!state.oauthPending) return false;
    state.oauthPending = false;
    resetBusyUI();
    updateConnectStatusUI();
    if (message) GM.showToast(message, 'info');
    return true;
  }

  async function completeOAuthSignIn(resp, clientId) {
    const lifetimeMs = Math.max(60, Number(resp.expires_in) || (GM.OAUTH_TOKEN_LIFETIME_MS / 1000)) * 1000;
    state.oauthPending = false;
    resetBusyUI();
    state.oauthToken = resp.access_token;
    state.oauthExpiresAt = Date.now() + lifetimeMs;
    state.oauthState = 'connected';
    state.oauthTransport = 'client';
    state.senderEmail = '';
    updateSenderStatusUI();

    let userInfo = null;
    const infoController = new AbortController();
    const infoTimer = setTimeout(() => infoController.abort(), 5000);
    try {
      const infoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${state.oauthToken}` },
        signal: infoController.signal,
      });
      if (infoRes.ok) {
        const info = await infoRes.json();
        if (info && info.email) userInfo = info.email;
      }
    } catch { /* email is optional */ }
    clearTimeout(infoTimer);
    state.senderEmail = userInfo || 'Connected Gmail';

    clearOAuthError();
    syncEffectiveSenderState();
    refreshSenderModalUI();
    updateSenderStatusUI();
    closeSenderModal();

    const minutes = minutesLeft();
    GM.showToast(`Connected as ${state.senderEmail}. Your session lasts about ${minutes} minute${minutes === 1 ? '' : 's'}.`, 'success');

    const run = state.lastRun;
    if (run && run.failed > 0 && !state.sending) {
      GM.showToast('Reconnect complete. Open Delivery Progress and use Retry Failed Only to resend the failed recipients.', 'info');
    }
    return true;
  }

  function connectGoogleOAuth() {
    /* Capture what the visitor typed before the modal refresh re-syncs the field */
    const typed = String(el.oauthClientId?.value || '').trim();
    openSenderModal('oauth');
    setTab('oauth');
    const info = originInfo();

    if (!info.allowed) {
      showOAuthError(
        info.reason === 'file' ? 'Google Sign-In cannot run from file://' : 'Google Sign-In requires https:// or localhost',
        info.note
      );
      GM.showToast('Google Sign-In needs https:// or http://localhost.', 'error');
      return;
    }

    const clientId = typed || effectiveClientId();
    const validation = validateClientId(clientId);
    if (!validation.ok) {
      if (typed && el.oauthClientId) el.oauthClientId.value = typed;
      showOAuthError('Add a Google OAuth Client ID first', validation.message);
      GM.showToast('Paste a Google OAuth Client ID first.', 'error');
      el.oauthClientId?.focus();
      return;
    }

    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      showOAuthError(
        'Google Sign-In library did not load',
        'The Google Identity Services script (accounts.google.com/gsi/client) is still loading or was blocked. Check your internet connection or content blocker, then click Retry sign-in. The Shared Gmail Script tab does not need this library.'
      );
      GM.showToast('Google Sign-In library is still loading or blocked.', 'error');
      return;
    }

    /* Remember valid IDs typed by the visitor (unless the deploy owns the Client ID) */
    if (DEPLOY.allowUserOverride) {
      if (clientId === DEPLOY.oauthClientId) localStorage.removeItem(K.OAUTH_CLIENT_ID);
      else if (clientId !== getUserClientId()) localStorage.setItem(K.OAUTH_CLIENT_ID, clientId);
      syncEffectiveSenderState();
      refreshOAuthClientUI();
    }

    clearOAuthError();
    state.oauthPending = true;
    pendingStartedAt = Date.now();
    setTab('oauth');
    setBusyUI();
    updateConnectStatusUI();

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: GM.OAUTH_SCOPE,
      callback: (resp) => {
        if (resp && resp.error) {
          handleOAuthFailure(resp.error);
          return;
        }
        if (!resp || !resp.access_token) {
          handleOAuthFailure('unknown');
          return;
        }
        state.oauthPending = false;
        resetBusyUI();
        completeOAuthSignIn(resp, clientId);
      },
      error_callback: (err) => {
        handleOAuthFailure((err && err.type) || 'unknown');
      },
    });

    try {
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      handleOAuthFailure('unknown');
    }
  }

  /* Silent token refresh (used before batches and once on a 401). Never throws. */
  function refreshOAuthToken() {
    if (state.oauthRefreshPromise) return state.oauthRefreshPromise;
    const clientId = effectiveClientId();
    if (!clientId || !window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      return Promise.resolve(false);
    }
    let refreshPromise;
    refreshPromise = new Promise((resolve) => {
      let settled = false;
      let timer = 0;
      const finish = (ok, resp) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (ok && resp && resp.access_token) {
          const lifetimeMs = Math.max(60, Number(resp.expires_in) || (GM.OAUTH_TOKEN_LIFETIME_MS / 1000)) * 1000;
          state.oauthToken = resp.access_token;
          state.oauthExpiresAt = Date.now() + lifetimeMs;
          state.oauthState = 'connected';
          state.oauthTransport = 'client';
          updateSenderStatusUI();
          resolve(true);
        } else {
          resolve(false);
        }
        /* Clear after the assignment below, even if Google's client settled synchronously */
        queueMicrotask(() => {
          if (state.oauthRefreshPromise === refreshPromise) state.oauthRefreshPromise = null;
        });
      };
      timer = setTimeout(() => finish(false), 7000);
      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: GM.OAUTH_SCOPE,
          callback: (resp) => finish(Boolean(resp && !resp.error && resp.access_token), resp),
          error_callback: () => finish(false),
        });
        /* prompt omitted: Google returns a fresh token without UI when consent already exists */
        client.requestAccessToken({ prompt: '' });
      } catch {
        finish(false);
      }
    });
    state.oauthRefreshPromise = refreshPromise;
    return refreshPromise;
  }

  function markOAuthExpired() {
    state.oauthToken = '';
    state.oauthExpiresAt = 0;
    state.oauthState = 'expired';
    state.oauthTransport = 'client';
    state.senderEmail = '';
    updateSenderStatusUI();
  }

  /* Surface an expired Google session with the reconnect dialog + explanation */
  function showOAuthSessionExpired() {
    state.oauthPending = false;
    state.brokerConnected = false;
    state.brokerEmail = '';
    state.oauthToken = '';
    state.oauthExpiresAt = 0;
    state.oauthState = 'expired';
    state.senderEmail = '';
    resetBusyUI();
    updateSenderStatusUI();
    openSenderModal('oauth');
    showOAuthError(
      'Gmail session expired',
      'Google access ended or was revoked. Sign in with Google again to continue sending. Recipients that already succeeded are never emailed again; after signing in, use Retry Failed Only in Delivery Progress for the rest.',
      { console: false, retryLabel: brokerEnabled() ? 'SIGN IN AGAIN' : 'RETRY SIGN-IN' }
    );
  }

  /* Called before a batch starts. Returns false when the OAuth session is unusable. */
  async function ensureFreshOAuthToken() {
    if (state.brokerConnected) return true; /* the broker refreshes tokens server-side */
    if (state.oauthState !== 'connected' || !state.oauthToken) return false;
    const now = Date.now();
    if (state.oauthExpiresAt <= now) {
      markOAuthExpired();
      return false;
    }
    if (state.oauthExpiresAt - now <= GM.OAUTH_REFRESH_WINDOW_MS) {
      const refreshed = await refreshOAuthToken();
      if (!refreshed && Date.now() >= state.oauthExpiresAt - 1000) {
        markOAuthExpired();
        return false;
      }
    }
    return true;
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

  /* Build the personalized MIME once for either transport (direct Gmail API or broker) */
  function outgoingMimeFor(person, payload, options = {}) {
    const toEmail = normalizeEmail(person.email);
    const ctx = GM.tokens.buildContext(person);
    const subject = GM.tokens.isSubjectTokensEnabled()
      ? GM.tokens.renderSubject(payload.subject, ctx)
      : payload.subject;
    const html = GM.getComposedHtml(person, payload.htmlTemplate, payload);
    const fromEmail = state.senderEmail && GM.isValidSyntax(state.senderEmail) ? state.senderEmail : undefined;
    const mime = buildMimeMessage({
      from: fromEmail,
      to: toEmail,
      cc: options.stripCcBcc ? undefined : (payload.cc || undefined),
      bcc: options.stripCcBcc ? undefined : (payload.bcc || undefined),
      subject,
      html,
      confidential: payload.confidential,
    });
    return { toEmail, raw: utf8ToBase64Url(mime) };
  }

  /* ---------- Server-side broker transport: Google tokens never reach the browser ---------- */
  async function sendOneViaBroker(person, payload, options = {}) {
    const { toEmail, raw } = outgoingMimeFor(person, payload, options);
    let res;
    try {
      res = await fetch(brokerPath('/api/send'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ raw, to: toEmail }),
      });
    } catch (err) {
      return { ok: false, detail: err.message || 'Network error', retryable: true };
    }
    let data = null;
    try { data = await res.json(); } catch { /* non-JSON response */ }
    const errCode = (data && data.error && data.error.code) || '';
    if (res.status === 401 && (errCode === 'reconnect_required' || errCode === 'not_authenticated')) {
      markBrokerExpired();
      return {
        ok: false,
        sessionExpired: true,
        retryable: false,
        status: 401,
        detail: (data && data.error && data.error.message) || 'Gmail session expired. Sign in with Google again.',
      };
    }
    if (!res.ok || !data || data.ok !== true) {
      const message = (data && data.error && data.error.message) || `The OAuth broker could not send this email (HTTP ${res.status}).`;
      const retryable = Boolean(data && data.error && data.error.retryable) || res.status === 429 || res.status >= 500;
      return { ok: false, detail: message, retryable, status: res.status };
    }
    return {
      ok: true,
      detail: `Sent from ${state.senderEmail || 'your Gmail'} through the secure broker${payload.cc && !options.stripCcBcc ? ' (Cc included)' : ''}`,
      id: String(data.id || ''),
      retryable: false,
    };
  }

  /* ---------- Gmail REST API: single recipient ---------- */
  async function sendOneViaOAuth(person, payload, options = {}) {
    if (state.brokerConnected) return sendOneViaBroker(person, payload, options);
    const { raw } = outgoingMimeFor(person, payload, options);

    const attemptSend = () => fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${state.oauthToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

    let res;
    try {
      res = await attemptSend();
    } catch (err) {
      return { ok: false, detail: err.message || 'Network error', retryable: true };
    }

    if (res.status === 401) {
      /* Access tokens last about an hour. Try one silent refresh, then resend once. */
      const refreshed = await refreshOAuthToken();
      if (refreshed) {
        try {
          res = await attemptSend();
        } catch (err) {
          return { ok: false, detail: err.message || 'Network error', retryable: true };
        }
      }
      if (res.status === 401) {
        markOAuthExpired();
        return {
          ok: false,
          sessionExpired: true,
          retryable: false,
          status: 401,
          detail: 'Gmail session expired. Reconnect your Gmail, then retry.',
        };
      }
    }

    let data = {};
    try { data = await res.json(); } catch { /* non-JSON error body */ }
    if (!res.ok) {
      const message = data.error?.message || `HTTP ${res.status}`;
      const reason = data.error?.errors?.[0]?.reason || data.error?.status || '';
      if (res.status === 403 && /accessNotConfigured|SERVICE_DISABLED/i.test(`${message} ${reason}`)) {
        return {
          ok: false,
          detail: 'Gmail API is not enabled for the Client ID\'s Google Cloud project. Enable Gmail API at console.cloud.google.com, wait a few minutes, then use Retry Failed Only.',
          retryable: false,
          status: 403,
        };
      }
      if (res.status === 403 && /insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(`${message} ${reason}`)) {
        return {
          ok: false,
          detail: 'This token lacks Gmail send permission. Disconnect, reconnect and approve the Gmail send permission.',
          retryable: false,
          status: 403,
        };
      }
      const retryable = res.status === 429
        || res.status >= 500
        || (res.status === 403 && /rateLimitExceeded|userRateLimitExceeded|backendError/i.test(reason));
      return { ok: false, detail: message, retryable, status: res.status };
    }

    return {
      ok: true,
      detail: `Sent from ${state.senderEmail || 'your Gmail'}${payload.cc && !options.stripCcBcc ? ' (Cc included)' : ''}`,
      id: data.id || '',
      retryable: false,
    };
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
      const error = new Error('The standalone script returned an unreadable response. Check that it is deployed with Who has access: Anyone.');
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

  /* ============================================================
     COPY HELPERS + SCRIPT CONNECTION TEST
     ============================================================ */
  async function copyText(text) {
    const value = String(text || '');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch { /* fall through to the legacy path */ }
    try {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', 'readonly');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  let scriptTestSeq = 0;
  function setScriptTestResult(kind, message) {
    if (!el.scriptTestResult) return;
    el.scriptTestResult.classList.remove('hidden', 'is-ok', 'is-err', 'is-wait');
    el.scriptTestResult.classList.add(kind === 'ok' ? 'is-ok' : kind === 'err' ? 'is-err' : 'is-wait');
    el.scriptTestResult.textContent = message;
  }

  async function testScriptConnection() {
    const validation = validateScriptUrl(el.autoSenderUrl?.value);
    if (!validation.ok) {
      setScriptTestResult('err', validation.message);
      return;
    }
    const seq = ++scriptTestSeq;
    GM.setButtonLoading(el.testAutoSenderBtn, true, 'TESTING...');
    setScriptTestResult('wait', 'Contacting the Apps Script Web App...');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(validation.value, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ping: true }),
        signal: controller.signal,
      });
      const text = await res.text();
      if (seq !== scriptTestSeq) return;
      let data = null;
      try { data = JSON.parse(text); } catch { /* HTML login page or error page */ }
      if (data && data.ok === true) {
        setScriptTestResult('ok', 'Script responded correctly. Click Save and use script sender to start sending.');
      } else if (data && data.ok === false) {
        setScriptTestResult('err', `The script responded with an error: ${data.error || 'unknown error'}. Re-copy Code.gs and redeploy.`);
      } else if (/accounts\.google\.com|sign in|signin/i.test(text.slice(0, 2000))) {
        setScriptTestResult('err', 'The deployment asked for a Google sign-in. Set Deploy > Web app > Who has access to "Anyone", deploy again and use the new /exec URL.');
      } else {
        setScriptTestResult('err', `Unexpected response (HTTP ${res.status}). Check the deployment URL ends in /exec and Who has access is Anyone.`);
      }
    } catch (err) {
      if (seq !== scriptTestSeq) return;
      setScriptTestResult('err', err && err.name === 'AbortError'
        ? 'The script took too long to respond (15 seconds). Check your connection and the deployment URL.'
        : `Could not reach the script: ${err.message || 'network error'}. Check the URL, the access setting and your internet connection.`);
    } finally {
      clearTimeout(timer);
      if (seq === scriptTestSeq) {
        GM.setButtonLoading(el.testAutoSenderBtn, false);
      }
    }
  }

  /* ============================================================
     EVENT WIRING
     ============================================================ */
  function handleBannerConnect() {
    if (state.oauthPending) {
      openSenderModal('oauth');
      return;
    }
    if (oauthIsActive()) {
      if (state.brokerConnected) {
        startBrokerSignIn();
        return;
      }
      openSenderModal('oauth');
      return;
    }
    if (state.oauthState === 'expired' && (brokerEnabled() || effectiveClientId())) {
      if (brokerEnabled()) startBrokerSignIn();
      else connectGoogleOAuth();
      return;
    }
    if (state.autoSenderUrl) {
      openSenderModal('script');
      return;
    }
    if (DEPLOY.appsScriptUrl) {
      openSenderModal('script');
      return;
    }
    if (brokerEnabled()) {
      startBrokerSignIn();
      return;
    }
    if (effectiveClientId()) {
      connectGoogleOAuth();
      return;
    }
    openSenderModal('oauth');
    setTimeout(() => el.oauthClientId?.focus(), 60);
  }

  function initSender() {
    /* Modal open/close (manual opens start with a clean error area; failure dialogs keep their message) */
    const openFromButton = (tab) => {
      if (!state.oauthPending) clearOAuthError();
      openSenderModal(tab);
    };
    el.topbarSenderBtn.addEventListener('click', () => openFromButton(state.oauthState === 'expired' ? 'oauth' : undefined));
    el.openSenderSetupBtn.addEventListener('click', () => openFromButton(state.oauthState === 'expired' ? 'oauth' : undefined));
    el.bannerGuideBtn?.addEventListener('click', () => {
      openFromButton('oauth');
      if (el.oauthWizard) el.oauthWizard.open = true;
    });
    el.bannerConnectBtn.addEventListener('click', handleBannerConnect);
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

    /* Tabs */
    el.connectTabs.forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.dataset.connectTab));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        /* The shared script tab is hidden in simple mode, so there is nothing to toggle to */
        if (!state.devMode) return;
        e.preventDefault();
        const next = btn.dataset.connectTab === 'oauth' ? 'script' : 'oauth';
        setTab(next);
        Array.from(el.connectTabs).find((b) => b.dataset.connectTab === next)?.focus();
      });
    });
    el.connectTabJumpBtns.forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.dataset.connectTabJump));
    });

    /* Option A: Google Sign-In (broker redirect first, then the browser Client ID fallback) */
    el.brokerSigninBtn?.addEventListener('click', () => { startBrokerSignIn(); });
    el.brokerCheckBtn?.addEventListener('click', () => { testBrokerHealth(); });
    el.brokerSignoutBtn?.addEventListener('click', async () => {
      if (state.sending) {
        GM.showToast('A send is in progress. Wait for it to finish before signing out.', 'info');
        return;
      }
      const ok = await brokerLogout();
      if (!ok) return;
      state.brokerConnected = false;
      state.brokerEmail = '';
      if (state.oauthState === 'connected' && !state.oauthToken) {
        state.oauthState = 'disconnected';
        state.oauthTransport = '';
        state.senderEmail = '';
      }
      clearOAuthError();
      setBrokerTestResult('', '');
      refreshSenderModalUI();
      updateSenderStatusUI();
      GM.showToast('Signed out of the Google broker session and revoked its access.', 'info');
    });

    el.oauthConnectBtn.addEventListener('click', connectGoogleOAuth);
    el.oauthErrorRetryBtn?.addEventListener('click', () => {
      if (brokerEnabled()) startBrokerSignIn();
      else connectGoogleOAuth();
    });
    el.connectReconnectBtn?.addEventListener('click', () => {
      if (brokerEnabled()) startBrokerSignIn();
      else if (effectiveClientId()) connectGoogleOAuth();
      else openSenderModal('oauth');
    });

    el.oauthClientId?.addEventListener('input', () => {
      const raw = el.oauthClientId.value.trim();
      if (!raw) { refreshOAuthClientUI(); return; }
      const v = validateClientId(raw);
      if (v.ok) setHint(el.oauthClientHint, 'Valid Client ID format. Click Sign in with Google to connect, or Save Client ID to keep it in this browser.', 'ok');
      else setHint(el.oauthClientHint, v.message, 'err');
    });

    el.oauthSaveClientBtn?.addEventListener('click', () => {
      if (!DEPLOY.allowUserOverride) {
        GM.showToast('The site owner locked the Client ID in js/deploy-config.js.', 'info');
        return;
      }
      const validation = validateClientId(el.oauthClientId?.value);
      if (!validation.ok) {
        setHint(el.oauthClientHint, validation.message, 'err');
        GM.showToast('Enter a valid Web application Client ID first.', 'error');
        el.oauthClientId?.focus();
        return;
      }
      if (validation.value === DEPLOY.oauthClientId) localStorage.removeItem(K.OAUTH_CLIENT_ID);
      else localStorage.setItem(K.OAUTH_CLIENT_ID, validation.value);
      syncEffectiveSenderState();
      refreshOAuthClientUI();
      GM.showToast('Client ID saved in this browser.', 'success');
    });

    el.oauthClearClientBtn?.addEventListener('click', () => {
      if (!DEPLOY.allowUserOverride) return;
      localStorage.removeItem(K.OAUTH_CLIENT_ID);
      syncEffectiveSenderState();
      if (el.oauthClientId) el.oauthClientId.value = effectiveClientId();
      refreshOAuthClientUI();
      GM.showToast(DEPLOY.oauthClientId ? 'Saved Client ID cleared. Using the shared Client ID again.' : 'Saved Client ID cleared.', 'info');
    });

    /* Option B: shared Gmail script */
    el.saveAutoSenderBtn.addEventListener('click', () => {
      const validation = validateScriptUrl(el.autoSenderUrl?.value);
      if (!validation.ok) {
        setHint(el.autoSenderHint, validation.message, 'err');
        GM.showToast(validation.message, 'error');
        el.autoSenderUrl?.focus();
        return;
      }
      if (DEPLOY.allowUserOverride) {
        if (validation.value === DEPLOY.appsScriptUrl) localStorage.removeItem(K.AUTO_SENDER_URL);
        else localStorage.setItem(K.AUTO_SENDER_URL, validation.value);
      }
      localStorage.removeItem(K.SHARED_SCRIPT_OFF);
      syncEffectiveSenderState();
      refreshSenderModalUI();
      refreshScriptUI();
      updateSenderStatusUI();
      closeSenderModal();
      GM.showToast(
        state.senderEmail && oauthIsActive()
          ? 'Script sender saved. It will be used after you disconnect Google Sign-In.'
          : 'Shared Gmail Script connected. Ready to auto-send.',
        'success'
      );
    });

    el.testAutoSenderBtn?.addEventListener('click', testScriptConnection);
    el.autoSenderUrl?.addEventListener('input', () => {
      setHint(el.autoSenderHint, 'Click Test Connection to check this URL before saving.', '');
      el.scriptTestResult?.classList.add('hidden');
    });

    el.copyScriptCodeBtn?.addEventListener('click', async () => {
      const ok = await copyText(GM.APPS_SCRIPT_SNIPPET || '');
      GM.showToast(ok ? 'Code.gs copied to the clipboard.' : 'Clipboard blocked. Select the code in the snippet below and copy it manually.', ok ? 'success' : 'info');
    });

    el.copyOriginBtn?.addEventListener('click', async () => {
      const info = originInfo();
      if (!info.allowed) {
        GM.showToast(info.note, 'error');
        return;
      }
      const ok = await copyText(info.origin);
      GM.showToast(ok ? `Origin copied: ${info.origin}` : `Copy failed. Select the origin shown above: ${info.origin}`, ok ? 'success' : 'info');
    });

    /* Disconnect everything for this browser */
    el.disconnectSenderBtn.addEventListener('click', async () => {
      if (state.sending) {
        GM.showToast('A send is in progress. Wait for it to finish before disconnecting.', 'info');
        return;
      }
      const brokerSessionLive = brokerEnabled() && (state.brokerConnected || (state.oauthState === 'expired' && state.oauthTransport === 'broker'));
      if (brokerSessionLive) {
        GM.setButtonLoading(el.disconnectSenderBtn, true, 'SIGNING OUT...');
        const ok = await brokerLogout();
        GM.setButtonLoading(el.disconnectSenderBtn, false);
        if (!ok) return;
      }
      state.oauthPending = false;
      state.brokerConnected = false;
      state.brokerEmail = '';
      state.oauthToken = '';
      state.oauthExpiresAt = 0;
      state.oauthState = 'disconnected';
      state.oauthTransport = '';
      state.senderEmail = '';
      if (DEPLOY.allowUserOverride) localStorage.removeItem(K.AUTO_SENDER_URL);
      if (DEPLOY.appsScriptUrl) localStorage.setItem(K.SHARED_SCRIPT_OFF, '1');
      resetBusyUI();
      clearOAuthError();
      setBrokerTestResult('', '');
      syncEffectiveSenderState();
      refreshSenderModalUI();
      updateSenderStatusUI();
      GM.showToast('Disconnected the Gmail sender for this browser.', 'info');
    });

    /* Watchdog: the popup can close without firing a callback (for example on Error 400: origin_mismatch) */
    window.addEventListener('focus', () => {
      if (!state.oauthPending) return;
      clearTimeout(pendingFocusTimer);
      pendingFocusTimer = setTimeout(() => {
        if (!state.oauthPending || Date.now() - pendingStartedAt < 1500) return;
        state.oauthPending = false;
        resetBusyUI();
        const info = originInfo();
        const details = {
          title: 'Google window closed without finishing',
          message: `If the Google window showed "Error 400: origin_mismatch", add ${info.origin || 'this origin'} under Authorized JavaScript origins for ${maskClientId(effectiveClientId())}, wait a few minutes and click Retry sign-in. If it showed "Access blocked", add this Gmail as a test user or publish the OAuth app to In production (or use the Shared Gmail Script tab, which needs no Google Cloud setup).`,
        };
        openSenderModal('oauth');
        showOAuthError(details.title, details.message);
        updateConnectStatusUI();
        GM.showToast('Google sign-in did not finish. See the checklist for the fix.', 'error');
      }, 1500);
    });

    /* Keep session countdowns and stale pending states fresh */
    setInterval(() => {
      if (oauthIsActive() && state.oauthExpiresAt && Date.now() >= state.oauthExpiresAt) {
        markOAuthExpired();
      }
      if (state.oauthPending && Date.now() - pendingStartedAt > 180000) {
        cancelPendingSignIn('Google sign-in timed out. Click Retry sign-in to try again.');
      }
      if (oauthIsActive() || !el.senderSetupModal.classList.contains('hidden')) updateSenderStatusUI();
    }, 30000);

    refreshSenderModalUI();

    /* Recommended sign-in: restore an existing broker session (cookie) from a previous visit */
    if (brokerEnabled()) refreshBrokerSession({ notify: false });

    /* After a broker reconnect reload, put the failed batch back so Retry Failed Only still works */
    try {
      const saved = GM.readPendingRetry && GM.readPendingRetry();
      if (saved && saved.run && !state.lastRun && GM.restoreLastRun && GM.restoreLastRun(saved.run)) {
        state.pendingRetryRestored = true;
      }
    } catch { /* ignore restore errors */ }
  }

  Object.assign(GM, {
    initSender,
    updateSenderStatusUI,
    updateConnectStatusUI,
    openSenderModal,
    closeSenderModal,
    connectGoogleOAuth,
    refreshOAuthToken,
    ensureFreshOAuthToken,
    markOAuthExpired,
    showOAuthSessionExpired,
    handleOAuthFailure,
    completeOAuthSignIn,
    validateClientId,
    validateScriptUrl,
    originInfo,
    effectiveClientId,
    effectiveScriptUrl,
    syncEffectiveSenderState,
    buildMimeMessage,
    newBatchId,
    sendOneViaOAuth,
    sendBatchViaScript,
    /* Server-side OAuth broker */
    brokerBase,
    brokerEnabled,
    hasGoogleTransport,
    startBrokerSignIn,
    refreshBrokerSession,
    brokerLogout,
    markBrokerExpired,
    sendOneViaBroker,
    describeBrokerAuthError,
    testBrokerHealth,
    handleBrokerRedirectReturn,
  });
})();
