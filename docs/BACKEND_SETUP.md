# G-Mailman OAuth Broker Setup (Recommended Sign-In)

G-Mailman is still a static site. The `functions/` folder adds a small **server-side OAuth broker** that runs on Cloudflare Pages Functions next to the static files. It replaces the hourly browser popup token with a proper server session:

- Google OAuth 2.0 Authorization Code flow with PKCE and a one-time `state` value.
- Refresh tokens are encrypted (AES-GCM) and stored in Cloudflare KV, never in the browser.
- The browser only receives an opaque `HttpOnly` session cookie (up to 30 days), so users stay signed in across reloads and return visits.
- The broker calls Gmail API `users.messages.send` on the user's behalf. Access tokens are refreshed and retried server-side.

```
Browser  --"Sign in with Google"-->  /auth/google/start  -->  accounts.google.com
   ^                                                              |
   |  ?auth=connected   +----------------------------------------+
   |                    |
   |              /auth/google/callback  --code+PKCE-->  oauth2.googleapis.com/token
   |                    |
   |              encrypted refresh token --> KV (SESSIONS)
   |
Browser  --cookie-->  /api/me   (who is signed in)
Browser  --cookie-->  /api/send  -->  broker refreshes token  -->  gmail.googleapis.com
```

## 1. What you need

- A Cloudflare account (Pages + Workers KV, free tier is enough for a club tool).
- A Google Cloud project with the Gmail API enabled.
- This whole folder deployed (static files at the root plus `functions/`).

## 2. Google Cloud setup

1. **Enable the Gmail API**: Google Cloud Console > APIs & Services > Library > Gmail API > Enable.
2. **OAuth consent screen** (Google Auth Platform > Branding / Audience):
   - User type: **External**.
   - App name, support email, developer contact, app logo.
   - Home page URL: `https://YOUR-SITE/`
   - Privacy policy URL: `https://YOUR-SITE/privacy.html` (edit `privacy.html` first and replace `privacy@your-domain.example` with a monitored contact email).
   - Authorized domains: your site domain, verified in Google Search Console.
   - Data Access: add `openid`, `email`, and `https://www.googleapis.com/auth/gmail.send`.
3. **Publish the app**: Audience > **Publish app** so Publishing status is **In production**.
   - Testing status only lets the test users you list sign in (max 100).
   - Unverified production apps show an "unverified app" warning and have a lifetime cap of 100 new users.
   - To remove both limits for everyone, submit for Google verification (sensitive scope `gmail.send`): scope justification, unlisted YouTube video of the sign-in + send flow, and the privacy policy/home page above. Plan for up to about 10 business days.
4. **Create the OAuth client**: Credentials > Create credentials > OAuth client ID > **Web application**.
   - Authorized redirect URI: `https://YOUR-SITE/auth/google/callback` (exact; no trailing slash).
     - For local development also add `http://localhost:8788/auth/google/callback`.
     - The exact value for your deployment is shown by `/api/health` and the dialog's **CHECK BROKER** button.
   - Authorized JavaScript origins: only needed for the browser Client ID fallback (`https://YOUR-SITE`, `http://localhost:8788`).
   - Copy the Client ID and Client secret.

## 3. Cloudflare Pages setup

1. **Create the KV namespace**:
   ```bash
   npx wrangler kv namespace create SESSIONS
   ```
   Copy the namespace ID, or create it from the Cloudflare dashboard: Storage & Databases > KV > Create.
2. **Bind the namespace** to the Pages project (Settings > Bindings > KV namespace):
   - Variable name: `SESSIONS` (exact, uppercase).
   - Add the binding for both Production and Preview if you use previews.
3. **Environment variables** (Settings > Variables and Secrets):
   - `GOOGLE_CLIENT_ID`: the Web application Client ID.
   - `GOOGLE_CLIENT_SECRET`: the Client secret, stored as a **secret**.
   - `SESSION_SECRET`: a random string of 32+ characters, stored as a **secret**. Generate one with:
     ```bash
     node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
     ```
     Changing `SESSION_SECRET` makes existing encrypted refresh tokens unreadable, so users simply sign in again.
   - `APP_ORIGIN` (optional): `https://YOUR-SITE`. Leave empty for a same-origin Pages deployment; set it when the broker runs on a different domain.
   - `SESSION_TTL_DAYS` (optional): session length in days, default 30, max 90.
4. **Deploy** one of these ways:
   - **Git integration**: connect the repository, leave the build command empty and set the output directory to `/`. Pages automatically detects `functions/`.
   - **Direct upload**:
     ```bash
     npx wrangler pages deploy . --project-name=gmailman
     ```
   The static site and the functions deploy together under one origin.

## 4. Turn the broker on in G-Mailman

Edit `js/deploy-config.js`:

```js
window.GM_DEPLOY_CONFIG = {
  oauthBrokerUrl: 'same-origin', // functions/ deployed with the site
  oauthClientId: '',
  appsScriptUrl: '',
  allowUserOverride: false,      // lock visitors to the broker
  label: 'G-Mailman Shared Sender',
};
```

Redeploy. On load the app calls `/api/me`; the Connect dialog shows the **Recommended // Secure server-side sign-in** box with **CHECK BROKER** and **SIGN IN WITH GOOGLE**.

## 5. Verify

1. Open `https://YOUR-SITE/api/health`. Every entry under `config` should be `true`, and `redirectUri` should match the Authorized redirect URI in Google Cloud.
2. Open the site > Compose & Send > Connect / Switch Gmail:
   - Click **CHECK BROKER**: it reports readiness, the redirect URI and the session length.
   - Click **SIGN IN WITH GOOGLE**: pick an account, approve the consent screen, and you return to the app signed in.
3. Check that the banner says **Sending as Current User: your-email** and that the Connect dialog shows **SIGNED IN AS ...**.
4. Reload the page: you should still be signed in (the cookie restores the session through `/api/me`).
5. Run **Test Send to Self**, then a normal send. In DevTools > Network, `/api/send` returns `{ "ok": true, "id": "..." }`; no Google access token appears in the browser.
6. Open the dialog > **SIGN OUT OF BROKER** (or **DISCONNECT**): the session is deleted, the cookie cleared and Google access revoked.
7. Test with a second Gmail account that was never added as a test user to confirm your OAuth app is published/verified.

## 6. Local development

```bash
# .dev.vars in the project root (never commit it)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
SESSION_SECRET=...
APP_ORIGIN=http://localhost:8788

npx wrangler pages dev . --port 8788 --kv SESSIONS
```

Open `http://localhost:8788`. Add `http://localhost:8788/auth/google/callback` to the OAuth client's Authorized redirect URIs while testing. `--kv SESSIONS` creates a local KV namespace, so no cloud bindings are needed locally.

## 7. Endpoints

| Path | Method | Purpose |
|---|---|---|
| `/auth/google/start?return=/` | GET | Creates state + PKCE, stores them for 10 minutes, redirects to Google. |
| `/auth/google/callback` | GET | Validates state, exchanges the code, encrypts the refresh token, creates the KV session and cookie, redirects to `/?auth=connected` or `/?auth=error&auth_code=...`. |
| `/api/me` | GET | Returns `{ ok, connected, email, sessionTtlDays }` for the cookie. |
| `/api/send` | POST | Body `{ "raw": "<base64url MIME>" }`. Validates the session, refreshes/caches access tokens, calls Gmail `messages.send`, retries once on 401. |
| `/api/logout` | POST | Revokes the refresh token at Google, deletes the KV session and clears the cookie. |
| `/api/health` | GET | Reports whether bindings and variables are present (booleans only), the redirect URI and session length. |

KV layout: `oauthstate:<state>` (10 minute TTL) and `session:<id>` (session TTL, contains email, encrypted refresh token, cached access token + expiry).

## 8. Security notes

- PKCE `S256`, random 256-bit `state` and 10-minute one-time state records protect the redirect flow. The state is also bound to an HttpOnly `gm_oauth_state` cookie (scoped to `/auth/google`, 10 minutes) so a callback started in another browser is rejected with `state_mismatch` (login CSRF protection).
- Refresh tokens are encrypted with AES-GCM. The encryption key is derived from `SESSION_SECRET`, which lives only in Cloudflare's secret store.
- Session cookies are `HttpOnly`, `SameSite=Lax` (or `None` when the broker is on a different site) and `Secure` on HTTPS. Browser JavaScript cannot read them.
- `POST /api/send` and `/api/logout` reject requests whose `Origin` header is not the configured app origin.
- `GET /api/health` exposes only booleans and public configuration, never secrets.
- Signing out revokes the Google refresh token (best effort) and removes the KV session.
- In Development/Testing status Google refresh tokens for test users expire after 7 days, which is another reason to publish to production.

## 9. Using a separate broker origin (optional)

If you deploy the functions as their own Worker/Pages project on another domain:

1. Set `APP_ORIGIN` on the broker to the static site's origin (for redirects, CORS and origin checks).
2. Set `oauthBrokerUrl` in `js/deploy-config.js` to the broker's `https://...` URL.
3. Add the broker's `/auth/google/callback` URL to the OAuth client. The broker uses `SameSite=None; Secure` cookies and CORS for your app origin.
4. Same-origin is still recommended: it avoids third-party cookie restrictions in Safari and Firefox private windows.

## 10. Troubleshooting

| Symptom | Fix |
|---|---|
| `server_not_configured` or CHECK BROKER lists missing settings | Add the KV binding `SESSIONS` and variables `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET` (16+ chars) in Pages settings, then redeploy. |
| `redirect_uri_mismatch` | Register the exact redirect URI shown by CHECK BROKER / `/api/health` as an Authorized redirect URI on the Web application OAuth client. |
| `access_denied` | User cancelled, or the OAuth app is still in Testing status and the Gmail is not a test user, or the unverified 100-user cap is exhausted. Publish to production and complete verification. |
| `invalid_client` | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` do not match the Web application client or contain extra spaces. |
| `missing_refresh_token` | Remove the app at `myaccount.google.com/permissions`, then sign in again; the broker requests `prompt=consent` and `access_type=offline`. |
| `state_expired` | The sign-in took longer than 10 minutes or was started in another tab. Start again. |
| `state_mismatch` | The callback was opened in a different browser than the one that started sign-in (or the state cookie is blocked). Start sign-in from the same browser window. |
| `gmail_api_disabled` | Enable the Gmail API in the same Google Cloud project as the OAuth client. |
| `gmail_rate_limited` | The Gmail account hit its own sending limit/rate limit; wait and use Retry Failed Only. |
| `reconnect_required` / `not_authenticated` | The refresh token was revoked or the session expired. Sign in with Google again, then use Retry Failed Only. |
| Cookies blocked / sign-in loops | Make sure the site is HTTPS (or localhost for dev) and use the same-origin deployment. |
| 404 on `/api/health` or `/auth/google/start` | The `functions/` folder was not deployed, or the site is hosted on a static-only host. |

## 11. Limits and behavior

- Sessions last up to 30 days (configurable up to 90) and are renewed when tokens refresh during sends. A session is removed by signing out, revoking access at Google, or KV expiry.
- First-time sign-in always requires a click and Google consent. After that, the browser's session cookie restores the connection on later visits.
- Emails send from each signed-in user's own Gmail and are subject to Gmail's own sending limits.
- Google verification is still required for unlimited Gmail users. The broker removes the token and popup problems, not Google's OAuth verification policy.
- Scheduled sends still run from the open browser tab. The broker architecture makes true server-side scheduling possible later (add a Cloudflare Cron Trigger that calls Gmail with the stored refresh token), but that is not enabled in this version.
