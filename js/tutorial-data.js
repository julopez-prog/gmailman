/* ============================================================
   G-MAILMAN: TUTORIAL STEPS AND MANUAL CONTENT
   Simple mode and Dev Mode use separate spotlight tours.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  /* 11-step tour for the simplified workspace */
  GM.SIMPLE_TUTOR_STEPS = [
    {
      tab: 'compose',
      view: 'compose',
      target: '#sender-banner',
      title: 'Connect Your Gmail',
      body: 'Click Connect My Gmail to send from your own Google account. Before Google opens, a guide shows the unverified-app warning and the two consent screens. Google shows that warning because G-Mailman has not completed Google verification yet. After you approve the Gmail sending permission, you stay signed in on this browser for up to 30 days.',
    },
    {
      tab: 'checker',
      target: '#add-email-card',
      title: 'Add Recipients',
      body: 'Enter an email address. A name is optional; G-Mailman derives one from the address if you leave it blank. Gmail addresses and other valid domains both work. A typo such as @gmial.com is flagged, and Fix Typo corrects it. You can also import a .txt or .csv list.',
    },
    {
      tab: 'compose',
      view: 'layout',
      target: '#layout-choices',
      title: 'Pick a Layout',
      body: 'The Layout tab has 12 structural starts: Hero Banner, Two-Column Updates, Story + Sidebar, Minimal Note, Digest List, Feature Split, Editorial Feature, Event Agenda, Quote Spotlight, Number Highlights, FAQ and Contact, and Formal Letter. Clicking a layout loads it into the Message Creator below and keeps this tab open. The editor and preview update immediately.',
    },
    {
      tab: 'compose',
      view: 'templates',
      target: '#template-cards',
      title: 'Pick a Template',
      body: 'The Templates tab holds 107 designs for events, community work, operations, business updates, holidays, and seasons. Use the filters for Events, Community, Org Ops, Business, Holidays, and Seasons. Click a card to load its subject, HTML, and colors into the editor. You stay on the Templates tab so you can compare designs.',
    },
    {
      tab: 'compose',
      view: 'tokens',
      target: '#tokens-builtin',
      title: 'Insert Built-in Tokens',
      body: 'Click a token chip to insert it at the cursor in the Message Creator. Built-in tokens include {{name}}, {{first_name}}, {{last_name}}, {{email}}, {{company}}, {{role}}, {{date}}, {{sender_name}}, and {{unsubscribe_url}}. Each token is replaced with the recipient data when the email is built. Custom tokens and the token linter are in Dev Mode.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#wysiwyg-toolbar',
      title: 'Write and Format the Email',
      body: 'Type in the Message Creator. The single-row toolbar scrolls sideways and holds bold, italic, underline, strikethrough, headings, a Word-style font picker, an editable pixel size box, text and highlight colors, Stroke (the email frame color), Full BG (colors the entire email background including white areas), icon alignment buttons, bullet and numbered list styles, line and letter spacing, indent and outdent, and a table size grid. When you highlight text, the font, size, colors, alignment, lists and style buttons update to match it. Press Tab to indent and Shift+Tab to outdent. The Editor tab row holds Undo, Redo, Copy for Gmail, Inspect, and Smart Compose. Use Desktop or Phone to check the layout at 600px or 375px. Images can be resized, duplicated, given alt text, or deleted. Use + FILE to attach any file below 25 MB. The file popover has a drag and drop zone near Choose File and a Google Drive or file link field. Paste a Google Drive share link or any https link. Every file block becomes a clickable link: a PDF link preview, file card, button, audio waveform with a play link, or video poster with a play link. Clicking any block or button in Live Preview or sent mail opens that link in a new tab. With no link, the file stays attached and the app preview downloads it. Click a file block in the editor to show resize handles and the OPEN LINK, EDIT and DELETE controls.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#rich-editor',
      title: 'Edit a Link, Button, or Image',
      body: 'Hover a link, button, image, or file card in the editor. A small quoted hint appears beside it: "Ctrl + click to edit". Hold Ctrl and click the item, or use Cmd on a Mac, to open its edit form. On a phone, tap the item once to see "Long press to edit", then press and hold. Links open their text and URL fields. Buttons open label, URL, color, and alignment. Images open file, URL, alt text, size, and alignment. File blocks open their Google Drive or file link, display mode, button text, and replacement file controls. Save to update the item in place.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#preview-card',
      title: 'Check the Live Preview',
      body: 'The Live Email Preview below the editor updates as you type. Switch Desktop or Phone and open Expand for a larger reading pane. Links and buttons in the preview open in a new tab. File link cards, preview panels, buttons, audio waveform triangles and video posters open their saved Google Drive or file link. When a file has no link, clicking the block downloads the attached file in the preview. The attachment download row at the bottom always saves a copy. Stroke adds a colored frame around the email; Full BG colors the entire email background, including white template areas, in the preview and in sent mail. Test Send to Self asks for a destination address and does not mark recipients as Sent.',
    },
    {
      tab: 'drafts',
      target: '#drafts-overview',
      title: 'Save and Open Drafts',
      body: 'The Drafts tab sits between Compose and Delivery. The composer footer shows the estimated draft size in MB beside SAVE DRAFT. SAVE DRAFT asks whether to create a new draft or update a saved draft before saving the current message, then switches to this tab. Each card shows the draft size, subject, update time and attachment count. Click OPEN DRAFT to resume editing, or use RENAME and DELETE to manage the list. Saved drafts stay in this browser until you delete them.',
    },
    {
      tab: 'delivery',
      view: 'progress',
      target: '#simple-send-card',
      title: 'Choose Who Gets the Email and Send',
      body: 'Open Delivery to pick the audience: all valid recipients, pending recipients only, or selected recipients only. Tick recipients in the Recipients tab first if you choose selected. Send Now asks for confirmation and opens this progress log, where you can retry failed addresses and download a CSV or JSON report.',
    },
    {
      tab: 'delivery',
      view: 'progress',
      target: '#dev-mode-btn',
      title: 'Dev Mode Has the Extra Tools',
      body: 'Dev Mode is in the top bar. It adds Editor draft export and import, Signature, Blocks, Brand, custom tokens, saved templates, template theme controls, Cc and Bcc, Confidential Mode, Schedule Send, preflight checks, throttle settings, the schedule queue, the User Manual, and the full 16-step tour.',
    },
  ];

  /* 16-step tour for Dev Mode */
  GM.TUTOR_STEPS = [
    {
      tab: 'compose',
      view: 'compose',
      target: '#sender-banner',
      title: 'Connect Your Gmail',
      body: 'Click Connect My Gmail. A guide first shows the three Google screens: the unverified-app warning, Continue on the account screen, and the checkbox for Send email on your behalf. Google shows the warning because G-Mailman has not completed Google verification. After you approve the gmail.send permission, the OAuth broker keeps your session in an HttpOnly cookie for up to 30 days. Google tokens stay on the server.',
    },
    {
      tab: 'checker',
      target: '#add-email-card',
      title: 'Add Recipients',
      body: 'Enter a name and an email address. A name is optional in the simple workspace; this Dev Mode row lists the full validation fields. Gmail addresses and other valid domains are accepted. Likely typos get a Fix Typo button. Imports can carry optional Company and Role columns for tokens.',
    },
    {
      tab: 'compose',
      view: 'templates',
      target: '#template-cards',
      title: 'Layout and Templates',
      body: 'The tabs above the Message Creator open tools without replacing the editor. Layout has 12 structural starts. Templates has 107 designs with filters for Events, Community, Org Ops, Business, Holidays, Seasons, and Saved. The style toggle chooses between the full themed email and a neutral palette. The ribbon also holds Signature, Blocks, Brand, and Tokens.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#composer-card',
      title: 'Edit Like Gmail',
      body: 'The Message Creator stays open beside the live preview. Desktop and Phone switch the editor and preview between 600px and 375px. The single-row toolbar scrolls sideways and holds text styles, a large Word-style font list, an editable pixel size box, colors, Stroke frame color, Full BG, icon alignment, bullet and numbered list styles, line spacing, letter spacing, indentation, and tables. Toolbar controls update to match highlighted text. Press Tab to indent and Shift+Tab to outdent. Dev Mode adds letter and case styles, text-over-image banners, Drive files, blocks, dividers, spacers, the {{name}} token, and your signature. Use + FILE for any file below 25 MB, drop a file on the drop zone near Choose File, and paste a Google Drive or any https file link. File blocks are clickable links: PDF and document preview cards, file cards, buttons, audio waveform links, and video poster links. Select a file block to resize it with eight handles or delete it from the overlay action bar. Every real file stays attached as Gmail MIME; when a link is missing, the app preview downloads the attached file. Select an image to resize it with eight handles, copy it, duplicate it, edit its alt text, or delete it. The footer shows the estimated draft size in MB. SAVE DRAFT opens a dialog to create a new draft or update a saved draft, then switches to the Drafts tab.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#rich-editor',
      title: 'Edit a Link, Button, or Image',
      body: 'Hover a link, button, image, or file card in the editor. A small label appears beside it: "Ctrl + click to edit". Hold Ctrl and click, or use Cmd on a Mac, to open its edit form. On a phone, tap once to see "Long press to edit", then press and hold. Links open text and URL. Buttons open label, URL, color, and alignment. Images open file, URL, alt text, size, and alignment. File blocks open their Google Drive or file link, display mode, button text, and replacement file. Save to update the item in place.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#preview-card',
      title: 'Live Preview Options',
      body: 'The Live Email Preview sits below the editor on Compose and Delivery and updates as you type. Switch Desktop or Phone, compare Resolved and Raw tokens, test a Light or Dark wrapper, and open Expand for a large reading pane. Buttons and links in the preview open in a new tab. File link cards, preview panels, buttons, audio waveform triangles and video posters open their saved Drive or file link. With no link, clicking the file block downloads the attached file in the preview, and download rows always save the attachment. Stroke adds a colored frame around the email, and Full BG colors the whole email background including white areas. The Actions row jumps to Edit Message, Test Send to Self, Templates, Signature, Tokens, or Preflight.',
    },
    {
      tab: 'drafts',
      target: '#drafts-overview',
      title: 'Saved Drafts and Backups',
      body: 'The Drafts tab sits between Compose and Delivery and keeps messages you save for later. The composer footer shows the estimated draft size in MB. SAVE DRAFT opens a dialog that asks whether to create a new draft or update one already saved before the current message is written. After saving, the app switches here and highlights the active card. Open, rename or delete drafts from this list, or use SAVE CURRENT MESSAGE to update a draft from this tab. Saved drafts use browser storage, so export a draft JSON in Dev Mode for a backup.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#smart-compose-toggle-wrap',
      title: 'Smart Compose',
      body: 'With Smart Compose on, start typing in the editor. A gray suggestion appears after your words. Press Tab to accept it, or keep typing to ignore it. The toggle is in the Editor tab row.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#send-options-panel',
      details: '#send-options-panel',
      title: 'Cc, Bcc, and Confidential Mode',
      body: 'Click Cc / Bcc under the recipient row to copy or blind-copy other addresses. Open Send Options below the editor and turn on Confidential Mode to add an expiry notice and an optional passcode reminder. The expiry also goes into the outgoing email headers. Test sends never include Cc or Bcc.',
    },
    {
      tab: 'compose',
      view: 'compose',
      target: '#schedule-controls',
      details: '#send-options-panel',
      title: 'Schedule Send and Queue Controls',
      body: 'In Send Options, pick a future date and local time, then click Schedule Send. The Delivery tab opens on Schedule, where each job can be paused, resumed, rescheduled, or canceled. Keep this browser tab open and a Gmail account connected when the job is due. Failed jobs retry up to three times before they pause.',
    },
    {
      tab: 'delivery',
      view: 'recipient',
      target: '#stepper-card',
      title: 'Send to One Recipient',
      body: 'Open Delivery, then Recipient. Pick an address from the dropdown and click Send to Specific Email. Tokens resolve with that recipient data. You can also click Send on a row in the Recipient List. Suppressed addresses are blocked here as well.',
    },
    {
      tab: 'delivery',
      view: 'preflight',
      target: '#preflight-card',
      title: 'Preflight, Test Send, Throttle, and Retry',
      body: 'Open Delivery, then Preflight. Review the audience, excluded invalid rows, suppressed addresses, missing names, token warnings, and images without alt text. Test Send to Self sends one copy without marking anyone as Sent. Set delay, per-domain cap, and retry count before Send All Now. Each send switches to Progress with the live log, Retry Failed Only, and CSV or JSON reports.',
    },
    {
      tab: 'checker',
      target: '#export-actions-group',
      title: 'Export the List',
      body: 'Click Export .TXT (Name and Email) or Export .TXT (Emails Only) to save the list on your computer. You can import the file again later.',
    },
    {
      tab: 'checker',
      target: '#open-import-modal-btn',
      title: 'Import a List',
      body: 'Click + Import .TXT to upload a .txt or .csv file or paste lines. Choose Add to existing list to skip duplicates, or Replace current list to start from the imported rows. Optional third and fourth columns fill Company and Role.',
    },
    {
      tab: 'checker',
      target: '#stats-grid',
      title: 'Dashboard Counters',
      body: 'These five counters update as you work: Total Emails, @gmail.com, Other Domains, Typos or Flagged, and Marked Sent.',
    },
    {
      tab: 'manual',
      target: '#nav-tab-manual',
      title: 'User Manual',
      body: 'Open the User Manual tab for these 16 steps plus reference cards on OAuth, publishing, templates, tokens, blocks, brand tools, drafts, and delivery limits.',
    },
  ];

  /* Full user manual copy for Dev Mode */
  GM.MANUAL_STEPS = [
    {
      title: 'Connect Your Gmail',
      html: 'Open <strong>Compose</strong> and click <strong>Connect My Gmail</strong>. G-Mailman requests two Google permissions: the email address of the account you choose, and <code>gmail.send</code> to send messages from that account. If the included Cloudflare Pages OAuth broker is deployed, the session stays in an <code>HttpOnly</code> cookie for up to 30 days and Google tokens stay on the server. Without the broker, the browser Client ID path keeps an access token in memory for about one hour. Before Google opens, a guide shows the three Google screens: the unverified-app warning, the account Continue button, and the checkbox for <em>Send email on your behalf</em>. Tick that checkbox, press Continue, and G-Mailman connects. The permission does not allow reading, searching, or deleting Gmail messages.',
    },
    {
      title: 'Add Recipients',
      html: 'In the <strong>Recipients</strong> tab, enter a name and email address under <strong>Add a recipient</strong>. The name is optional in the simple workspace. Gmail addresses and other valid domains are accepted. Likely typos get a <strong>Fix Typo</strong> button. Imports can include optional <strong>Company</strong> and <strong>Role</strong> columns in this order: Name, Email, Company, Role.',
    },
    {
      title: 'Layout and Templates',
      html: 'The Compose view has a row of tabs above the Message Creator. In the simple workspace it shows <strong>Editor, Layout, Templates, Tokens</strong>. Dev Mode adds <strong>Signature, Blocks, Brand</strong> and a wider Editor ribbon. <strong>Layout</strong> has 12 starting structures: Hero Banner, Two-Column Updates, Story + Sidebar, Minimal Note, Digest List, Feature Split, Editorial Feature, Event Agenda, Quote Spotlight, Number Highlights, FAQ and Contact, and Formal Letter. <strong>Templates</strong> has 107 designs with filters for Events, Community, Org Ops, Business, Holidays, Seasons, and Saved in Dev Mode. The theme toggle in Dev Mode chooses whether a seasonal card loads its full themed HTML and palette or keeps a neutral palette. Clicking a layout or template loads it into the editor and keeps the current tab open.',
    },
    {
      title: 'Edit the Email',
      html: 'The <strong>Desktop / Phone</strong> toggle switches the editor and preview between a 600px Gmail width and a 375px phone width. The single-row toolbar scrolls sideways when needed and keeps its menus fixed in the window. Simple mode includes bold, italic, underline, strikethrough, headings, a Word-style font family list with more than 100 fonts, an editable pixel size box with 16 presets, text color, highlight color, <strong>Stroke</strong> (the outer frame color around the email), <strong>Full BG</strong> (which paints the entire email background, including white template areas, in the editor, preview and sent mail), icon alignment buttons, bullet and numbered list style menus, line spacing, letter spacing, indent and outdent, and a table size grid with an optional header row. When you highlight text, the toolbar updates its font family, font size, colors, alignment, list buttons and style buttons to match the highlighted text. Press <strong>Tab</strong> to indent and <strong>Shift+Tab</strong> to outdent. Dev Mode adds letter and case styles, text-over-image banners, Google Drive files, content blocks, dividers, spacers, the name token, and signatures. Use <strong>+ FILE</strong> to attach any file type below 25 MB. The popover includes a dashed drop zone near <strong>Choose File</strong> for dragging a file in, plus a <strong>Google Drive or File Link</strong> field. Paste a Google Drive share link or any https link. Choose <strong>PDF link preview</strong>, <strong>Linked file preview</strong>, <strong>File card (link)</strong>, <strong>Button (link)</strong>, <strong>Audio link (waveform)</strong>, or <strong>Video link (poster)</strong> according to the file type. Every file block is a clickable link when a link is set: the preview card and OPEN FILE pill, the file card, the button, the audio play triangle, and the video poster all open the shared link in a new tab. With no link, the file remains attached and the app preview downloads it. Click any file block in the editor to show the eight resize handles and the OPEN LINK, EDIT and DELETE controls. The editor shows the estimated size in MB and warns that Gmail requires each file to stay below 25 MB. Real attachments still travel as MIME attachments below the 25 MB limit, and Gmail keeps link anchors intact while stripping embedded iframes, audio tags, and video tags. The composer footer shows the estimated draft size, counting the message, inline images and attachments. <strong>SAVE DRAFT</strong> opens a dialog that asks whether to create a new draft or update an existing saved draft before saving. Saved drafts appear on the <strong>Drafts</strong> tab, where you can open, rename or delete them. Select an image to copy it, duplicate it, resize it with eight handles, edit its alt text, or delete it. Use <strong>INSPECT</strong> in Dev Mode to check HTML and clean pasted Word or Docs markup. <strong>DISCARD DRAFT</strong> clears the message, subject, Cc/Bcc, attachments, and send options.',
    },
    {
      title: 'Save and Open Drafts',
      html: 'Open the <strong>Drafts</strong> tab between Compose and Delivery to see saved messages. The composer footer shows the estimated draft size in MB. In the Message Creator or on the Drafts tab, click <strong>SAVE DRAFT</strong> or <strong>SAVE CURRENT MESSAGE</strong>. A dialog asks whether to create a <strong>new draft</strong> or <strong>update an existing saved draft</strong> before the current message is stored. After saving, the app switches to <strong>Drafts</strong> and highlights the active card. Each card shows size, subject, text preview, update time and attachments, with buttons to open, rename or delete the draft. Saved drafts use this browser\'s storage and are listed in the reference cards below.',
    },
    {
      title: 'Edit a Link, Button, or Image in Place',
      html: 'Hover a link, button, image, or attachment block in the editor. A small label appears beside it: <code>"Ctrl + click to edit"</code>. Hold <strong>Ctrl</strong> and click the item, or use <strong>Cmd</strong> on a Mac, to open its edit form. On a phone, tap the item once to see <code>"Long press to edit"</code>, then press and hold. Links open their text and URL fields. Buttons open label, URL, color, and alignment. Images open file, URL, alt text, size, and alignment. File blocks open the Google Drive or file link, display mode, button text, and replacement file controls. Press the save button in the form to update the item in place. <strong>Cancel</strong> leaves it unchanged.',
    },
    {
      title: 'Live Email Preview',
      html: 'The <strong>Live Email Preview</strong> sits below the editor and updates as you type. Use <strong>Desktop / Phone</strong> to check both widths. In Dev Mode, compare <strong>Resolved</strong> and <strong>Raw</strong> tokens, switch the wrapper between <strong>Light</strong> and <strong>Dark</strong>, and pick a sample recipient. <strong>EXPAND</strong> opens a larger reading pane. Links and buttons in the preview open in a new tab. Click a file button, file card, download row, or the attachment tray <strong>DOWNLOAD</strong> button to save a file. File link cards, preview panels, buttons, audio waveform triangles and video posters open their saved Google Drive or file link in a new tab. With no link, clicking a file block downloads the attached file in the preview. <strong>Stroke</strong> shows a colored frame around the email, and <strong>Full BG</strong> colors the whole email background including white areas in the preview and in sent mail. In simple mode the preview toolbar has Desktop, Phone, and Expand; its Actions row has Edit Message and Test Send to Self.',
    },
    {
      title: 'Smart Compose',
      html: 'Smart Compose is available in both modes. Keep it on and type in the editor. When a phrase matches the suggestion list, a gray ghost suggestion appears. Press <strong>Tab</strong> to accept it or keep typing to ignore it. The switch is in the Editor tab row.',
    },
    {
      title: 'Cc, Bcc, and Confidential Mode',
      html: 'In Dev Mode, click <strong>Cc / Bcc</strong> under the recipient row to add copied or blind-copied addresses. Expand <strong>Send Options</strong> below the editor and turn on <strong>Confidential Mode</strong> to add an expiry notice and an optional passcode reminder. The expiry is also included in the outgoing email headers. Test sends omit Cc and Bcc.',
    },
    {
      title: 'Schedule Send and Queue Controls',
      html: 'In Dev Mode, open <strong>Editor, Send Options</strong> and use <strong>Schedule Send</strong> to pick a future date and local time. Queuing a job switches to <strong>Delivery, Schedule</strong>, where each job can be paused, resumed, rescheduled, or canceled. A check every 20 seconds sends due jobs while this tab stays open and a Gmail account is connected. Failed recipients retry up to three times before the job pauses with the last error shown.',
    },
    {
      title: 'Send to One Recipient',
      html: 'Open <strong>Delivery</strong>, then the <strong>Recipient</strong> tab. Pick an address from the dropdown and click <strong>Send to Specific Email</strong>. Tokens resolve with that recipient data. Suppressed addresses are blocked here as well. In the Recipient List, the row Send button sends one email after confirmation in simple mode and is disabled for invalid or suppressed rows.',
    },
    {
      title: 'Preflight, Test Send, Throttle, and Reports',
      html: 'Open <strong>Delivery</strong>, then <strong>Preflight</strong> in Dev Mode. Review the active audience, send count, excluded invalid rows, suppressed addresses, missing-name fallbacks, token warnings, and images without alt text. <strong>Test Send to Self</strong> sends one personalized copy without marking recipients as Sent. Set delay between emails, per-domain cap per minute, and retry count. Sends run one at a time through the Gmail API with your chosen delay and retry backoff. Each send switches to <strong>Progress</strong> with the live log, <strong>Retry Failed Only</strong>, and CSV or JSON reports. If the Gmail session expires mid-batch, the remaining recipients are marked Not sent so you can reconnect and retry only those rows.',
    },
    {
      title: 'Export the List',
      html: 'On the <strong>Recipient List</strong> tab in Dev Mode, click <strong>Export .TXT (Name &amp; Email)</strong> or <strong>Export .TXT (Emails Only)</strong> to save a text file of the list. You can share it or import it again later.',
    },
    {
      title: 'Import a List',
      html: 'Click <strong>Import List</strong> to upload a <code>.txt</code> or <code>.csv</code> file or paste lines. Choose <strong>Add to existing list</strong> to skip duplicates, or <strong>Remove all existing emails first</strong> to replace the list. Quoted CSV fields are supported. Optional third and fourth columns fill Company and Role:',
      sampleTxt: 'Alex Morgan | alex.morgan@gmail.com | Northstar Studio | Communications Lead\n"Doe, Jamie", jamie@northstudio.co, Northstar Studio, Designer\nsomeone@gmail.com',
    },
    {
      title: 'Dashboard Counters in Dev Mode',
      html: 'The counters on the <strong>Recipient List</strong> tab show Total Emails, <code>@gmail.com</code>, Other Domains, Typos or Flagged, and Marked Sent. They update when you add, fix, remove, or send.',
    },
    {
      title: 'Replay the Tutorial and Open the Manual',
      html: 'Click <strong>Tutorial</strong> in the top bar to open the tour for the current mode: 11 steps in simple mode, 16 steps in Dev Mode. Each step switches to the tab it describes and opens Send Options when needed. The <strong>User Manual</strong> tab is visible in Dev Mode and lists these steps plus the reference cards below.',
    },
  ];

  /* Reference cards shown in the User Manual after the 16 steps */
  GM.MANUAL_EXTRAS = [
    {
      tag: 'REFERENCE: SECURE SIGN-IN',
      title: 'Server-Side OAuth Broker',
      html: '<p>The <code>functions/</code> folder contains a Cloudflare Pages OAuth broker. It replaces the one-hour browser popup token with an <code>HttpOnly</code> session cookie.</p><ul><li><strong>How it works:</strong> clicking <strong>Sign in with Google</strong> opens the in-app guide, then redirects to Google with PKCE and a one-time state value. Google returns an authorization code to <code>/auth/google/callback</code>. The broker exchanges the code with the client secret, encrypts the refresh token with AES-GCM, and stores it in the <code>SESSIONS</code> KV namespace. The browser receives only the session cookie.</li><li><strong>What users see:</strong> one redirect sign-in, then the session survives reloads and return visits for up to 30 days. Sends go through <code>/api/send</code>, where the broker refreshes the access token and retries once on a 401.</li><li><strong>Site setup:</strong> deploy the site and <code>functions/</code> to Cloudflare Pages, bind a KV namespace as <code>SESSIONS</code>, set <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>, and <code>SESSION_SECRET</code>, then set <code>oauthBrokerUrl: \'same-origin\'</code> in <code>js/deploy-config.js</code>. The <strong>CHECK BROKER</strong> button reports missing settings and the exact redirect URI. Full steps are in <code>docs/BACKEND_SETUP.md</code>.</li><li><strong>Security:</strong> tokens stay on the server. Cookies are <code>HttpOnly</code>, <code>Secure</code>, and <code>SameSite</code> protected. Refresh tokens are encrypted at rest. State-changing requests check the <code>Origin</code> header. Signing out revokes the Google grant and deletes the session.</li></ul>',
    },
    {
      tag: 'REFERENCE: GOOGLE OAUTH',
      title: 'Publishing the OAuth App and the Unverified Warning',
      html: '<p>Google shows <strong>Google hasn\'t verified this app</strong> until the OAuth app passes Google verification. The app is owned by <code>redja9210@gmail.com</code>. The warning is normal while verification is pending.</p><ul><li><strong>Testing status:</strong> only Gmail addresses added as test users can sign in, up to 100 users. Other accounts see <em>Access blocked</em> or <code>access_denied</code>.</li><li><strong>In production:</strong> open <em>Google Auth Platform &gt; Audience</em>, keep User type <strong>External</strong>, and click <strong>Publish app</strong>. Any Google account can then sign in, up to 100 new users while the app is unverified. Google verification removes the warning and the 100-user cap.</li><li><strong>Verification:</strong> submit the app for Google verification for the sensitive <code>gmail.send</code> scope. The review needs a scope justification, a video of the sign-in and send flow, and the privacy policy URL.</li><li><strong>Exact URLs:</strong> add the broker callback <code>https://YOUR-SITE/auth/google/callback</code> as an Authorized redirect URI. For the browser Client ID path, add the exact origin under Authorized JavaScript origins. Scheme, host, and port must match; a trailing slash or a different port is a different origin.</li><li><strong>Required Gmail setting:</strong> enable the Gmail API in the same Google Cloud project as the OAuth client.</li></ul>',
    },
    {
      tag: 'REFERENCE: TEMPLATES',
      title: 'Templates, Filters, and Card Styles',
      html: 'Each template card has a themed background, badge, and readability overlay. Use the filter pills in <strong>Templates</strong> to browse <strong>All</strong>, <strong>Events</strong> (15 designs from save-the-date cards to load-in instructions and photo galleries), <strong>Community</strong> (15 designs for welcomes, spotlights, cohorts, votes, mutual aid and town halls), <strong>Org Ops</strong> (15 designs for board packets, governance, policy, security, audits and new hires), <strong>Business</strong> (30 designs including product updates, release notes, billing, shipping and lifecycle mail), <strong>Holidays</strong> (18 designs including Christmas, Halloween, New Year\'s Eve, Valentine\'s Day, Lunar New Year, Ramadan and Eid, Diwali, Hanukkah, Mid-Autumn, Holi, Songkran, Oktoberfest, Dia de los Muertos, St. Patrick\'s Day, International Women\'s Day, Pride Month, Remembrance Day and Boxing Day), and <strong>Seasons</strong> (14 designs covering Easter, Summer, Autumn, Back-to-School, Graduation, Earth Day, monsoon and heatwave advisories, spring kickoff, hybrid reset, anniversaries and office moves). Dev Mode adds <strong>Saved</strong> for custom templates. The style toggle in Dev Mode chooses between <strong>Full holiday email styling</strong>, which loads the themed HTML, palette, and subject, and <strong>Card theme only</strong>, which keeps the card themed and loads a neutral palette. <strong>Reset Sample</strong> restores the active template. In simple mode the Templates tab shows the built-in designs and filters without custom templates or theme controls.',
    },
    {
      tag: 'REFERENCE: TOKENS',
      title: 'Personalization Tokens',
      html: 'Open the <strong>Tokens</strong> tab and click a chip to insert it at the editor cursor, or type a token manually. Built-in tokens: <code>{{name}}</code> (falls back to Friend), <code>{{first_name}}</code>, <code>{{last_name}}</code>, <code>{{email}}</code>, <code>{{company}}</code>, <code>{{role}}</code>, <code>{{date}}</code>, <code>{{sender_name}}</code>, and <code>{{unsubscribe_url}}</code>. Simple mode shows these built-in tokens only. Dev Mode adds custom tokens mapped to a campaign value or recipient field, an inline fallback such as <code>{{company | default:"your team"}}</code>, a token linter, and <strong>Replace Missing with Fallback</strong>. Subject-line tokens are off by default, so subjects are sent as typed unless you turn the setting on in Dev Mode.',
    },
    {
      tag: 'REFERENCE: BLOCKS AND BRAND',
      title: 'Content Blocks, Brand Kit, and Inspect Tools',
      html: 'In Dev Mode, use <strong>+ BLOCK</strong> or the <strong>Blocks</strong> tab to insert info and warning callouts, dividers, spacers, disclaimers with an unsubscribe link, social and QR rows, and speaker cards. The <strong>Brand</strong> tab stores accent, background, and text colors, font, logo, sender name, footer text, unsubscribe email, and an optional auto-appended footer. Its contrast checker reports AA and AAA results. <strong>INSPECT</strong> checks the editor HTML for excess markup, risky tags, missing alt text, and unknown tokens. <strong>Clean pasted HTML</strong> removes Word and Docs formatting, and broken remote images fall back to a placeholder.',
    },
    {
      tag: 'REFERENCE: DRAFTS AND BACKUP',
      title: 'Saved Drafts, Sizes, and Browser Storage',
      html: '<p>The composer footer shows an estimated draft size in MB, counting the message text, inline images and attachments. Click <strong>SAVE DRAFT</strong> next to <strong>DISCARD DRAFT</strong> to open the save dialog before anything is written.</p><ul><li><strong>New or existing:</strong> the dialog asks whether to create a new draft or update a saved draft. New draft asks for a name. Update a saved draft shows a dropdown of saved entries and replaces the selected one with the current message. If you already opened a saved draft, the dialog starts on update for that draft.</li><li><strong>Drafts tab:</strong> after saving, the app switches to the <strong>Drafts</strong> tab between Compose and Delivery. Each card shows the draft name, subject, text preview, last update time, attachment count and estimated MB. From there you can open, rename or delete a draft. Opening a draft restores the subject, message, Cc/Bcc, background, template and attachments.</li><li><strong>Storage limits:</strong> saved drafts use this browser\'s localStorage, which is small and local to this browser profile. Drafts with large attachments can exceed the quota. If saving fails, remove a large attachment, delete an old draft, or export the draft as JSON in Dev Mode before trying again.</li><li><strong>Session draft vs saved draft:</strong> the current message is kept in session storage across a same-tab Google sign-in redirect. A saved draft stays on the Drafts tab until you delete it. <strong>DISCARD DRAFT</strong> clears the editor and Cc/Bcc but does not delete saved drafts.</li></ul>',
    },
    {
      tag: 'REFERENCE: LIMITS',
      title: 'Delivery Limits and Behavior',
      html: '<ul><li><strong>Google sign-in:</strong> the OAuth broker needs the exact callback URL registered on a Web application OAuth client and the Gmail API enabled in the same Google Cloud project. The browser Client ID path runs only on <code>https://</code>, <code>http://localhost</code>, or <code>http://127.0.0.1</code>, never <code>file://</code>, and needs the page origin listed under Authorized JavaScript origins.</li><li><strong>OAuth publishing limits:</strong> Testing status allows only listed test users, up to 100. Published but unverified apps that request <code>gmail.send</code> show the warning and are capped at 100 new users. Google verification removes both limits. A Google Workspace organization can also restrict third-party app access.</li><li><strong>Scheduled sends:</strong> jobs run only while this browser tab stays open and a Gmail account is connected. The broker keeps the session alive for up to 30 days, but the queue still runs in the page.</li><li><strong>Suppression and unsubscribe:</strong> the suppression list is stored in this browser. <code>{{unsubscribe_url}}</code> creates a pre-filled mailto link. Suppressed addresses must be added to the exclusion list to be skipped.</li><li><strong>Retries:</strong> each batch has a batch ID. Successful recipients are recorded and are never sent again by Retry Failed Only. Gmail\'s REST API has no idempotency header, so a network timeout after Gmail accepts a message can still produce a duplicate if you retry that row.</li><li><strong>Attachments:</strong> each file must be below 25 MB and the combined attachment size must stay below 25 MB. Files go out as regular MIME attachments. File blocks in the body are link cards or buttons that open the Google Drive or https link you paste; without a link they stay static and the recipient uses the attachment tray.</li><li><strong>Files and links:</strong> each attached file must be below 25 MB and the combined attachment size must stay below 25 MB. Files go out as regular MIME attachments. For the body link, paste a Google Drive share link (set sharing so recipients can open it) or any https link for Dropbox, OneDrive, a website, or another file host. Gmail preserves ordinary links and anchor tags in delivered mail, so the file preview card, OPEN FILE pill, file card, button, audio waveform play triangle and video poster open that link in a new tab. Automatic upload to Google Drive is not built in because this app requests only the Gmail send permission and no Drive permission. When a file has no link, the block stays non-interactive in sent Gmail and the recipient uses the real attachment in the attachment tray; the app preview downloads the attached bytes on click. Gmail strips iframes, audio tags, video tags, scripts, and most embedded players, so the audio waveform and video poster are styled link cards, not live media players. Base64 bytes stay in the attachment store, never in the editor HTML.</li><li><strong>Gmail limits:</strong> daily send quotas and per-minute limits depend on the account type. Large inline base64 images increase message size and may be clipped or rate-limited, so keep embedded images compact.</li><li><strong>Clipboard:</strong> rich copy and paste depends on browser permissions. If Ctrl+C is blocked, use image Duplicate or Export HTML.</li><li><strong>Editor behavior:</strong> the formatting toolbar uses the browser editing engine. Gmail may adjust some CSS when you paste or send.</li></ul>',
    },
  ];
})();
