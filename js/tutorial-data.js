/* ============================================================
   G-MAILMAN: TUTORIAL STEPS, MANUAL CONTENT AND SNIPPETS
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  /* 14-step interactive spotlight tutorial. Compose steps name the ribbon tab they live in. */
  GM.TUTOR_STEPS = [
    {
      tab: 'compose',
      view: 'compose',
      target: '#sender-banner',
      title: 'Connect Your Gmail Safely',
      body: 'Tap “Connect My Gmail”. Sign in with Google to send from your own Gmail, or use a shared Gmail Script URL. The Setup Guide explains how the site owner turns on the included server-side OAuth broker so users sign in once and stay connected for up to 30 days, publishes one verified OAuth app so ANY Google account can sign in, or deploys one shared script so every visitor sends with no sign-in. Your Gmail account is never corrupted or tampered with; this only uses Google’s official sign-in so the app can send your publication emails for you.',
    },
    {
      tab: 'checker',
      target: '#add-email-card',
      title: 'Add @gmail.com & Other Valid Emails',
      body: 'Type a member’s name and email here. Both @gmail.com and other valid domains are accepted and ready for publication sends. If you type a typo, a one-click “Fix Typo” button appears. Imports can also carry company and role columns for personalization tokens.',
    },
    {
      tab: 'compose',
      view: 'studio',
      target: '#studio-card',
      title: 'Design Studio Ribbon Tab',
      body: 'Use the Word-style tabs above the Message Creator to open tools without replacing the editor. Design Studio offers 5 Layouts and 20 themed Templates (filter by Holidays, Seasons, Business or Saved) plus the Full holiday email styling / Card theme only toggle. Clicking a layout or template loads it into the Message Creator below and keeps you in Design Studio so you can keep browsing. Saving a signature keeps you in Custom Signatures too. Custom Signatures, Blocks & Brand Kit and Personalization & Tokens are one tab away, and the template row scrolls horizontally when designs overflow.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#composer-card',
      title: 'Edit Like Gmail: Desktop or Phone View',
      body: 'The Compose & Preview view keeps the Message Creator open beside the live preview. Use the DESKTOP or PHONE toggle to switch the editor paper and preview between a 600px Gmail desktop width and a 375px phone width. Format text, insert links, buttons, images, Drive files and blocks. Select any image to resize, copy, duplicate, edit alt text, or press Backspace to delete it. INSPECT audits pasted HTML, and DISCARD DRAFT clears everything.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#preview-card',
      title: 'Live Preview: Resolved, Raw, Light & Dark',
      body: 'The Live Email Preview sits beside the editor and updates as you type. Switch Desktop or Phone, compare Resolved preview with Raw tokens, test a Light or Dark wrapper, and open EXPAND for a large desktop reading pane. Buttons and links inside the preview are clickable and open in a new tab. The Quick Actions row under the preview switches the ribbon tabs to Design Studio, Signatures, Tokens or Pre-Send Check, or jumps straight back to the editor and Test Send.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#smart-compose-toggle-wrap',
      title: 'Smart Compose Suggestions',
      body: 'Keep Smart Compose on and start typing in the editor. A gray suggestion appears after your words. Press Tab to accept it or keep typing to ignore it. It is perfect for speeding up greetings, reminders and sign-offs.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#send-options-panel',
      details: '#send-options-panel',
      title: 'Cc, Bcc & Confidential Mode',
      body: 'Click “Cc / Bcc” under the subject to copy other recipients on every email. Open Send Options at the bottom of the composer and turn on Confidential Mode to add an expiry notice and an optional passcode reminder, with the expiry also recorded in the email headers.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#schedule-controls',
      details: '#send-options-panel',
      title: 'Schedule Send & Queue Controls',
      body: 'In Send Options, pick a future date and time in your local timezone and click “Schedule Send”. The Delivery tab opens on its Scheduled Sends ribbon automatically, where each job can be paused, resumed, rescheduled or canceled. Keep this browser tab open and a Gmail sender connected when a job is due.',
    },
    {
      tab: 'delivery',
      view: 'recipient',
      target: '#stepper-card',
      title: 'Send to a Specific Selected Recipient',
      body: 'In the Delivery tab, open the Send to Recipient ribbon tab to message one person. Pick their email from the dropdown, or click Send on their row in the Recipient List, and press “Send to Specific Email”. Every token is resolved with that recipient’s data automatically, and the ribbon tab badge shows who is selected.',
    },
    {
      tab: 'delivery',
      view: 'preflight',
      target: '#preflight-card',
      title: 'Pre-Send Check, Test Send, Throttle & Retry',
      body: 'In the Delivery tab, open the Pre-Send Check ribbon tab to review the audience, suppressed addresses, missing names, token warnings and alt-text gaps; its tab badge shows how many emails are ready. Test Send to Self previews a real delivery without marking anyone as Sent. Tune delay, per-domain cap and retries before using Send All Now. Any send switches the ribbon to Delivery Progress with the live log, Retry Failed Only and CSV or JSON report downloads.',
    },
    {
      tab: 'checker',
      target: '#export-actions-group',
      title: 'Export Your List to a .TXT File',
      body: 'Click “Export .TXT (Name and Email)” or “Export .TXT (Emails Only)” to save a backup of your list on your computer. You can share it or import it again later.',
    },
    {
      tab: 'checker',
      target: '#open-import-modal-btn',
      title: 'Import a .TXT List (Add or Replace)',
      body: 'Click “+ Import .TXT” to upload a file or paste lines. Inside the modal you can simply add the new emails (skipping duplicates) or remove all existing emails first, then import only the new list. Optional 3rd and 4th columns fill company and role.',
    },
    {
      tab: 'checker',
      target: '#stats-grid',
      title: 'Check the Main Dashboard Counters',
      body: 'This top row automatically counts Total Emails, @gmail.com, Other Domains, Typos or Flagged, and Marked Sent. Everything updates live as you add, fix or send.',
    },
    {
      tab: 'manual',
      target: '#nav-tab-manual',
      title: 'User Manual for More Questions',
      body: 'That’s it. Anytime you need a refresher, open the User Manual tab. It mirrors these steps and adds reference cards for shared sending, themes, tokens, blocks, delivery and constraints.',
    },
  ];

  /* Full user manual copy (mirrors the 14 tutorial steps) */
  GM.MANUAL_STEPS = [
    {
      title: 'Connect Your Gmail Safely',
      html: 'Head to <strong>Compose &amp; Send</strong> and click <strong>Connect My Gmail</strong> (or the <strong>Connect / Switch Gmail</strong> button). There are two ways to send. Recommended is the included server-side OAuth broker (set <code>oauthBrokerUrl: \'same-origin\'</code> in <code>js/deploy-config.js</code>; setup in <code>docs/BACKEND_SETUP.md</code>): each user signs in once and stays signed in for up to 30 days while Google tokens stay on the server. <strong>A // Sign in with Google</strong> sends from each visitor’s own Gmail; the dialog shows this page’s exact <strong>origin</strong> with a Copy button and a one-time setup checklist for your Google OAuth Client ID. <strong>B // Shared Gmail Script</strong> needs no Google Cloud setup: deploy the included Apps Script once, paste its <code>/exec</code> URL, and every visitor can send with no sign-in. To let <strong>ALL people sign in</strong> with their own Gmail, publish the OAuth app to <em>In production</em> in Google Auth Platform &gt; Audience (Testing status only allows the test users you list, up to 100). Unverified production apps show a warning and are capped at 100 new users until Google verifies them. Site owners can pre-fill any option in <code>js/deploy-config.js</code>. OAuth verification for <code>gmail.send</code> is still required before unlimited public sign-in; <code>privacy.html</code> and <code>docs/BACKEND_SETUP.md</code> cover the checklist.',
    },
    {
      title: 'Add @gmail.com & Other Valid Emails',
      html: 'In the <strong>Recipient List</strong> tab, type a member’s name and email under <strong>Add Email Address</strong>. Both <code>@gmail.com</code> and other valid domains are accepted and ready to receive emails. Typos get flagged automatically with a one-click <strong>Fix Typo</strong> button. Imports and CSVs can include optional <strong>Company</strong> and <strong>Role</strong> columns (Name, Email, Company, Role) used by personalization tokens.',
    },
    {
      title: 'Design Studio in the Ribbon',
      html: 'The Compose tab uses a <strong>Word-style ribbon workspace</strong>. Tabs across the top replace the old sidebar and open their tools in a compact ribbon dock attached to the Message Creator, while the editor and Live Preview stay visible below. The Compose ribbon has <strong>Compose &amp; Preview</strong> and <strong>Customize</strong> tabs (Design Studio, Custom Signatures, Blocks &amp; Brand Kit, Personalization &amp; Tokens) with live badges for the active template, signature state, token status and more. The separate <strong>Delivery</strong> top tab holds its own larger Word-style ribbon for <strong>Pre-Send Check, Send to Recipient, Scheduled Sends and Delivery Progress</strong>, paired with the Live Preview instead of the editor. On narrow screens tab strips scroll horizontally. In <strong>Design Studio</strong>, pick a structural <strong>Layout</strong> (Hero Banner, Two-Column Updates, Story + Sidebar, Minimal Note, Digest List) or one of <strong>20 themed Templates</strong>: 10 seasonal or holiday designs with their own card backgrounds and 10 business utility designs. Filter them with <strong>All, Holidays, Seasons, Business, Saved</strong>. The <strong>Full holiday email styling / Card theme only</strong> toggle decides whether clicking a seasonal card loads its themed HTML, palette and subject, or keeps the card visual with a neutral email palette. The layout and template rows scroll horizontally when designs overflow. Clicking a layout or template loads it into the <strong>Message Creator</strong> below while keeping <strong>Design Studio</strong> open, and saving a signature keeps you in <strong>Custom Signatures</strong>. Save your own designs with <strong>Save Current as Template</strong>; the chosen theme is stored too.',
    },
    {
      title: 'Edit Like Gmail: Desktop or Phone View',
      html: 'The <strong>Compose &amp; Preview</strong> view keeps the <strong>Message Creator</strong> beside the live preview. Use the <strong>DESKTOP / PHONE</strong> toggle to switch the editor paper and preview between a 600px Gmail desktop width and a 375px phone viewport. Format with bold, italics, underline, strikethrough, headings, font family, font size, letter styles, unlimited text and highlight colors, email background color, alignment and lists. Insert links, CTA buttons, images, text-over-image banners, Google Drive files and content blocks. Select an image to <strong>COPY, DUPLICATE, edit ALT text, resize with 8 handles, or press Backspace or Delete to remove it</strong>. Use <strong>INSPECT</strong> to audit alt text and clean Word or Docs bloat, and <strong>DISCARD DRAFT</strong> at the bottom right to permanently discard the current draft.',
    },
    {
      title: 'Live Preview: Resolved, Raw, Light & Dark',
      html: 'The <strong>Live Email Preview</strong> sits beside the editor and updates as you type. Switch <strong>Desktop / Phone</strong>, compare <strong>Resolved</strong> preview with <strong>Raw tokens</strong>, test the email on a <strong>Light / Dark</strong> wrapper, and open <strong>EXPAND</strong> for a large desktop reading pane. Feature badges confirm CONFIDENTIAL, SIGNATURE, images, background, raw tokens or dark wrapper. Buttons and links inside the preview are clickable and open in a new tab. The <strong>Quick Actions and Links</strong> row under the preview switches the ribbon tabs straight to Edit Message, Test Send to Self, Design Studio, Signatures, Tokens or Pre-Send Check. The sample recipient dropdown tests personalization before sending.',
    },
    {
      title: 'Smart Compose Suggestions',
      html: 'Keep the <strong>Smart Compose</strong> switch on and start typing in the editor. A gray ghost suggestion appears after your words. Press <strong>Tab</strong> to accept it or keep typing to ignore it. It speeds up greetings, reminders and sign-offs while you stay in control.',
    },
    {
      title: 'Cc, Bcc & Confidential Mode',
      html: 'Click <strong>Cc / Bcc</strong> under the recipient strip to copy other people on every email or hide recipients from each other. Expand <strong>Send Options</strong> at the bottom of the composer and turn on <strong>Confidential Mode</strong> to add an expiry notice and an optional passcode reminder. The expiry is also written into the outgoing email headers. Test sends never include Cc or Bcc.',
    },
    {
      title: 'Schedule Send & Queue Controls',
      html: 'In <strong>Compose &amp; Preview, Send Options</strong>, use <strong>Schedule Send</strong> to pick a future date and time. The local timezone is shown beside the picker and in the queue. Queuing a job switches to the <strong>Delivery</strong> top tab and opens its <strong>Scheduled Sends</strong> ribbon automatically, where each job can be <strong>paused, resumed, rescheduled or canceled</strong>. A background check every 20 seconds sends due jobs while a Gmail sender stays connected. Failed recipients are retried up to 3 attempts before the job pauses with the last error shown.',
    },
    {
      title: 'Send to a Specific Selected Recipient',
      html: 'Open the <strong>Delivery</strong> top tab, then its <strong>Send to Recipient</strong> ribbon to message one person. Pick their email from the dropdown, or click <strong>Send</strong> on their row in the Recipient List, and click <strong>Send to Specific Email</strong>. Every token is resolved with that recipient’s data. Suppressed addresses are blocked here too, and the tab badge shows the selected address.',
    },
    {
      title: 'Pre-Send Check, Test Send, Throttle & Reports',
      html: 'Open the <strong>Delivery</strong> top tab, then its <strong>Pre-Send Check</strong> ribbon to review the active audience, how many emails will be sent, excluded typos or invalid rows, suppressed addresses, missing-name fallbacks, unknown-token warnings and images without alt text. Its tab badge shows the live ready count. <strong>Test Send to Self</strong> sends one personalized copy to your test address without marking recipients as Sent. Set <strong>delay between emails, per-domain cap per minute and retry count</strong>. Bulk sends run sequentially with per-domain throttling and exponential backoff. Every send switches the ribbon to <strong>Delivery Progress</strong>, with the live log, <strong>Retry Failed Only</strong> and downloadable <strong>CSV or JSON</strong> reports carrying the batch ID. If the Gmail session expires mid-batch, the remaining recipients are marked “Not sent” instead of failing one by one; reconnect and use Retry Failed Only.',
    },
    {
      title: 'Export Your List to a .TXT File',
      html: 'Click <strong>Export .TXT (Name &amp; Email)</strong> or <strong>Export .TXT (Emails Only)</strong> on the Recipient List tab to save a backup <code>.txt</code> file of your emails on your computer so you can share it or import it again later.',
    },
    {
      title: 'Import a .TXT List (Add or Replace All)',
      html: 'Click <strong>+ Import .TXT</strong> to upload a <code>.txt</code> or <code>.csv</code> file or paste lines. Choose whether to <strong>just add the new emails</strong> to your current list or <strong>remove all existing emails first</strong> before importing. Quoted CSV fields are supported, and optional 3rd and 4th columns map to Company and Role:',
      sampleTxt: 'Alex Morgan | alex.morgan@gmail.com | Northstar Studio | Communications Lead\n"Doe, Jamie", jamie@northstudio.co, Northstar Studio, Designer\nsomeone@gmail.com',
    },
    {
      title: 'Check the Main Dashboard Counters',
      html: 'The top dashboard row on the <strong>Recipient List</strong> tab automatically counts your <strong>Total Emails</strong>, <code>@gmail.com</code>, <strong>Other Domains</strong>, <strong>Typos or Flagged</strong>, and <strong>Marked Sent</strong> totals in real time.',
    },
    {
      title: 'Replay the Tutorial Anytime',
      html: 'That’s it. Anytime you need a refresher, click <strong>Tutorial</strong> in the top bar or <strong>Launch Interactive Tutorial</strong> here. The spotlight tour mirrors these steps, switches to the ribbon tab each step points at, opens Send Options when a step needs it, and restores the Compose &amp; Preview view when you move on. Reference cards below cover shared sending, themes, tokens, brand kit, delivery and constraints.',
    },
  ];

  /* Additional reference cards rendered after the 14 steps */
  GM.MANUAL_EXTRAS = [
    {
      tag: 'REFERENCE: SECURE SIGN-IN',
      title: 'Server-Side OAuth Broker (Recommended)',
      html: '<p>The <code>functions/</code> folder ships a small Cloudflare Pages OAuth broker that replaces the hourly popup token with a real server session.</p><ul><li><strong>How it works:</strong> clicking <strong>Sign in with Google</strong> redirects to Google with PKCE and a one-time state; Google returns an authorization code to <code>/auth/google/callback</code>; the broker exchanges it using the client secret, encrypts the refresh token (AES-GCM) and stores it in the <code>SESSIONS</code> KV namespace. The browser only receives an HttpOnly cookie.</li><li><strong>What users notice:</strong> one redirect sign-in, then they stay signed in across reloads and return visits for up to 30 days, without popup blockers. Sends go through <code>/api/send</code>, where the broker refreshes access tokens and retries once on a 401.</li><li><strong>Owner setup:</strong> deploy the site and <code>functions/</code> to Cloudflare Pages, bind a KV namespace as <code>SESSIONS</code>, add the settings <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code> and <code>SESSION_SECRET</code>, then set <code>oauthBrokerUrl: \'same-origin\'</code> in <code>js/deploy-config.js</code>. The Connect dialog\'s <strong>CHECK BROKER</strong> button reports missing settings and the exact redirect URI. Full steps are in <code>docs/BACKEND_SETUP.md</code>.</li><li><strong>Security:</strong> tokens never reach the browser, cookies are HttpOnly, Secure and SameSite protected, refresh tokens are encrypted at rest, state-changing requests check the Origin header, and signing out revokes the Google grant and deletes the session.</li><li><strong>Verification still applies:</strong> publish the OAuth app to In production and complete Google verification for <code>gmail.send</code> so every Google account can sign in without the unverified warning or the 100-new-user cap. <code>privacy.html</code> is ready to link from the OAuth consent screen.</li></ul>',
    },
    {
      tag: 'REFERENCE: SHARED SENDING',
      title: 'Making the Sender Work for Everyone',
      html: '<p><strong>Why sign-in looked limited:</strong> a Google OAuth app that is still in <em>Testing</em> status only lets the Gmail addresses you add as <strong>test users</strong> sign in (maximum 100). Everyone else sees “Access blocked” or access_denied.</p><ul><li><strong>Option A: Publish the OAuth app so anyone can sign in.</strong> In Google Cloud Console open <em>Google Auth Platform &gt; Audience</em>, keep User type <strong>External</strong> and click <strong>Publish app</strong> so Publishing status becomes <strong>In production</strong>. Any Google account can then sign in and send from its own Gmail. While the app is unverified, Google shows an “unverified app” warning and applies a lifetime cap of 100 new users who grant <code>gmail.send</code>. Submit the app for Google verification to remove the warning and the cap for public use. Add this site’s exact origin under <em>Credentials &gt; OAuth client ID &gt; Web application &gt; Authorized JavaScript origins</em> (scheme, host and port only; <code>http://localhost:8765</code> and <code>http://127.0.0.1:8765</code> are different origins).</li><li><strong>Option B: Share one Gmail Script with every visitor.</strong> Deploy the Code.gs snippet from the Connect dialog as an Apps Script Web App with <em>Execute as: Me</em> and <em>Who has access: Anyone</em>. Anyone who opens the site can then send with no sign-in at all, because the script sends from its owner’s Gmail. This has no test-user list and no Google Cloud Console step. Apps Script quotas apply to the script owner (about 100 recipients per day for consumer Gmail, about 1,500 for Google Workspace).</li><li><strong>For the site owner:</strong> set <code>oauthBrokerUrl: \'same-origin\'</code> to turn on the included server-side OAuth broker in <code>functions/</code> (Authorization Code flow with PKCE, encrypted refresh tokens in KV and an HttpOnly session cookie lasting up to 30 days; the browser never sees Google tokens). You can also put <code>oauthClientId</code> and/or <code>appsScriptUrl</code> in <code>js/deploy-config.js</code> as fallbacks. Set <code>allowUserOverride: false</code> to lock the dialog to those values.</li><li><strong>Token lifecycle:</strong> With the OAuth broker, Google tokens stay on the server, access tokens refresh there and the browser only holds an HttpOnly session cookie. Without the broker, the browser Client ID mode returns an access token that lasts about 1 hour and stays in memory only (never localStorage); it refreshes silently before a batch when Google allows, and if it expires mid-batch the remaining recipients are recorded as “Not sent” so you can reconnect and use Retry Failed Only. Click Disconnect (or Sign out of broker) to clear the session, token and script URL for this browser and revoke broker access at Google.</li></ul>',
    },
    {
      tag: 'REFERENCE: TEMPLATES',
      title: 'Themed Templates, Filters & Card Styles',
      html: 'Every template card carries its own themed background, badge and readability scrim. Use the filter pills in <strong>Design Studio</strong> to browse <strong>All</strong>, <strong>Holidays</strong> (Christmas, Halloween, New Year’s Eve, Valentine’s, Lunar New Year, Ramadan and Eid), <strong>Seasons</strong> (Easter and Spring Bloom, Summer Tropical, Autumn and Thanksgiving, Back-to-School) and <strong>Business</strong> utility templates, plus <strong>Saved</strong> for your own designs. The style toggle chooses between <strong>Full holiday email styling</strong> (themed HTML, palette, accent and subject loaded into the composer and preview) and <strong>Card theme only</strong> (cards stay themed while loaded emails use the neutral brand palette). Seasonal palettes tint the email canvas background, and Reset Sample restores the active template. The Design Studio summary badge always shows the active template.',
    },
    {
      tag: 'REFERENCE: TOKENS',
      title: 'Personalization Tokens & Subject Opt-in',
      html: 'Open the <strong>Personalization &amp; Tokens</strong> ribbon tab and click a chip to insert it at the editor caret, or type tokens manually. Built-ins: <code>{{name}}</code> (falls back to “Friend”), <code>{{first_name}}</code>, <code>{{last_name}}</code>, <code>{{email}}</code>, <code>{{company}}</code>, <code>{{role}}</code>, <code>{{date}}</code>, <code>{{sender_name}}</code> and <code>{{unsubscribe_url}}</code>. Add <strong>custom tokens</strong> mapped to a campaign value or a recipient field or meta key, with a fallback. Every token accepts an inline fallback: <code>{{company | default:"your team"}}</code>. The linter flags unknown or malformed tokens, the ribbon tab badge and header show the result, and <strong>Replace Missing with Fallback</strong> fixes them. <strong>Subject-line tokens are off by default</strong> so subjects are sent verbatim. Enable the toggle to resolve them safely per recipient.',
    },
    {
      tag: 'REFERENCE: BLOCKS & BRAND',
      title: 'Content Blocks, Brand Kit & Inspect Tools',
      html: 'Use the <strong>+ BLOCK</strong> toolbar popover or the <strong>Blocks &amp; Brand Kit</strong> ribbon tab to insert info or warning callouts, dividers, spacers, disclaimers with an unsubscribe link, social and QR rows and speaker cards. The <strong>Brand Kit</strong> stores accent, background and text colors, font, logo, sender name, footer text, unsubscribe email and an optional auto-appended footer. The contrast checker reports AA and AAA ratios. <strong>INSPECT</strong> audits the editor HTML for bloat, risky markup, missing alt text and unknown tokens. <strong>Clean pasted HTML</strong> strips Word and Docs bloat, and broken remote images fall back to a branded placeholder.',
    },
    {
      tag: 'REFERENCE: CONSTRAINTS',
      title: 'Delivery Constraints & Limitations',
      html: '<ul><li><strong>Google sign-in requirements:</strong> The recommended OAuth broker needs the exact redirect URI <code>https://YOUR-SITE/auth/google/callback</code> registered on a Web application OAuth client, plus the Gmail API enabled in the same Google Cloud project. The browser Client ID fallback only runs on <code>https://</code>, <code>http://localhost</code> or <code>http://127.0.0.1</code> (never <code>file://</code>) and needs the page origin listed under Authorized JavaScript origins.</li><li><strong>OAuth publishing limits:</strong> Testing status allows only listed test users (up to 100). Published but unverified apps that request <code>gmail.send</code> show a warning and are capped at 100 new users; Google verification removes both. A Workspace organization can also restrict third-party app access.</li><li><strong>Scheduled sends</strong> run only while this browser tab stays open and a sender is connected. The included broker keeps users signed in server-side for up to 30 days so sessions survive reloads, but the send queue still needs an open tab because no cron trigger is enabled by default.</li><li><strong>Suppression and unsubscribe</strong> are local to this browser. <code>{{unsubscribe_url}}</code> opens a pre-filled mailto link, and suppressed addresses must be added to the suppression list to be excluded.</li><li><strong>Idempotency:</strong> each batch has a batch ID. The standalone Apps Script snippet deduplicates retries with CacheService. The Gmail REST API has no native idempotency header, so successful recipients are never re-sent by Retry Failed Only.</li><li><strong>Gmail limits:</strong> daily sending quotas and per-minute rate limits depend on your account type. Large inline base64 images inflate email size and may be clipped or rate-limited by clients, so prefer 1 or 2 compact images.</li><li><strong>Clipboard</strong> rich copy and paste depends on browser permissions. If Ctrl+C is blocked, use image DUPLICATE or Export HTML.</li><li><strong>Rich-text toolbar</strong> relies on the browser editing engine. Gmail itself may still adjust unsupported CSS when you paste or send.</li></ul>',
    },
  ];

  /* Standalone Apps Script sender (per-recipient HTML, subject, CacheService idempotency) */
  GM.APPS_SCRIPT_SNIPPET = [
    'function doPost(e) {',
    '  const data = JSON.parse(e.postData.contents);',
    '  const cache = CacheService.getScriptCache();',
    '  const results = [];',
    '  (data.recipients || []).forEach(function (p) {',
    '    try {',
    '      const idemKey = p.idempotencyKey ? "sent:" + p.idempotencyKey : "";',
    '      if (idemKey && cache.get(idemKey)) {',
    '        results.push({ email: p.email, ok: true, duplicate: true });',
    '        return;',
    '      }',
    '      const inlineImages = {};',
    '      let idx = 0;',
    '      const html = String(p.html || data.htmlTemplate || "").replace(',
    '        /src="data:(image\\/[^;]+);base64,([^"]+)"/g,',
    '        function (_, mime, b64) {',
    '          const cid = "inlineImg" + (++idx);',
    '          inlineImages[cid] = Utilities.newBlob(Utilities.base64Decode(b64), mime, cid);',
    '          return \'src="cid:\' + cid + \'"\';',
    '        }',
    '      );',
    '      MailApp.sendEmail({',
    '        to: p.email,',
    '        cc: data.cc || "",',
    '        bcc: data.bcc || "",',
    '        subject: p.subject || data.subject,',
    '        htmlBody: html,',
    '        inlineImages: inlineImages',
    '      });',
    '      if (idemKey) cache.put(idemKey, "1", 21600);',
    '      results.push({ email: p.email, ok: true });',
    '    } catch (err) {',
    '      results.push({ email: p.email, ok: false, error: err.message });',
    '    }',
    '  });',
    '  return ContentService.createTextOutput(JSON.stringify({ ok: true, results: results }))',
    '    .setMimeType(ContentService.MimeType.JSON);',
    '}',
  ].join('\n');
})();
