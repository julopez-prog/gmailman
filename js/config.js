/* ============================================================
   G-MAILMAN - CONFIGURATION & STATIC DATA
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  GM.APP_NAME = 'G-Mailman';
  GM.FALLBACK_NAME = 'Friend';

  /* Deployment-level sender configuration (js/deploy-config.js may override these) */
  const rawDeploy = (window.GM_DEPLOY_CONFIG && typeof window.GM_DEPLOY_CONFIG === 'object') ? window.GM_DEPLOY_CONFIG : {};
  const cleanClientId = (value) => String(value || '').trim();
  const cleanScriptUrl = (value) => String(value || '').trim().replace(/\/+$/, '');
  const cleanBrokerUrl = (value) => {
    const raw = String(value || '').trim();
    if (raw === '/' || raw === 'same-origin' || raw === 'same-origin/') return raw.startsWith('/') ? '/' : 'same-origin';
    return raw.replace(/\/+$/, '');
  };
  GM.DEPLOY_CONFIG = {
    oauthBrokerUrl: cleanBrokerUrl(rawDeploy.oauthBrokerUrl),
    oauthClientId: cleanClientId(rawDeploy.oauthClientId),
    appsScriptUrl: cleanScriptUrl(rawDeploy.appsScriptUrl),
    allowUserOverride: rawDeploy.allowUserOverride !== false,
    label: String(rawDeploy.label || 'G-Mailman Shared Sender').trim() || 'G-Mailman Shared Sender',
  };

  /* Kept for compatibility: empty unless the site owner set a shared Client ID */
  GM.DEFAULT_OAUTH_CLIENT_ID = GM.DEPLOY_CONFIG.oauthClientId;

  GM.OAUTH_SCOPE = 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email';
  GM.OAUTH_TOKEN_LIFETIME_MS = 3600 * 1000;
  GM.OAUTH_REFRESH_WINDOW_MS = 5 * 60 * 1000;

  /* Official Google pages used by the Connect dialog wizard */
  GM.GOOGLE_LINKS = {
    credentials: 'https://console.cloud.google.com/apis/credentials',
    audience: 'https://console.cloud.google.com/auth/audience',
    gmailApi: 'https://console.cloud.google.com/apis/library/gmail.googleapis.com',
    clients: 'https://console.cloud.google.com/auth/clients',
  };

  GM.STORAGE_KEYS = {
    DB: 'gmailman_db_v1',
    OAUTH_CLIENT_ID: 'gmailman_oauth_client_id_v1',
    AUTO_SENDER_URL: 'gmailman_auto_sender_url_v1',
    SHARED_SCRIPT_OFF: 'gmailman_shared_script_off_v1',
    SIGNATURE: 'gmailman_signature_v1',
    SCHEDULED: 'gmailman_scheduled_v1',
    CUSTOM_TEMPLATES: 'gmailman_custom_templates_v1',
    PREFS: 'gmailman_prefs_v1',
    BRAND_KIT: 'gmailman_brandkit_v1',
    CUSTOM_TOKENS: 'gmailman_tokens_v1',
    SUPPRESSED: 'gmailman_suppressed_v1',
    DELIVERY_LOG: 'gmailman_delivery_log_v1',
    PENDING_RETRY: 'gmailman_pending_retry_v1',
    SESSION_DRAFT: 'gmailman_session_draft_v1',
    DEV_MODE: 'gmailman_dev_mode_v1',
  };

  /* Default signature - intentionally blank & generic */
  GM.DEFAULT_SIGNATURE = {
    name: '',
    role: '',
    org: '',
    email: '',
    phone: '',
    linkLabel: 'Website',
    linkUrl: '',
    logoUrl: '',
    accent: '#CA3535',
    customHtml: '',
  };

  /* Default brand kit used by blocks, footer, CTA accent & contrast checker */
  GM.DEFAULT_BRAND_KIT = {
    accent: '#CA3535',
    bg: '#ffffff',
    ink: '#171717',
    muted: '#525252',
    font: 'Arial, Helvetica, sans-serif',
    logoUrl: '',
    senderName: '',
    footerText: 'You are receiving this email because you are on our mailing list.',
    unsubscribeEmail: 'unsubscribe@example.com',
    appendFooter: false,
  };

  /* Default throttling / retry settings for bulk delivery */
  GM.DEFAULT_THROTTLE = {
    delayMs: 600,
    domainCap: 20,
    retries: 2,
  };

  /* Template category labels used by filter pills */
  GM.TEMPLATE_CATEGORIES = {
    all: 'All',
    holidays: 'Holidays',
    seasons: 'Seasons',
    business: 'Business',
    saved: 'Saved',
  };

  /* Phrase bank powering the Smart Compose suggestion engine */
  GM.SMART_COMPOSE_PHRASES = [
    'See you there!',
    'We hope to see you there!',
    'Thank you so much for your support!',
    'Thank you for your time and participation.',
    'Thank you for your continued support.',
    'Please do not hesitate to reach out if you have any questions.',
    'Please accomplish the form on or before the deadline.',
    'Please let us know if you need anything else.',
    'For more information, please visit our website.',
    'Mark your calendars and register early to secure your slot.',
    'Register now at the link below.',
    'RSVP now at the link below.',
    'Best regards,',
    'Warm regards,',
    'Kind regards,',
    'We look forward to seeing you there.',
    'We look forward to hearing from you.',
    'We are excited to share this with you.',
    'Congratulations to everyone involved!',
    'Stay tuned for more updates and announcements.',
    'This event is open to all interested participants.',
    'If you have any questions, feel free to reply to this email.',
    'If you have any concerns, feel free to reach out to our team.',
    'Don\'t forget to complete the form before the deadline.',
    'Thank you again, and have a great day!',
  ];

  /* Common domain typos mapped to corrected domains */
  GM.TYPO_DOMAIN_MAP = {
    'gmial.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gmail.con': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.cm': 'gmail.com',
    'gmail.om': 'gmail.com',
    'gamil.con': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahoo.con': 'yahoo.com',
    'hotmial.com': 'hotmail.com',
    'hotmail.con': 'hotmail.com',
    'outlok.com': 'outlook.com',
    'outlook.con': 'outlook.com',
    'iclod.com': 'icloud.com',
    'icloud.con': 'icloud.com',
  };

  /* Starter list used only when localStorage has no saved database yet */
  GM.SEED_LIST = [
    { name: 'Alex Morgan', email: 'alex.morgan@gmail.com', sent: false },
    { name: 'Jamie Rivera', email: 'jamie@northstudio.co', sent: false },
  ];

  /* Default live-check hint text */
  GM.DEFAULT_LIVE_HINT = 'CHECKS DUPLICATES AND COMMON EMAIL TYPOS';
})();
