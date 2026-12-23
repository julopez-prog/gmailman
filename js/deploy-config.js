/* ============================================================
   G-MAILMAN - DEPLOYMENT CONFIGURATION (FOR THE SITE OWNER)
   ------------------------------------------------------------
   Full setup guide: docs/BACKEND_SETUP.md

   SERVER-SIDE OAUTH BROKER (recommended)
   The functions/ folder provides a Cloudflare Pages OAuth broker
   for Google Authorization Code flow with PKCE. Refresh tokens
   are encrypted in the SESSIONS KV namespace. The browser receives
   only an HttpOnly session cookie, valid for up to 30 days.
     1. Deploy this folder to Cloudflare Pages with functions/.
     2. Bind a KV namespace as SESSIONS. Set GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET and SESSION_SECRET (16+ characters).
     3. Set oauthBrokerUrl to 'same-origin' below. For a separate
        broker domain, use its https:// URL and set APP_ORIGIN on
        the broker to this site's origin.
     4. Add https://YOUR-SITE/auth/google/callback as an Authorized
        redirect URI on a Google Cloud Web application OAuth client.
        Enable the Gmail API in the same Google Cloud project.

   BROWSER OAUTH CLIENT ID (fallback when no broker is running)
     1. Enable the Gmail API and publish the OAuth app to In
        production in Google Auth Platform > Audience.
     2. Add this site's origin under Authorized JavaScript origins
        on a Web application OAuth client.
     3. Paste its Client ID in oauthClientId. The access token stays
        in memory for about one hour.
     Unverified production apps show Google's warning screen and
     allow up to 100 new users until Google approves verification.

   Set allowUserOverride to false to lock the sender dialog to these
   values. Leave it true so visitors can paste their own Client ID.
   ============================================================ */
window.GM_DEPLOY_CONFIG = {
  /* 'same-origin' when functions/ is deployed with the site, or a full https:// URL */
  oauthBrokerUrl: 'same-origin',

  /* Example: '1234567890-abc123def456.apps.googleusercontent.com' */
  oauthClientId: '',

  /* true: visitors may enter their own Google OAuth Client ID */
  allowUserOverride: false,

  /* Name shown in the Connect dialog when a shared Client ID is configured */
  label: 'G-Mailman Shared Sender',
};
