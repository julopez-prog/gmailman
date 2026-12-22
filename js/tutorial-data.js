/* ============================================================
   G-MAILMAN: TUTORIAL STEPS, MANUAL CONTENT AND SNIPPETS
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  /* 14-step interactive spotlight tutorial */
  GM.TUTOR_STEPS = [
    {
      tab: 'compose',
      target: '#sender-banner',
      title: 'Connect Your Gmail Safely',
      body: 'Tap “Connect My Gmail”. Your Gmail account will not be corrupted or tampered with. This only uses Google’s official sign-in so the app can send your publication emails from your own account for you.',
    },
    {
      tab: 'checker',
      target: '#add-email-card',
      title: 'Add @gmail.com & Other Valid Emails',
      body: 'Type a member’s name and email here. Both @gmail.com and other valid domains are accepted and ready for publication sends. If you type a typo, a one-click “Fix Typo” button appears. Imports can also carry company and role columns for personalization tokens.',
    },
    {
      tab: 'compose',
      details: '#studio-card',
      target: '#studio-card',
      title: 'Design Studio: Layouts, Themed Templates & Blocks',
      body: 'Sections below the workbench stay collapsed until you open them. Open Design Studio to pick from 5 Layouts and 20 themed Templates (filter by Holidays, Seasons, Business or Saved) and choose between Full holiday email styling and Card theme only. Custom Signatures, Blocks & Brand Kit and Personalization & Tokens are collapsed cards right below it.',
    },
    {
      tab: 'compose',
      target: '#composer-card',
      title: 'Edit Like Gmail: Desktop or Phone View',
      body: 'The Message Creator is always open. Use the DESKTOP or PHONE toggle to switch the editor paper and preview between a 600px Gmail desktop width and a 375px phone width. Format text, insert links, buttons, images, Drive files and blocks. Select any image to resize, copy, duplicate, edit alt text, or press Backspace to delete it. INSPECT audits pasted HTML, and DISCARD DRAFT clears everything.',
    },
    {
      tab: 'compose',
      target: '#preview-card',
      title: 'Live Preview: Resolved, Raw, Light & Dark',
      body: 'The Live Email Preview sits beside the editor and updates as you type. Switch Desktop or Phone, compare Resolved preview with Raw tokens, test a Light or Dark wrapper, and open EXPAND for a large desktop reading pane. Buttons and links inside the preview are clickable and open in a new tab. The Quick Actions row links straight back to the editor, test send, Design Studio, tokens and the pre-send check.',
    },
    {
      tab: 'compose',
      target: '#smart-compose-toggle-wrap',
      title: 'Smart Compose Suggestions',
      body: 'Keep Smart Compose on and start typing in the editor. A gray suggestion appears after your words. Press Tab to accept it or keep typing to ignore it. It is perfect for speeding up greetings, reminders and sign-offs.',
    },
    {
      tab: 'compose',
      target: '#send-options-panel',
      details: '#send-options-panel',
      title: 'Cc, Bcc & Confidential Mode',
      body: 'Click “Cc / Bcc” under the subject to copy other recipients on every email. Open Send Options and turn on Confidential Mode to add an expiry notice and an optional passcode reminder, with the expiry also recorded in the email headers.',
    },
    {
      tab: 'compose',
      target: '#schedule-controls',
      details: '#send-options-panel',
      title: 'Schedule Send & Queue Controls',
      body: 'Pick a future date and time in your local timezone, then click “Schedule Send”. The Scheduled Sends section in Review & Deliver opens automatically and lets you pause, resume, reschedule or cancel each job. Keep this browser tab open and Gmail connected when a job is due.',
    },
    {
      tab: 'compose',
      details: '#stepper-card',
      target: '#stepper-card',
      title: 'Send to a Specific Selected Recipient',
      body: 'Open this collapsed section to message one person. Pick their email from the dropdown, or click Send on their table row, and press “Send to Specific Email”. All tokens are resolved with that recipient’s data automatically.',
    },
    {
      tab: 'compose',
      details: '#preflight-card',
      target: '#preflight-card',
      title: 'Pre-Send Check, Test Send, Throttle & Retry',
      body: 'This collapsed section summarises the audience, suppressed addresses, missing names, token warnings and alt-text gaps, and its header badge stays visible while collapsed. Test Send to Self previews a real delivery without marking anyone as Sent. Tune delay, per-domain cap and retries before using Send All Now. Afterwards use Retry Failed Only or download the CSV or JSON report.',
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
      body: 'That’s it. Anytime you need a refresher, open the User Manual tab. It mirrors these steps and adds reference cards for themes, tokens, blocks, delivery and constraints.',
    },
  ];

  /* Full user manual copy (mirrors the 14 tutorial steps) */
  GM.MANUAL_STEPS = [
    {
      title: 'Connect Your Gmail Safely',
      html: 'Head to <strong>Compose &amp; Send</strong> and click <strong>Connect My Gmail</strong>. Your Gmail account will not be corrupted or tampered with. It uses Google’s official sign-in permission so this site can send your publication emails from your own Gmail for you. Prefer no cloud setup? Use Option B: a standalone Google Apps Script Web App URL.',
    },
    {
      title: 'Add @gmail.com & Other Valid Emails',
      html: 'In the <strong>Recipient List</strong> tab, type a member’s name and email under <strong>Add Email Address</strong>. Both <code>@gmail.com</code> and other valid domains are accepted and ready to receive emails. Typos get flagged automatically with a one-click <strong>Fix Typo</strong> button. Imports and CSVs can include optional <strong>Company</strong> and <strong>Role</strong> columns (Name, Email, Company, Role) used by personalization tokens.',
    },
    {
      title: 'Design Studio: Layouts, Themed Templates & Blocks',
      html: 'The Compose tab is organized into three numbered groups: <strong>01 Compose &amp; Preview</strong> (always open), <strong>02 Customize Your Email</strong> and <strong>03 Review &amp; Deliver</strong>. Sections in groups 02 and 03 stay collapsed, and their header badges show live summaries. Open <strong>Design Studio</strong> to pick a structural <strong>Layout</strong> (Hero Banner, Two-Column Updates, Story + Sidebar, Minimal Note, Digest List) or one of <strong>20 themed Templates</strong>: 10 seasonal or holiday designs with their own card backgrounds and 10 business utility designs. Filter them with <strong>All, Holidays, Seasons, Business, Saved</strong>. The <strong>Card theme only / Full holiday email styling</strong> toggle decides whether clicking a seasonal card loads its themed HTML, palette and subject, or keeps the card visual with a neutral email palette. Save your own designs with <strong>Save Current as Template</strong>; the chosen theme is stored too. Each opened section ends with a <strong>Back to Message Creator</strong> link.',
    },
    {
      title: 'Edit Like Gmail: Desktop or Phone View',
      html: 'The <strong>Message Creator</strong> is always open. Use the <strong>DESKTOP / PHONE</strong> toggle to switch the editor paper and preview between a 600px Gmail desktop width and a 375px phone viewport. Format with bold, italics, underline, strikethrough, headings, font family, font size, letter styles, unlimited text and highlight colors, email background color, alignment and lists. Insert links, CTA buttons, images, text-over-image banners, Google Drive files and content blocks. Select an image to <strong>COPY, DUPLICATE, edit ALT text, resize with 8 handles, or press Backspace or Delete to remove it</strong>. Use <strong>INSPECT</strong> to audit alt text and clean Word or Docs bloat, and <strong>DISCARD DRAFT</strong> at the bottom right to permanently discard the current draft.',
    },
    {
      title: 'Live Preview: Resolved, Raw, Light & Dark',
      html: 'The <strong>Live Email Preview</strong> sits beside the editor and updates as you type. Switch <strong>Desktop / Phone</strong>, compare <strong>Resolved</strong> preview with <strong>Raw tokens</strong>, test the email on a <strong>Light / Dark</strong> wrapper, and open <strong>EXPAND</strong> for a large desktop reading pane. Feature badges confirm CONFIDENTIAL, SIGNATURE, images, background, raw tokens or dark wrapper. Buttons and links inside the preview are clickable and open in a new tab. The <strong>Quick Actions and Links</strong> row under the preview jumps straight to Edit Message, Test Send to Self, Design Studio, Signatures, Tokens and Pre-Send Check. The sample recipient dropdown tests personalization before sending.',
    },
    {
      title: 'Smart Compose Suggestions',
      html: 'Keep the <strong>Smart Compose</strong> switch on and start typing in the editor. A gray ghost suggestion appears after your words. Press <strong>Tab</strong> to accept it or keep typing to ignore it. It speeds up greetings, reminders and sign-offs while you stay in control.',
    },
    {
      title: 'Cc, Bcc & Confidential Mode',
      html: 'Click <strong>Cc / Bcc</strong> under the recipient strip to copy other people on every email or hide recipients from each other. Open <strong>Send Options</strong> and turn on <strong>Confidential Mode</strong> to add an expiry notice and an optional passcode reminder. The expiry is also written into the outgoing email headers. Test sends never include Cc or Bcc.',
    },
    {
      title: 'Schedule Send & Queue Controls',
      html: 'In <strong>Send Options, Schedule Send</strong>, pick a future date and time and click <strong>Schedule Send</strong>. The local timezone is shown beside the picker and in the queue. The <strong>Scheduled Sends</strong> section under <strong>03 Review &amp; Deliver</strong> opens automatically when you queue a job, and each job can be <strong>paused, resumed, rescheduled or canceled</strong>. A background check every 20 seconds sends due jobs while Gmail stays connected. Failed recipients are retried up to 3 attempts before the job pauses with the last error shown.',
    },
    {
      title: 'Send to a Specific Selected Recipient',
      html: 'Open <strong>Send to a Specific Selected Recipient</strong> under <strong>03 Review &amp; Deliver</strong> to message one person. Pick their email from the dropdown, or click <strong>Send</strong> on their table row, and click <strong>Send to Specific Email</strong>. Every token is resolved with that recipient’s data. Suppressed addresses are blocked here too.',
    },
    {
      title: 'Pre-Send Check, Test Send, Throttle & Reports',
      html: 'Open <strong>Pre-Send Check</strong> under <strong>03 Review &amp; Deliver</strong> to review the active audience, how many emails will be sent, excluded typos or invalid rows, suppressed addresses, missing-name fallbacks, unknown-token warnings and images without alt text. Its header badge shows the live count even while collapsed. <strong>Test Send to Self</strong> sends one personalized copy to your test address without marking recipients as Sent. Set <strong>delay between emails, per-domain cap per minute and retry count</strong>. Bulk sends run sequentially with per-domain throttling and exponential backoff. After sending, use <strong>Retry Failed Only</strong> to resend just the failures, or download the delivery <strong>CSV or JSON</strong> report with the batch ID.',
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
      html: 'That’s it. Anytime you need a refresher, click <strong>Tutorial</strong> in the top bar or <strong>Launch Interactive Tutorial</strong> here. The spotlight tour mirrors these steps, automatically opens the collapsed section each step points at, and closes it again when moving on. Reference cards below cover themes, tokens, brand kit, delivery and constraints.',
    },
  ];

  /* Additional reference cards rendered after the 14 steps */
  GM.MANUAL_EXTRAS = [
    {
      tag: 'REFERENCE: TEMPLATES',
      title: 'Themed Templates, Filters & Card Styles',
      html: 'Every template card carries its own themed background, badge and readability scrim. Use the filter pills to browse <strong>All</strong>, <strong>Holidays</strong> (Christmas, Halloween, New Year’s Eve, Valentine’s, Lunar New Year, Ramadan and Eid), <strong>Seasons</strong> (Easter and Spring Bloom, Summer Tropical, Autumn and Thanksgiving, Back-to-School) and <strong>Business</strong> utility templates, plus <strong>Saved</strong> for your own designs. The style toggle chooses between <strong>Full holiday email styling</strong> (themed HTML, palette, accent and subject loaded into the composer and preview) and <strong>Card theme only</strong> (cards stay themed while loaded emails use the neutral brand palette). Seasonal palettes tint the email canvas background, and Reset Sample restores the active template. The Design Studio header always shows the active template.',
    },
    {
      tag: 'REFERENCE: TOKENS',
      title: 'Personalization Tokens & Subject Opt-in',
      html: 'Open <strong>Personalization &amp; Tokens</strong> and click a chip to insert it at the editor caret, or type tokens manually. Built-ins: <code>{{name}}</code> (falls back to “Friend”), <code>{{first_name}}</code>, <code>{{last_name}}</code>, <code>{{email}}</code>, <code>{{company}}</code>, <code>{{role}}</code>, <code>{{date}}</code>, <code>{{sender_name}}</code> and <code>{{unsubscribe_url}}</code>. Add <strong>custom tokens</strong> mapped to a campaign value or a recipient field or meta key, with a fallback. Every token accepts an inline fallback: <code>{{company | default:"your team"}}</code>. The linter flags unknown or malformed tokens, the header badge shows the result, and <strong>Replace Missing with Fallback</strong> fixes them. <strong>Subject-line tokens are off by default</strong> so subjects are sent verbatim. Enable the toggle to resolve them safely per recipient.',
    },
    {
      tag: 'REFERENCE: BLOCKS & BRAND',
      title: 'Content Blocks, Brand Kit & Inspect Tools',
      html: 'Use the <strong>+ BLOCK</strong> toolbar popover or the Blocks &amp; Brand Kit card to insert info or warning callouts, dividers, spacers, disclaimers with an unsubscribe link, social and QR rows and speaker cards. The <strong>Brand Kit</strong> stores accent, background and text colors, font, logo, sender name, footer text, unsubscribe email and an optional auto-appended footer. The contrast checker reports AA and AAA ratios. <strong>INSPECT</strong> audits the editor HTML for bloat, risky markup, missing alt text and unknown tokens. <strong>Clean pasted HTML</strong> strips Word and Docs bloat, and broken remote images fall back to a branded placeholder.',
    },
    {
      tag: 'REFERENCE: CONSTRAINTS',
      title: 'Delivery Constraints & Limitations',
      html: '<ul><li><strong>Scheduled sends</strong> run only while this browser tab stays open and a sender is connected. This is a static browser app with no server cron.</li><li><strong>Suppression and unsubscribe</strong> are local to this browser. <code>{{unsubscribe_url}}</code> opens a pre-filled mailto link, and suppressed addresses must be added to the suppression list to be excluded.</li><li><strong>Idempotency:</strong> each batch has a batch ID. The standalone Apps Script snippet deduplicates retries with CacheService. The Gmail REST API has no native idempotency header, so successful recipients are never re-sent by Retry Failed Only.</li><li><strong>Gmail limits:</strong> daily sending quotas and per-minute rate limits depend on your account type. Large inline base64 images inflate email size and may be clipped or rate-limited by clients, so prefer 1 or 2 compact images.</li><li><strong>Clipboard</strong> rich copy and paste depends on browser permissions. If Ctrl+C is blocked, use image DUPLICATE or Export HTML.</li><li><strong>Rich-text toolbar</strong> relies on the browser editing engine. Gmail itself may still adjust unsupported CSS when you paste or send.</li></ul>',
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
