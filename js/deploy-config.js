/* ============================================================
   G-MAILMAN - DEPLOYMENT CONFIGURATION (FOR THE SITE OWNER)
   ------------------------------------------------------------
   Optional. Fill in the sender options below before publishing so
   EVERY visitor can sign in or send without doing Google Cloud
   setup themselves. Full guide: docs/BACKEND_SETUP.md

   RECOMMENDED - SERVER-SIDE OAUTH BROKER (30-day sessions)
   The functions/ folder is a complete Cloudflare Pages OAuth
   broker: Authorization Code flow with PKCE, encrypted refresh
   tokens in a KV namespace and HttpOnly session cookies. The
   browser never receives a Google token and visitors stay signed
   in across reloads and return visits.
     1. Deploy this folder to Cloudflare Pages (see docs).
     2. Bind a KV namespace as SESSIONS and set GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET and SESSION_SECRET (16+ chars).
     3. Set oauthBrokerUrl to 'same-origin' below (or an absolute
        URL when the broker runs on its own domain with APP_ORIGIN
        set to this site).
     4. In Google Cloud Console, add the Authorized redirect URI
        https://YOUR-SITE/auth/google/callback to a Web application
        OAuth client and enable the Gmail API.
   Anyone can then sign in with their own Gmail once and stay
   signed in for up to 30 days. Google still requires OAuth app
   verification for unlimited Gmail API users (see docs).

   OPTION A - Browser OAuth Client ID (fallback, no server)
     1. Enable the Gmail API and publish the OAuth app to
        In production (Google Auth Platform > Audience).
     2. Add this site's exact origin under Authorized JavaScript
        origins on a Web application OAuth client.
     3. Paste the Client ID in oauthClientId. Visitors click Sign in
        with Google; the token stays in memory for about 1 hour.
     Unverified production apps show a warning and are capped at
     100 new users over the project lifetime until Google verifies
     the app.

   OPTION B - Shared Apps Script Web App URL (no sign-in at all)
     1. Open script.google.com and paste Code.gs from the Connect
        dialog (COPY CODE.GS).
     2. Deploy as a Web app: Execute as Me, Who has access Anyone.
     3. Paste the /exec URL in appsScriptUrl. Every visitor sends
        through the script owner's Gmail with no sign-in. Apps
        Script daily quotas apply (about 100 recipients/day for
        consumer Gmail, about 1,500 for Google Workspace).

   Leave fields empty and visitors can still paste their own Client
   ID or script URL in the Connect dialog. Set allowUserOverride to
   false to lock the site to the values here.
   ============================================================ */
window.GM_DEPLOY_CONFIG = {
  /* 'same-origin' when functions/ is deployed with the site, or a full https:// URL */
  oauthBrokerUrl: 'same-origin',

  /* Example: '1234567890-abc123def456.apps.googleusercontent.com' */
  oauthClientId: '',

  /* Example: 'https://script.google.com/macros/s/AKfycb.../exec' */
  appsScriptUrl: '',

  /* true: visitors may enter their own Client ID / script URL in the dialog */
  allowUserOverride: false,

  /* Name shown in the Connect dialog when a shared sender is configured */
  label: 'G-Mailman Shared Sender',
};
