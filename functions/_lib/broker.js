/* ============================================================
   G-MAILMAN - OAUTH BROKER (Cloudflare Pages Functions library)
   ------------------------------------------------------------
   Server-side Google OAuth 2.0 Authorization Code flow with PKCE,
   encrypted refresh tokens in Workers KV and HttpOnly session
   cookies. The browser never receives or stores Google tokens.

   Required environment (Pages project settings):
     SESSIONS              KV namespace binding
     GOOGLE_CLIENT_ID      Web application OAuth client ID
     GOOGLE_CLIENT_SECRET  Web application OAuth client secret (secret)
     SESSION_SECRET        32+ random characters (secret)
   Optional:
     APP_ORIGIN            Public site origin, e.g. https://site.pages.dev
     SESSION_TTL_DAYS      Session length in days (default 30, max 90)

   The GOOGLE_OAUTH_* / GMAIL_SEND_URL variables exist only so local
   test harnesses can point at mock Google endpoints.
   ============================================================ */

const SCOPES = 'openid email https://www.googleapis.com/auth/gmail.send';
const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
const COOKIE_NAME = 'gm_broker_session';
const STATE_COOKIE_NAME = 'gm_oauth_state';
const STATE_PREFIX = 'oauthstate:';
const SESSION_PREFIX = 'session:';
const STATE_TTL_SECONDS = 600;
const DEFAULT_SESSION_TTL_DAYS = 30;
const MAX_SESSION_TTL_DAYS = 90;
const DEFAULT_APP_RETURN = '/';
const MAX_RAW_LENGTH = 36 * 1024 * 1024; /* 25 MB MIME plus base64url overhead and headers */

/* ============================================================
   SMALL HELPERS
   ============================================================ */
function trimSlash(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

function bytesToBase64Url(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value) {
  const base64 = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function base64UrlToText(value) {
  return new TextDecoder().decode(base64UrlToBytes(value));
}

function randomToken(byteLength) {
  const bytes = new Uint8Array(byteLength || 32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

async function sha256Base64Url(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return bytesToBase64Url(new Uint8Array(digest));
}

async function deriveAesKey(secret) {
  const material = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`gmailman-broker:${secret}`));
  return crypto.subtle.importKey('raw', material, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function encryptToken(text, secret) {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const key = await deriveAesKey(secret);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(String(text)));
  return `${bytesToBase64Url(iv)}.${bytesToBase64Url(new Uint8Array(cipher))}`;
}

async function decryptToken(payload, secret) {
  const [ivPart, dataPart] = String(payload || '').split('.');
  if (!ivPart || !dataPart) throw new Error('Malformed encrypted token');
  const key = await deriveAesKey(secret);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64UrlToBytes(ivPart) },
    key,
    base64UrlToBytes(dataPart)
  );
  return new TextDecoder().decode(plain);
}

function endpoints(env) {
  const e = env || {};
  return {
    authorize: e.GOOGLE_OAUTH_AUTHORIZE_URL || 'https://accounts.google.com/o/oauth2/v2/auth',
    token: e.GOOGLE_OAUTH_TOKEN_URL || 'https://oauth2.googleapis.com/token',
    revoke: e.GOOGLE_OAUTH_REVOKE_URL || 'https://oauth2.googleapis.com/revoke',
    gmailSend: e.GMAIL_SEND_URL || 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
  };
}

/* ============================================================
   CONFIGURATION / ORIGIN / COOKIES / CORS
   ============================================================ */
function configStatus(env) {
  const e = env || {};
  return {
    kv: Boolean(e.SESSIONS && typeof e.SESSIONS.get === 'function' && typeof e.SESSIONS.put === 'function' && typeof e.SESSIONS.delete === 'function'),
    googleClientId: Boolean(trimSlash(e.GOOGLE_CLIENT_ID)),
    googleClientSecret: Boolean(String(e.GOOGLE_CLIENT_SECRET || '').trim()),
    sessionSecret: String(e.SESSION_SECRET || '').trim().length >= 16,
  };
}

function missingConfig(env) {
  const status = configStatus(env);
  return Object.keys(status).filter((key) => !status[key]);
}

function requestOrigin(request) {
  return new URL(request.url).origin;
}

function appOrigin(request, env) {
  const configured = trimSlash(env && env.APP_ORIGIN);
  if (configured) {
    try { return new URL(configured).origin; } catch { /* fall back to request origin */ }
  }
  return requestOrigin(request);
}

function sessionTtlSeconds(env) {
  const days = Number(env && env.SESSION_TTL_DAYS) || DEFAULT_SESSION_TTL_DAYS;
  return Math.round(Math.min(MAX_SESSION_TTL_DAYS, Math.max(1, days)) * 86400);
}

function sanitizeReturnTo(value) {
  const raw = String(value || '').trim();
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return DEFAULT_APP_RETURN;
  if (/[\r\n]/.test(raw)) return DEFAULT_APP_RETURN;
  return raw.slice(0, 600);
}

function withQuery(baseUrl, params) {
  const url = new URL(baseUrl);
  const search = new URLSearchParams(url.search);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  url.search = search.toString();
  return url.toString();
}

function appReturnUrl(request, env, returnTo, params) {
  const relative = sanitizeReturnTo(returnTo);
  return withQuery(`${appOrigin(request, env)}${relative}`, params);
}

/* Same-site ignores ports so localhost dev on two ports keeps Lax cookies. */
function isCrossSite(request, env) {
  try {
    const app = new URL(appOrigin(request, env));
    const here = new URL(request.url);
    return app.protocol !== here.protocol || app.hostname !== here.hostname;
  } catch {
    return false;
  }
}

function isHttps(request, env) {
  try {
    if (new URL(request.url).protocol === 'https:') return true;
  } catch { /* ignore */ }
  return appOrigin(request, env).startsWith('https://');
}

function cookieHeader(request, env, value, maxAgeSeconds) {
  const crossSite = isCrossSite(request, env);
  const parts = [
    `${COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    `SameSite=${crossSite ? 'None' : 'Lax'}`,
    `Max-Age=${Math.max(0, Math.round(maxAgeSeconds))}`,
  ];
  if (isHttps(request, env) || crossSite) parts.push('Secure');
  return parts.join('; ');
}

function clearCookieHeader(request, env) {
  return cookieHeader(request, env, '', 0);
}

/* Short-lived cookie that binds the OAuth state to this browser (blocks login CSRF) */
function stateCookieHeader(request, env, value, maxAgeSeconds) {
  const parts = [
    `${STATE_COOKIE_NAME}=${value}`,
    'Path=/auth/google',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.round(maxAgeSeconds))}`,
  ];
  if (isHttps(request, env)) parts.push('Secure');
  return parts.join('; ');
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return '';
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return {};
  if (origin !== appOrigin(request, env)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    Vary: 'Origin',
  };
}

function preflight(request, env) {
  if (request.method !== 'OPTIONS') return null;
  const origin = request.headers.get('Origin');
  if (origin && origin !== appOrigin(request, env)) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(request, env),
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Access-Control-Max-Age': '86400',
    },
  });
}

function jsonResponse(data, status, request, env, extraHeaders) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(extraHeaders || {}),
  };
  if (request && env) Object.assign(headers, corsHeaders(request, env));
  return new Response(JSON.stringify(data), { status: status || 200, headers });
}

function errorResponse(code, message, status, request, env, extraHeaders, retryable) {
  return jsonResponse(
    { ok: false, error: { code, message, retryable: Boolean(retryable) } },
    status || 400,
    request,
    env,
    extraHeaders
  );
}

function methodNotAllowed(allow, request, env) {
  return errorResponse('method_not_allowed', `Use ${allow} for this endpoint.`, 405, request, env, { Allow: allow });
}

function redirect(location, extraHeaders) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  Object.entries(extraHeaders || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
    else headers.set(key, value);
  });
  return new Response(null, { status: 302, headers });
}

function redirectError(request, env, returnTo, code, extraHeaders) {
  const safeCode = String(code || 'sign_in_failed').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 60) || 'sign_in_failed';
  return redirect(appReturnUrl(request, env, returnTo, { auth: 'error', auth_code: safeCode }), extraHeaders);
}

function mapGoogleOAuthError(code) {
  const key = String(code || '').toLowerCase();
  if (key === 'access_denied') return 'access_denied';
  if (key === 'redirect_uri_mismatch') return 'redirect_uri_mismatch';
  if (key === 'invalid_client' || key === 'unauthorized_client' || key === 'deleted_client') return 'invalid_client';
  if (key === 'org_internal') return 'org_internal';
  if (key === 'admin_policy_enforced') return 'admin_policy_enforced';
  if (key === 'disallowed_useragent') return 'disallowed_useragent';
  return `oauth_error_${key.replace(/[^a-z0-9_]/g, '_').slice(0, 40) || 'unknown'}`;
}

function mapTokenError(code) {
  const key = String(code || '').toLowerCase();
  if (key === 'invalid_grant') return 'invalid_grant';
  if (key === 'redirect_uri_mismatch') return 'redirect_uri_mismatch';
  if (key === 'invalid_client' || key === 'unauthorized_client') return 'invalid_client';
  if (key === 'invalid_request') return 'invalid_request';
  return 'token_exchange_failed';
}

/* ============================================================
   SESSION STORE (KV) + GOOGLE TOKEN HANDLING
   ============================================================ */
function sessionKey(sessionId) {
  return `${SESSION_PREFIX}${sessionId}`;
}

function validSessionId(value) {
  return /^[A-Za-z0-9_-]{24,120}$/.test(String(value || ''));
}

async function readSession(request, env) {
  const sid = readCookie(request, COOKIE_NAME);
  if (!validSessionId(sid) || !configStatus(env).kv) return { sid: '', session: null };
  try {
    const raw = await env.SESSIONS.get(sessionKey(sid));
    if (!raw) return { sid, session: null };
    const session = JSON.parse(raw);
    if (!session || typeof session !== 'object' || !session.email || !session.encRefreshToken) return { sid, session: null };
    return { sid, session };
  } catch {
    return { sid, session: null };
  }
}

async function saveSession(env, sid, session) {
  if (!configStatus(env).kv) return false;
  const fallbackTtl = sessionTtlSeconds(env);
  const ttl = Math.max(60, Math.min(MAX_SESSION_TTL_DAYS * 86400, Number(session.ttlSeconds) || fallbackTtl));
  try {
    await env.SESSIONS.put(sessionKey(sid), JSON.stringify(session), { expirationTtl: ttl });
    return true;
  } catch {
    return false;
  }
}

async function deleteSession(env, sid) {
  if (!sid || !configStatus(env).kv) return;
  try { await env.SESSIONS.delete(sessionKey(sid)); } catch { /* ignore */ }
}

async function refreshAccessToken(env, session) {
  let refreshToken;
  try {
    refreshToken = await decryptToken(session.encRefreshToken, String(env.SESSION_SECRET).trim());
  } catch {
    return { ok: false, code: 'session_corrupt' };
  }
  const params = new URLSearchParams({
    client_id: trimSlash(env.GOOGLE_CLIENT_ID),
    client_secret: String(env.GOOGLE_CLIENT_SECRET || '').trim(),
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });
  let res;
  let data = {};
  try {
    res = await fetch(endpoints(env).token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: params.toString(),
    });
    try { data = await res.json(); } catch { /* non-JSON error body */ }
  } catch {
    return { ok: false, code: 'token_refresh_failed', retryable: true };
  }
  if (!res.ok || !data.access_token) {
    const googleError = String(data.error || '').toLowerCase();
    if (googleError === 'invalid_grant' || googleError === 'unauthorized_client') return { ok: false, code: 'invalid_grant' };
    if (googleError === 'invalid_client') return { ok: false, code: 'server_misconfigured' };
    return { ok: false, code: 'token_refresh_failed', retryable: res.status === 429 || res.status >= 500 };
  }
  const expiresIn = Math.max(60, Number(data.expires_in) || 3600);
  session.accessToken = String(data.access_token);
  session.accessExpiresAt = Date.now() + expiresIn * 1000;
  if (data.scope) session.scope = String(data.scope);
  if (data.refresh_token) {
    try {
      session.encRefreshToken = await encryptToken(String(data.refresh_token), String(env.SESSION_SECRET).trim());
    } catch { /* keep the previous encrypted refresh token */ }
  }
  return { ok: true };
}

async function ensureAccessToken(env, session) {
  if (session.accessToken && Number(session.accessExpiresAt) - Date.now() > 60 * 1000) {
    return { ok: true, token: session.accessToken, refreshed: false };
  }
  const result = await refreshAccessToken(env, session);
  if (!result.ok) return result;
  return { ok: true, token: session.accessToken, refreshed: true };
}

async function callGmailSend(env, accessToken, raw) {
  let res;
  let data = {};
  try {
    res = await fetch(endpoints(env).gmailSend, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ raw }),
    });
    try { data = await res.json(); } catch { /* non-JSON error body */ }
  } catch {
    return { ok: false, code: 'gmail_network', message: 'Could not reach Gmail from the broker. Try again in a moment.', retryable: true };
  }
  if (res.ok) {
    return { ok: true, id: String((data && data.id) || ''), threadId: String((data && data.threadId) || '') };
  }
  if (res.status === 401) return { reauth: true };
  const apiError = (data && data.error) || {};
  const message = apiError.message || `Gmail API error (HTTP ${res.status})`;
  const reason = String((apiError.errors && apiError.errors[0] && apiError.errors[0].reason) || apiError.status || '');
  if (res.status === 403 && /accessNotConfigured|SERVICE_DISABLED/i.test(`${message} ${reason}`)) {
    return {
      ok: false,
      code: 'gmail_api_disabled',
      message: 'The Gmail API is not enabled for the broker\'s Google Cloud project. Enable Gmail API, wait a few minutes and use Retry Failed Only.',
      retryable: false,
    };
  }
  if (res.status === 403 && /insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(`${message} ${reason}`)) {
    return {
      ok: false,
      code: 'gmail_scope_missing',
      message: 'The Google grant does not include permission to send Gmail. Sign out, sign in again and keep the send-email permission enabled.',
      retryable: false,
    };
  }
  if (res.status === 429 || (res.status === 403 && /rateLimitExceeded|userRateLimitExceeded|backendError|dailyLimitExceeded|cannotSendEmail/i.test(`${reason} ${message}`))) {
    const daily = /dailyLimitExceeded/i.test(`${reason} ${message}`);
    return {
      ok: false,
      code: 'gmail_rate_limited',
      message: daily ? 'The daily Gmail sending limit for this account was reached.' : message,
      retryable: !daily,
    };
  }
  if (res.status >= 500) {
    return { ok: false, code: 'gmail_unavailable', message, retryable: true };
  }
  return { ok: false, code: 'gmail_rejected', message, retryable: false };
}

function sendResultToResponse(result, request, env) {
  if (result.ok) {
    return jsonResponse({ ok: true, id: result.id || '', threadId: result.threadId || '' }, 200, request, env);
  }
  const status = result.code === 'gmail_api_disabled' || result.code === 'gmail_scope_missing'
    ? 403
    : result.code === 'gmail_rate_limited'
      ? 429
      : result.code === 'gmail_unavailable' || result.code === 'gmail_network'
        ? 502
        : 422;
  return errorResponse(result.code || 'gmail_failed', result.message || 'Gmail did not send the message.', status, request, env, {}, Boolean(result.retryable));
}

function decodeIdToken(idToken) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) return { ok: false };
  try {
    return { ok: true, payload: JSON.parse(base64UrlToText(parts[1])) };
  } catch {
    return { ok: false };
  }
}

/* ============================================================
   HANDLERS (wired by the small files in functions/auth and functions/api)
   ============================================================ */

/* GET /auth/google/start */
export async function handleStart(request, env) {
  if (request.method !== 'GET') return methodNotAllowed('GET', request, env);
  const url = new URL(request.url);
  const returnTo = sanitizeReturnTo(url.searchParams.get('return'));
  if (missingConfig(env).length > 0) {
    return redirectError(request, env, returnTo, 'server_not_configured');
  }
  try {
    const state = randomToken(32);
    const verifier = randomToken(64);
    const challenge = await sha256Base64Url(verifier);
    const redirectUri = `${requestOrigin(request)}/auth/google/callback`;
    const record = { v: 1, verifier, returnTo, redirectUri, createdAt: Date.now() };
    await env.SESSIONS.put(`${STATE_PREFIX}${state}`, JSON.stringify(record), { expirationTtl: STATE_TTL_SECONDS });

    const authorize = new URL(endpoints(env).authorize);
    authorize.searchParams.set('client_id', trimSlash(env.GOOGLE_CLIENT_ID));
    authorize.searchParams.set('redirect_uri', redirectUri);
    authorize.searchParams.set('response_type', 'code');
    authorize.searchParams.set('scope', SCOPES);
    authorize.searchParams.set('access_type', 'offline');
    authorize.searchParams.set('include_granted_scopes', 'true');
    authorize.searchParams.set('prompt', 'consent');
    authorize.searchParams.set('state', state);
    authorize.searchParams.set('code_challenge', challenge);
    authorize.searchParams.set('code_challenge_method', 'S256');
    const loginHint = String(url.searchParams.get('login_hint') || '').trim().toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(loginHint)) authorize.searchParams.set('login_hint', loginHint);
    return redirect(authorize.toString(), {
      'Set-Cookie': stateCookieHeader(request, env, state, STATE_TTL_SECONDS),
    });
  } catch {
    return redirectError(request, env, returnTo, 'session_store_failed');
  }
}

/* GET /auth/google/callback */
export async function handleCallback(request, env) {
  if (request.method !== 'GET') return methodNotAllowed('GET', request, env);
  if (missingConfig(env).length > 0) {
    return redirectError(request, env, DEFAULT_APP_RETURN, 'server_not_configured');
  }
  const url = new URL(request.url);
  const clearStateCookie = stateCookieHeader(request, env, '', 0);
  const state = url.searchParams.get('state') || '';
  const cookieState = readCookie(request, STATE_COOKIE_NAME);
  const fail = (code, returnPath) => redirectError(request, env, returnPath === undefined ? DEFAULT_APP_RETURN : returnPath, code, { 'Set-Cookie': clearStateCookie });
  let record = null;
  if (state) {
    try {
      const raw = await env.SESSIONS.get(`${STATE_PREFIX}${state}`);
      if (raw) record = JSON.parse(raw);
      await env.SESSIONS.delete(`${STATE_PREFIX}${state}`);
    } catch { /* ignore store errors here; handled below */ }
  }
  const googleError = url.searchParams.get('error');
  if (googleError) {
    return fail(mapGoogleOAuthError(googleError), record && cookieState === state ? record.returnTo : DEFAULT_APP_RETURN);
  }
  if (!state || !record) return fail('state_expired');
  /* The state must also match the HttpOnly cookie set by /auth/google/start in this browser */
  if (!cookieState || cookieState !== state) return fail('state_mismatch');
  const returnTo = record.returnTo;
  const code = url.searchParams.get('code') || '';
  if (!code) return fail('missing_code', returnTo);

  const redirectUri = record.redirectUri || `${requestOrigin(request)}/auth/google/callback`;
  const form = new URLSearchParams({
    code,
    client_id: trimSlash(env.GOOGLE_CLIENT_ID),
    client_secret: String(env.GOOGLE_CLIENT_SECRET || '').trim(),
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
    code_verifier: record.verifier || '',
  });

  let tokenRes;
  let tokenData = {};
  try {
    tokenRes = await fetch(endpoints(env).token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: form.toString(),
    });
    try { tokenData = await tokenRes.json(); } catch { /* non-JSON error body */ }
  } catch {
    return fail('token_exchange_network', returnTo);
  }
  if (!tokenRes.ok || !tokenData.access_token) {
    return fail(mapTokenError(tokenData.error), returnTo);
  }

  const idInfo = decodeIdToken(tokenData.id_token);
  if (!idInfo.ok) return fail('id_token_invalid', returnTo);
  const expectedClient = trimSlash(env.GOOGLE_CLIENT_ID);
  const audience = idInfo.payload.aud;
  const audienceOk = Array.isArray(audience) ? audience.includes(expectedClient) : audience === expectedClient;
  const issuerOk = ['accounts.google.com', 'https://accounts.google.com'].includes(String(idInfo.payload.iss || ''));
  const notExpired = !idInfo.payload.exp || idInfo.payload.exp * 1000 > Date.now();
  if (!audienceOk || !issuerOk || !notExpired) return fail('id_token_invalid', returnTo);

  const email = String(idInfo.payload.email || '').trim().toLowerCase();
  if (!email) return fail('email_missing', returnTo);

  const grantedScopes = String(tokenData.scope || '').split(/\s+/).filter(Boolean);
  if (grantedScopes.length > 0 && !grantedScopes.includes(GMAIL_SEND_SCOPE)) {
    return fail('missing_gmail_scope', returnTo);
  }

  const refreshToken = String(tokenData.refresh_token || '');
  if (!refreshToken) return fail('missing_refresh_token', returnTo);

  let encryptedRefresh;
  try {
    encryptedRefresh = await encryptToken(refreshToken, String(env.SESSION_SECRET).trim());
  } catch {
    return fail('session_store_failed', returnTo);
  }

  const sid = randomToken(32);
  const ttlSeconds = sessionTtlSeconds(env);
  const expiresIn = Math.max(60, Number(tokenData.expires_in) || 3600);
  const session = {
    v: 1,
    email,
    encRefreshToken: encryptedRefresh,
    accessToken: String(tokenData.access_token),
    accessExpiresAt: Date.now() + expiresIn * 1000,
    scope: String(tokenData.scope || SCOPES),
    createdAt: Date.now(),
    ttlSeconds,
  };
  if (!(await saveSession(env, sid, session))) {
    return fail('session_store_failed', returnTo);
  }
  return redirect(appReturnUrl(request, env, returnTo, { auth: 'connected' }), {
    'Set-Cookie': [clearStateCookie, cookieHeader(request, env, sid, ttlSeconds)],
  });
}

/* GET /api/me */
export async function handleMe(request, env) {
  const pre = preflight(request, env);
  if (pre) return pre;
  if (request.method !== 'GET') return methodNotAllowed('GET', request, env);
  if (!configStatus(env).kv) {
    return errorResponse('server_not_configured', 'The broker is missing its SESSIONS KV binding.', 503, request, env);
  }
  try {
    const { sid, session } = await readSession(request, env);
    if (!session) {
      const headers = sid ? { 'Set-Cookie': clearCookieHeader(request, env) } : {};
      return jsonResponse({ ok: true, connected: false }, 200, request, env, headers);
    }
    return jsonResponse({
      ok: true,
      connected: true,
      email: session.email,
      sessionTtlDays: Math.round((Number(session.ttlSeconds) || sessionTtlSeconds(env)) / 86400),
    }, 200, request, env);
  } catch {
    return errorResponse('session_store_error', 'The broker could not read its session store.', 500, request, env);
  }
}

/* POST /api/send */
export async function handleSend(request, env) {
  const pre = preflight(request, env);
  if (pre) return pre;
  if (request.method !== 'POST') return methodNotAllowed('POST', request, env);
  const status = configStatus(env);
  if (!status.kv || !status.googleClientId || !status.googleClientSecret || !status.sessionSecret) {
    return errorResponse('server_not_configured', 'The broker is not fully configured. Run the health check to see which settings are missing.', 503, request, env);
  }
  const origin = request.headers.get('Origin');
  if (origin && origin !== appOrigin(request, env)) {
    return errorResponse('bad_origin', 'This request did not come from the site that owns this broker.', 403, request, env);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse('invalid_request', 'Send a JSON body with a base64url MIME "raw" field.', 400, request, env);
  }
  const raw = body && typeof body.raw === 'string' ? body.raw.trim() : '';
  if (!raw || raw.length < 24 || raw.length > MAX_RAW_LENGTH || !/^[A-Za-z0-9_-]+$/.test(raw)) {
    return errorResponse('invalid_request', 'The "raw" MIME message is missing, malformed or too large.', 400, request, env);
  }

  try {
    const { sid, session } = await readSession(request, env);
    if (!session) {
      const headers = sid ? { 'Set-Cookie': clearCookieHeader(request, env) } : {};
      return errorResponse('not_authenticated', 'No Google session was found. Sign in with Google to continue.', 401, request, env, headers);
    }

    let access;
    try {
      access = await ensureAccessToken(env, session);
    } catch {
      access = { ok: false, code: 'token_refresh_failed', retryable: true };
    }
    if (!access.ok) {
      if (access.code === 'invalid_grant' || access.code === 'session_corrupt') {
        await deleteSession(env, sid);
        return errorResponse('reconnect_required', 'Google access was revoked or the session expired. Sign in with Google again.', 401, request, env, { 'Set-Cookie': clearCookieHeader(request, env) });
      }
      if (access.code === 'server_misconfigured') {
        return errorResponse('server_misconfigured', 'Google rejected the broker client credentials. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.', 500, request, env);
      }
      return errorResponse('token_refresh_failed', 'Could not refresh the Google access token. Try again in a moment.', 502, request, env, {}, true);
    }
    if (access.refreshed) await saveSession(env, sid, session);

    let gmail = await callGmailSend(env, access.token, raw);
    if (gmail.reauth) {
      /* Cached access token was rejected by Gmail. Refresh once, then resend. */
      const forced = await refreshAccessToken(env, session);
      if (!forced.ok) {
        if (forced.code === 'invalid_grant' || forced.code === 'session_corrupt') {
          await deleteSession(env, sid);
          return errorResponse('reconnect_required', 'Google access was revoked or the session expired. Sign in with Google again.', 401, request, env, { 'Set-Cookie': clearCookieHeader(request, env) });
        }
        if (forced.code === 'server_misconfigured') {
          return errorResponse('server_misconfigured', 'Google rejected the broker client credentials. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.', 500, request, env);
        }
        return errorResponse('token_refresh_failed', 'Could not refresh the Google access token. Try again in a moment.', 502, request, env, {}, true);
      }
      await saveSession(env, sid, session);
      gmail = await callGmailSend(env, session.accessToken, raw);
      if (gmail.reauth) {
        await deleteSession(env, sid);
        return errorResponse('reconnect_required', 'Google rejected the refreshed token. Sign in with Google again.', 401, request, env, { 'Set-Cookie': clearCookieHeader(request, env) });
      }
    }
    return sendResultToResponse(gmail, request, env);
  } catch {
    return errorResponse('server_error', 'The broker hit an unexpected error while sending.', 500, request, env);
  }
}

/* POST /api/logout */
export async function handleLogout(request, env) {
  const pre = preflight(request, env);
  if (pre) return pre;
  if (request.method !== 'POST') return methodNotAllowed('POST', request, env);
  const origin = request.headers.get('Origin');
  if (origin && origin !== appOrigin(request, env)) {
    return errorResponse('bad_origin', 'This request did not come from the site that owns this broker.', 403, request, env);
  }
  const clear = { 'Set-Cookie': clearCookieHeader(request, env) };
  if (!configStatus(env).kv) return jsonResponse({ ok: true }, 200, request, env, clear);
  try {
    const { sid, session } = await readSession(request, env);
    if (sid && session) {
      const status = configStatus(env);
      if (status.sessionSecret && status.googleClientId && status.googleClientSecret) {
        try {
          const refreshToken = await decryptToken(session.encRefreshToken, String(env.SESSION_SECRET).trim());
          const form = new URLSearchParams({ token: refreshToken });
          await fetch(endpoints(env).revoke, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: form.toString(),
          });
        } catch { /* revoke is best-effort; the session is still deleted locally */ }
      }
      await deleteSession(env, sid);
    }
    return jsonResponse({ ok: true }, 200, request, env, clear);
  } catch {
    return jsonResponse({ ok: true }, 200, request, env, clear);
  }
}

/* GET /api/health */
export async function handleHealth(request, env) {
  const pre = preflight(request, env);
  if (pre) return pre;
  if (request.method !== 'GET') return methodNotAllowed('GET', request, env);
  const status = configStatus(env);
  const ready = Object.values(status).every(Boolean);
  return jsonResponse({
    ok: true,
    service: 'gmailman-oauth-broker',
    version: 1,
    ready,
    config: status,
    appOrigin: appOrigin(request, env),
    redirectUri: `${requestOrigin(request)}/auth/google/callback`,
    sessionTtlDays: Math.round(sessionTtlSeconds(env) / 86400),
  }, 200, request, env);
}
