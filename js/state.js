/* ============================================================
   G-MAILMAN - APPLICATION STATE, DOM REFS & PERSISTENCE
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const K = GM.STORAGE_KEYS;

  function loadSignatureState() {
    const saved = GM.readJsonStorage(K.SIGNATURE, null);
    return saved && typeof saved === 'object' ? { ...GM.DEFAULT_SIGNATURE, ...saved } : { ...GM.DEFAULT_SIGNATURE };
  }

  function loadPrefsState() {
    const saved = GM.readJsonStorage(K.PREFS, {});
    return saved && typeof saved === 'object' ? saved : {};
  }

  function loadScheduledState() {
    const saved = GM.readJsonStorage(K.SCHEDULED, []);
    return Array.isArray(saved) ? saved : [];
  }

  function loadCustomTemplatesState() {
    const saved = GM.readJsonStorage(K.CUSTOM_TEMPLATES, []);
    return Array.isArray(saved) ? saved : [];
  }

  function loadDraftsState() {
    const saved = GM.readJsonStorage(K.DRAFTS, []);
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((draft) => draft && typeof draft === 'object' && typeof draft.id === 'string' && typeof draft.html === 'string')
      .map((draft, index) => ({
        ...draft,
        id: draft.id || `draft_restored_${index}`,
        name: String(draft.name || draft.subject || 'Untitled draft').trim() || 'Untitled draft',
        subject: typeof draft.subject === 'string' ? draft.subject : '',
        html: draft.html,
        cc: typeof draft.cc === 'string' ? draft.cc : '',
        bcc: typeof draft.bcc === 'string' ? draft.bcc : '',
        emailBg: /^#[0-9a-f]{6}$/i.test(draft.emailBg || '') ? draft.emailBg : '#ffffff',
        emailFullBg: /^#[0-9a-f]{6}$/i.test(draft.emailFullBg || '') ? draft.emailFullBg : '#ffffff',
        attachments: Array.isArray(draft.attachments) ? draft.attachments : [],
        savedAt: draft.savedAt || draft.updatedAt || new Date().toISOString(),
        updatedAt: draft.updatedAt || draft.savedAt || new Date().toISOString(),
        createdAt: draft.createdAt || draft.savedAt || new Date().toISOString(),
      }));
  }

  function loadSuppressedState() {
    const saved = GM.readJsonStorage(K.SUPPRESSED, []);
    return new Set(Array.isArray(saved) ? saved.map((e) => GM.normalizeEmail(e)).filter(Boolean) : []);
  }

  const PREFS = loadPrefsState();
  const devModeSaved = (() => {
    try {
      return localStorage.getItem(K.DEV_MODE) === '1';
    } catch {
      return false;
    }
  })();

  /* Effective sender configuration: a visitor override wins unless the deploy locks it */
  const deploy = GM.DEPLOY_CONFIG || { oauthClientId: '', allowUserOverride: true, label: 'G-Mailman Shared Sender' };
  const savedClientId = deploy.allowUserOverride ? String(localStorage.getItem(K.OAUTH_CLIENT_ID) || '').trim() : '';
  const effectiveClientId = savedClientId || deploy.oauthClientId || '';

  const state = {
    devMode: devModeSaved || document.documentElement.classList.contains('dev-mode'),
    list: [],
    selectedEmails: new Set(),
    searchQuery: '',
    activeFilter: 'all',
    activeTemplate: GM.DEFAULT_TEMPLATE_KEY,
    activeTheme: null,
    templateFilter: 'all',
    templateThemeMode: PREFS.templateThemeMode === 'card' ? 'card' : 'full',
    savedRange: null,
    oauthClientId: effectiveClientId,
    oauthClientIdSource: savedClientId ? 'user' : (deploy.oauthClientId ? 'deploy' : 'none'),
    oauthToken: '',
    oauthExpiresAt: 0,
    oauthState: 'disconnected',
    oauthTransport: '',
    oauthPending: false,
    senderEmail: '',
    /* Server-side OAuth broker session (recommended sign-in) */
    brokerConnected: false,
    brokerEmail: '',
    brokerHealth: '',
    brokerChecked: false,
    pendingRetryRestored: false,
    workspaceView: 'compose',
    lastComposeView: 'compose',
    lastDeliveryView: 'preflight',
    sending: false,
    tutorStep: 0,
    tutorActive: false,
    cc: '',
    bcc: '',
    emailBg: '#ffffff',
    emailFullBg: '#ffffff',
    attachments: [],
    signature: loadSignatureState(),
    appendSignature: PREFS.appendSignature !== false,
    smartCompose: PREFS.smartCompose !== false,
    confidential: { enabled: false, expiry: '1w', passcode: '' },
    scheduled: loadScheduledState(),
    drafts: loadDraftsState(),
    activeDraftId: '',
    customTemplates: loadCustomTemplatesState(),
    smartSuggestion: '',
    warnedScheduleIds: new Set(),
    /* Viewport & preview simulation - defaults to phone on small screens, desktop on wide screens */
    viewport: PREFS.viewport === 'phone' ? 'phone' : PREFS.viewport === 'desktop' ? 'desktop' : (window.innerWidth <= 700 ? 'phone' : 'desktop'),
    previewRaw: Boolean(PREFS.previewRaw),
    previewDark: Boolean(PREFS.previewDark),
    /* Delivery & preflight */
    suppressed: loadSuppressedState(),
    throttle: { ...GM.DEFAULT_THROTTLE, ...(PREFS.throttle && typeof PREFS.throttle === 'object' ? PREFS.throttle : {}) },
    testAddress: PREFS.testAddress || '',
    lastRun: null,
  };

  const byId = (id) => document.getElementById(id);
  const all = (sel) => document.querySelectorAll(sel);

  /* Cached DOM references (keeps event wiring + render code terse) */
  const el = {
    toastContainer: byId('toast-container'),
    smartHint: byId('smart-compose-hint'),
    smartHintText: byId('smart-compose-hint-text'),
    editHint: byId('editor-edit-hint'),

    /* Shell */
    devModeBtn: byId('dev-mode-btn'),
    topbarSenderBtn: byId('topbar-sender-btn'),
    topbarSenderText: byId('topbar-sender-text'),
    replayTutorialBtn: byId('replay-tutorial-btn'),
    navTabs: all('.nav-tab'),
    tabPanels: all('.tab-panel'),
    navRecipientCount: byId('nav-recipient-count'),
    navDraftCount: byId('nav-draft-count'),

    /* Saved drafts */
    draftsOverview: byId('drafts-overview'),
    draftsCountTitle: byId('drafts-count-title'),
    draftsOverviewNote: byId('drafts-overview-note'),
    draftsTotalSize: byId('drafts-total-size'),
    draftsActiveName: byId('drafts-active-name'),
    draftsEmpty: byId('drafts-empty'),
    draftsList: byId('drafts-list'),
    draftsBackComposeBtn: byId('drafts-back-compose-btn'),
    draftsSaveCurrentBtn: byId('drafts-save-current-btn'),
    draftsEmptyComposeBtn: byId('drafts-empty-compose-btn'),
    saveDraftBtn: byId('save-draft-btn'),
    draftSizeLabel: byId('draft-size-label'),
    draftSaveModal: byId('draft-save-modal'),
    closeDraftSaveModal: byId('close-draft-save-modal'),
    draftSaveSize: byId('draft-save-size'),
    draftSaveAttachments: byId('draft-save-attachments'),
    draftModeNew: byId('draft-mode-new'),
    draftModeUpdate: byId('draft-mode-update'),
    draftModeUpdateLabel: byId('draft-mode-update-label'),
    draftNewField: byId('draft-new-field'),
    draftNameInput: byId('draft-name-input'),
    draftExistingField: byId('draft-existing-field'),
    draftExistingSelect: byId('draft-existing-select'),
    draftSaveError: byId('draft-save-error'),
    draftSaveCancelBtn: byId('draft-save-cancel-btn'),
    draftSaveConfirmBtn: byId('draft-save-confirm-btn'),

    /* Stats */
    statTotal: byId('stat-total'),
    statGmail: byId('stat-gmail'),
    statOther: byId('stat-other'),
    statFlagged: byId('stat-flagged'),
    statSent: byId('stat-sent'),

    /* Checker & list */
    addGmailForm: byId('add-gmail-form'),
    newName: byId('new-name'),
    newEmail: byId('new-email'),
    liveCheckHint: byId('live-check-hint'),
    openImportModalBtn: byId('open-import-modal-btn'),
    exportTxtBtn: byId('export-txt-btn'),
    exportEmailsTxtBtn: byId('export-emails-txt-btn'),
    searchGmails: byId('search-gmails'),
    filterPills: all('.filter-pill'),
    selectAllCheckbox: byId('select-all-checkbox'),
    selectionSummary: byId('selection-summary'),
    sendSelectedBtn: byId('send-selected-btn'),
    removeSelectedBtn: byId('remove-selected-btn'),
    resetStatusBtn: byId('reset-status-btn'),
    clearAllBtn: byId('clear-all-btn'),
    gmailsTbody: byId('gmails-tbody'),
    emptyGmails: byId('empty-gmails'),

    /* Compose header + sender */
    composeGrid: document.querySelector('.compose-grid'),
    sendTargetMode: byId('send-target-mode'),
    simpleTargetMode: byId('simple-target-mode'),
    simpleSendNowBtn: byId('simple-send-now-btn'),
    simpleSendSummary: byId('simple-send-summary'),
    simpleReviewSendBtn: byId('simple-review-send-btn'),
    openSenderSetupBtn: byId('open-sender-setup-btn'),
    sendBulkGmailBtn: byId('send-bulk-gmail-btn'),
    senderBanner: byId('sender-banner'),
    senderBannerTitle: byId('sender-banner-title'),
    senderBannerDesc: byId('sender-banner-desc'),
    bannerConnectBtn: byId('banner-connect-btn'),
    bannerGuideBtn: byId('banner-guide-btn'),

    /* Workspace ribbon */
    workspaceNav: document.querySelector('.workspace-nav'),
    workspaceNavs: all('.workspace-nav'),
    ribbonHome: byId('ribbon-home'),
    workspaceViews: all('.workspace-view'),
    workspaceViewBtns: all('.ws-item[data-view]'),
    deliveryWorkspace: byId('tab-delivery'),
    deliveryPreviewSlot: byId('delivery-preview-slot'),
    wsSubStudio: byId('ws-sub-studio'),
    wsMetaSignatures: byId('ws-meta-signatures'),
    wsMetaTokens: byId('ws-meta-tokens'),
    wsMetaPreflight: byId('ws-meta-preflight'),
    wsSubRecipient: byId('ws-sub-recipient'),
    wsMetaScheduled: byId('ws-meta-scheduled'),
    wsMetaProgress: byId('ws-meta-progress'),
    progressEmpty: byId('progress-empty'),
    progressTestBtn: byId('progress-test-btn'),

    /* Pre-send preflight */
    pfAudience: byId('pf-audience'),
    pfToSend: byId('pf-to-send'),
    pfExcluded: byId('pf-excluded'),
    pfSuppressed: byId('pf-suppressed'),
    pfMissingNames: byId('pf-missing-names'),
    pfTokenWarn: byId('pf-token-warn'),
    pfAltWarn: byId('pf-alt-warn'),
    testSendAddress: byId('test-send-address'),
    testSendBtn: byId('test-send-btn'),
    throttleDelay: byId('throttle-delay'),
    throttleDomainCap: byId('throttle-domain-cap'),
    throttleRetries: byId('throttle-retries'),
    suppressionInput: byId('suppression-input'),
    addSuppressionBtn: byId('add-suppression-btn'),
    suppressionList: byId('suppression-list'),
    suppressionCount: byId('suppression-count'),

    /* Pre-send check summary + studio/tokens/stepper summaries */
    pfSummary: byId('pf-summary'),
    studioSummary: byId('studio-summary'),
    tokensSummary: byId('tokens-summary'),
    stepperSummary: byId('stepper-summary'),

    /* Design Studio */
    templateCards: byId('template-cards'),
    templateFilters: all('.template-filter'),
    templateModeBtns: all('[data-theme-mode]'),
    templateEmpty: byId('template-empty'),
    customTemplateList: byId('custom-template-list'),
    customTemplateBlock: byId('custom-template-block'),
    saveTemplateBtn: byId('save-template-btn'),
    layoutChoices: byId('layout-choices'),
    studioCard: byId('studio-card'),
    resetSampleBtn: byId('reset-sample-btn'),
    emailSubject: byId('email-subject'),
    studioEditBar: byId('studio-edit-bar'),
    studioEditLabel: byId('studio-edit-label'),

    /* Personalization tokens */
    tokensPanel: byId('tokens-panel'),
    tokensBuiltin: byId('tokens-builtin'),
    tokenRows: byId('token-rows'),
    addTokenBtn: byId('add-token-btn'),
    subjectTokensToggle: byId('subject-tokens-toggle'),
    tokensLint: byId('tokens-lint'),
    fixTokensBtn: byId('fix-tokens-btn'),

    /* Blocks & Brand Kit */
    brandPanel: byId('brand-panel'),
    blockGrid: byId('block-grid'),
    popoverBlockGrid: byId('popover-block-grid'),
    brandStatus: byId('brand-status'),
    bkAccent: byId('bk-accent'),
    bkBg: byId('bk-bg'),
    bkInk: byId('bk-ink'),
    bkMuted: byId('bk-muted'),
    bkFont: byId('bk-font'),
    bkLogoUrl: byId('bk-logo-url'),
    bkSenderName: byId('bk-sender-name'),
    bkUnsubEmail: byId('bk-unsub-email'),
    bkFooterText: byId('bk-footer-text'),
    bkAppendFooter: byId('bk-append-footer'),
    bkSaveBtn: byId('bk-save-btn'),
    bkResetBtn: byId('bk-reset-btn'),
    bkContrastBtn: byId('bk-contrast-btn'),
    bkApplyBtn: byId('bk-apply-btn'),
    contrastResults: byId('contrast-results'),

    /* Specific recipient + progress */
    specificRecipientSelect: byId('specific-recipient-select'),
    sendSpecificBtn: byId('send-specific-btn'),
    sendProgressCard: byId('send-progress-card'),
    sendProgressText: byId('send-progress-text'),
    sendProgressBar: byId('send-progress-bar'),
    sendLogList: byId('send-log-list'),
    progressBadge: byId('progress-badge'),
    retryFailedBtn: byId('retry-failed-btn'),
    downloadCsvBtn: byId('download-report-csv-btn'),
    downloadJsonBtn: byId('download-report-json-btn'),

    /* Sender connect modal */
    senderSetupModal: byId('sender-setup-modal'),
    closeSenderModal: byId('close-sender-modal'),
    connectStatus: byId('connect-status'),
    connectStatusTitle: byId('connect-status-title'),
    connectStatusDetail: byId('connect-status-detail'),
    connectReconnectBtn: byId('connect-reconnect-btn'),
    connectPanelOauth: byId('connect-panel-oauth'),
    oauthErrorBox: byId('oauth-error-box'),
    oauthErrorTitle: byId('oauth-error-title'),
    oauthErrorText: byId('oauth-error-text'),
    oauthErrorConsoleLink: byId('oauth-error-console-link'),
    oauthErrorRetryBtn: byId('oauth-error-retry-btn'),
    connectOrigin: byId('connect-origin'),
    connectOriginValue: byId('connect-origin-value'),
    connectOriginNote: byId('connect-origin-note'),
    copyOriginBtn: byId('copy-origin-btn'),
    deploySenderBox: byId('deploy-sender-box'),
    deploySenderName: byId('deploy-sender-name'),
    deploySenderDesc: byId('deploy-sender-desc'),
    brokerBox: byId('broker-box'),
    brokerPromo: byId('broker-promo'),
    brokerTitle: byId('broker-title'),
    brokerDesc: byId('broker-desc'),
    brokerStatus: byId('broker-status'),
    brokerEndpoint: byId('broker-endpoint'),
    brokerSigninBtn: byId('broker-signin-btn'),
    brokerCheckBtn: byId('broker-check-btn'),
    brokerSignoutBtn: byId('broker-signout-btn'),
    brokerTestResult: byId('broker-test-result'),
    oauthManualFlow: byId('oauth-manual-flow'),
    oauthClientId: byId('oauth-client-id'),
    oauthClientHint: byId('oauth-client-hint'),
    oauthConnectBtn: byId('oauth-connect-btn'),
    oauthSaveClientBtn: byId('oauth-save-client-btn'),
    oauthClearClientBtn: byId('oauth-clear-client-btn'),
    oauthWizard: byId('oauth-wizard'),
    disconnectSenderBtn: byId('disconnect-sender-btn'),
    doneSenderModalBtn: byId('done-sender-modal-btn'),

    /* Recipient strip & Cc/Bcc */
    recipientToLabel: byId('recipient-to-label'),
    ccBccToggle: byId('cc-bcc-toggle'),
    ccBccFields: byId('cc-bcc-fields'),
    ccInput: byId('cc-input'),
    bccInput: byId('bcc-input'),

    /* Composer + toolbar */
    wysiwygToolbar: byId('wysiwyg-toolbar'),
    composerCard: byId('composer-card'),
    toolbarCmdBtns: all('.tb-btn[data-cmd]'),
    tbBlockFormat: byId('tb-block-format'),
    tbFontFamily: byId('tb-font-family'),
    tbLetterStyle: byId('tb-letter-style'),
    tbFontSize: byId('tb-font-size'),
    tbTextColor: byId('tb-text-color'),
    tbHighlightColor: byId('tb-highlight-color'),
    tbBgColor: byId('tb-bg-color'),
    tbClearBg: byId('tb-clear-bg'),
    tbFullBgColor: byId('tb-full-bg-color'),
    tbClearFullBg: byId('tb-clear-full-bg'),
    tbRemoveFormat: byId('tb-remove-format'),
    tbLinkBtn: byId('tb-link-btn'),
    tbCtaBtn: byId('tb-cta-btn'),
    tbImgBtn: byId('tb-img-btn'),
    tbFileBtn: byId('tb-file-btn'),
    tbOverlayImgBtn: byId('tb-overlay-img-btn'),
    tbDriveBtn: byId('tb-drive-btn'),
    tbBlocksBtn: byId('tb-blocks-btn'),
    tbSignatureBtn: byId('tb-signature-btn'),
    tbNameBtn: byId('tb-name-btn'),
    smartComposeToggle: byId('smart-compose-toggle'),
    smartComposeToggleWrap: byId('smart-compose-toggle-wrap'),
    inspectHtmlBtn: byId('inspect-html-btn'),
    discardDraftBtn: byId('discard-draft-btn'),
    viewportBtns: all('[data-set-viewport]'),

    /* Popovers */
    popoverLink: byId('popover-link'),
    linkTextInput: byId('link-text-input'),
    linkUrlInput: byId('link-url-input'),
    confirmLinkBtn: byId('confirm-link-btn'),
    popoverButton: byId('popover-button'),
    ctaLabelInput: byId('cta-label-input'),
    ctaUrlInput: byId('cta-url-input'),
    ctaColorSelect: byId('cta-color-select'),
    ctaAlignSelect: byId('cta-align-select'),
    confirmCtaBtn: byId('confirm-cta-btn'),
    popoverImage: byId('popover-image'),
    imgFileInput: byId('img-file-input'),
    imgUrlInput: byId('img-url-input'),
    imgAltInput: byId('img-alt-input'),
    imgSizeSelect: byId('img-size-select'),
    imgAlignSelect: byId('img-align-select'),
    confirmImgBtn: byId('confirm-img-btn'),
    imgEditHint: byId('img-edit-hint'),
    popoverFile: byId('popover-file'),
    fileInput: byId('file-input'),
    fileModeSelect: byId('file-mode-select'),
    fileLabelField: byId('file-label-field'),
    fileLabelInput: byId('file-label-input'),
    fileSizeBox: byId('file-size-box'),
    fileSizeEstimate: byId('file-size-estimate'),
    fileTotalEstimate: byId('file-total-estimate'),
    fileSizeWarning: byId('file-size-warning'),
    fileEditHint: byId('file-edit-hint'),
    confirmFileBtn: byId('confirm-file-btn'),
    mediaPreviewModal: byId('media-preview-modal'),
    mediaPreviewTitle: byId('media-preview-title'),
    mediaPreviewBody: byId('media-preview-body'),
    mediaPreviewDownloadBtn: byId('media-preview-download-btn'),
    closeMediaPreviewModal: byId('close-media-preview-modal'),
    mediaPreviewDoneBtn: byId('media-preview-done-btn'),
    tbFontSizeCombo: byId('tb-font-size-combo'),
    tbFontSizeToggle: byId('tb-font-size-toggle'),
    tbFontSizeMenu: byId('tb-font-size-menu'),
    tbBulletBtn: byId('tb-bullet-btn'),
    tbBulletMenu: byId('tb-bullet-menu'),
    tbNumberBtn: byId('tb-number-btn'),
    tbNumberMenu: byId('tb-number-menu'),
    tbIndentBtn: byId('tb-indent-btn'),
    tbOutdentBtn: byId('tb-outdent-btn'),
    tbLineSpacingBtn: byId('tb-line-spacing-btn'),
    tbLineSpacingMenu: byId('tb-line-spacing-menu'),
    tbLetterSpacingBtn: byId('tb-letter-spacing-btn'),
    tbLetterSpacingMenu: byId('tb-letter-spacing-menu'),
    tbTableBtn: byId('tb-table-btn'),
    tbTableMenu: byId('tb-table-menu'),
    tbTableGrid: byId('tb-table-grid'),
    tbTableSizeLabel: byId('tb-table-size-label'),
    tbTableRows: byId('tb-table-rows'),
    tbTableCols: byId('tb-table-cols'),
    tbTableHeader: byId('tb-table-header'),
    tbTableInsertBtn: byId('tb-table-insert-btn'),
    attachmentTray: byId('attachment-tray'),
    attachmentTotal: byId('attachment-total'),
    attachmentWarning: byId('attachment-warning'),
    attachmentList: byId('attachment-list'),
    popoverOverlayImage: byId('popover-overlay-image'),
    overlayImgFile: byId('overlay-img-file'),
    overlayImgUrl: byId('overlay-img-url'),
    overlayHeadingInput: byId('overlay-heading-input'),
    overlaySubtextInput: byId('overlay-subtext-input'),
    overlayTextColor: byId('overlay-text-color'),
    overlayScrimSelect: byId('overlay-scrim-select'),
    confirmOverlayImgBtn: byId('confirm-overlay-img-btn'),
    popoverDrive: byId('popover-drive'),
    driveUrlInput: byId('drive-url-input'),
    driveTitleInput: byId('drive-title-input'),
    driveModeSelect: byId('drive-mode-select'),
    confirmDriveBtn: byId('confirm-drive-btn'),
    popoverBlocks: byId('popover-blocks'),
    popoverCloseBtns: all('.popover-close'),

    /* Signature studio */
    signaturePanel: byId('signature-panel'),
    sigName: byId('sig-name'),
    sigRole: byId('sig-role'),
    sigOrg: byId('sig-org'),
    sigEmail: byId('sig-email'),
    sigPhone: byId('sig-phone'),
    sigLinkLabel: byId('sig-link-label'),
    sigLinkUrl: byId('sig-link-url'),
    sigLogoUrl: byId('sig-logo-url'),
    sigLogoFile: byId('sig-logo-file'),
    sigLogoBrowseBtn: byId('sig-logo-browse-btn'),
    sigLogoDropzone: byId('sig-logo-dropzone'),
    sigStatusPill: byId('signature-status-pill'),
    sigStatusText: byId('signature-status-text'),
    sigSummaryHint: byId('signature-summary-hint'),
    sigToggleBanner: byId('signature-toggle-banner'),
    sigToggleStateLabel: byId('signature-toggle-state-label'),
    sigAccent: byId('sig-accent'),
    sigEditorColor: byId('sig-editor-color'),
    sigResetEditorBtn: byId('sig-reset-editor-btn'),
    signaturePreview: byId('signature-preview'),
    saveSignatureBtn: byId('save-signature-btn'),
    insertSignatureBtn: byId('insert-signature-btn'),
    appendSignatureToggle: byId('append-signature-toggle'),

    /* Send options + schedule */
    sendOptionsPanel: byId('send-options-panel'),
    confidentialToggle: byId('confidential-toggle'),
    confidentialOptions: byId('confidential-options'),
    confidentialExpiry: byId('confidential-expiry'),
    confidentialPasscode: byId('confidential-passcode'),
    scheduleControls: byId('schedule-controls'),
    scheduleDateTime: byId('schedule-datetime'),
    scheduleTimezone: byId('schedule-timezone'),
    scheduleSendBtn: byId('schedule-send-btn'),
    scheduledCard: byId('scheduled-card'),
    scheduledList: byId('scheduled-list'),
    scheduledCount: byId('scheduled-count'),
    scheduledTimezone: byId('scheduled-timezone'),

    /* Editor + draft tools */
    richEditor: byId('rich-editor'),
    editorCanvasWrap: byId('editor-canvas-wrap'),
    undoBtn: byId('undo-btn'),
    redoBtn: byId('redo-btn'),
    exportDraftBtn: byId('export-draft-btn'),
    exportHtmlBtn: byId('export-html-btn'),
    copyGmailBtn: byId('copy-gmail-btn'),
    importDesignInput: byId('import-design-input'),

    /* Live preview */
    previewCard: byId('preview-card'),
    previewStage: byId('preview-stage'),
    previewRecipientSelect: byId('preview-recipient-select'),
    previewRecipientLabel: byId('preview-recipient-label'),
    previewSubjectText: byId('preview-subject-text'),
    previewCcLine: byId('preview-cc-line'),
    previewBccLine: byId('preview-bcc-line'),
    previewBadges: byId('preview-badges'),
    previewDeviceLabel: byId('preview-device-label'),
    previewModeNote: byId('preview-mode-note'),
    emailPreviewFrame: byId('email-preview-frame'),
    previewExpandBtn: byId('preview-expand-btn'),
    previewEditBtn: byId('preview-edit-btn'),
    previewTestBtn: byId('preview-test-btn'),
    previewExpandModal: byId('preview-expand-modal'),
    closePreviewExpandModal: byId('close-preview-expand-modal'),
    donePreviewExpandModal: byId('done-preview-expand-modal'),
    previewExpandFrame: byId('preview-expand-frame'),

    /* Inspect modal */
    inspectModal: byId('inspect-modal'),
    closeInspectModal: byId('close-inspect-modal'),
    doneInspectModal: byId('done-inspect-modal'),
    inspectBody: byId('inspect-body'),
    cleanHtmlBtn: byId('clean-html-now-btn'),

    /* Import modal */
    importModal: byId('import-modal'),
    closeImportModal: byId('close-import-modal'),
    cancelImportBtn: byId('cancel-import-btn'),
    confirmImportBtn: byId('confirm-import-btn'),
    importTxtFile: byId('import-txt-file'),
    importTextarea: byId('import-textarea'),

    /* Tutorial overlay + manual */
    tutorOverlay: byId('tutor-overlay'),
    tutorSpotlight: byId('tutor-spotlight'),
    tutorCard: byId('tutor-card'),
    tutorStepPill: byId('tutor-step-pill'),
    tutorStepTitle: byId('tutor-step-title'),
    tutorStepBody: byId('tutor-step-body'),
    tutorDots: byId('tutor-dots'),
    tutorPrevBtn: byId('tutor-prev-btn'),
    tutorNextBtn: byId('tutor-next-btn'),
    tutorSkipBtn: byId('tutor-skip-btn'),
    manualStartTourBtn: byId('manual-start-tour-btn'),
    manualGrid: byId('manual-grid'),
  };

  /* ---------- Helpers for prefs & suppressed list ---------- */
  function savePrefs() {
    GM.writeJsonStorage(K.PREFS, {
      appendSignature: state.appendSignature,
      smartCompose: state.smartCompose,
      viewport: state.viewport,
      previewRaw: state.previewRaw,
      previewDark: state.previewDark,
      templateThemeMode: state.templateThemeMode,
      throttle: state.throttle,
      testAddress: state.testAddress,
    });
  }

  function saveSuppressed() {
    GM.writeJsonStorage(K.SUPPRESSED, Array.from(state.suppressed));
  }

  function isSuppressed(email) {
    return state.suppressed.has(GM.normalizeEmail(email));
  }

  /* ---------- Database (localStorage) ---------- */
  function starterList() {
    /* Demo recipients are only loaded on a fresh Dev Mode boot; the simple workspace starts clean. */
    return state.devMode ? GM.SEED_LIST.map((item) => ({ ...item })) : [];
  }

  function loadDatabase() {
    const raw = localStorage.getItem(K.DB);
    if (!raw) {
      state.list = starterList();
      if (state.devMode) saveDatabase();
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      state.list = Array.isArray(parsed) ? parsed : starterList();
    } catch {
      state.list = starterList();
    }
  }

  function saveDatabase() {
    try {
      localStorage.setItem(K.DB, JSON.stringify(state.list));
    } catch {
      GM.showToast('Browser storage is unavailable; the list will only last for this session.', 'error');
    }
  }

  /* Resolve a built-in or custom saved template by key */
  function getTemplateByKey(templateKey) {
    if (GM.SAMPLE_TEMPLATES[templateKey]) {
      const source = GM.SAMPLE_TEMPLATES[templateKey];
      const base = {
        label: source.label,
        desc: source.desc,
        category: source.category || 'business',
        subject: source.subject,
        theme: source.theme || null,
        seasonal: Boolean(source.seasonal),
      };
      base.id = templateKey;
      base.builtIn = true;
      return base;
    }
    const customId = String(templateKey || '').replace(/^custom:/, '');
    const custom = state.customTemplates.find((item) => item.id === customId);
    if (custom) {
      return { ...custom, id: `custom:${custom.id}`, builtIn: false };
    }
    return null;
  }

  /* Return template HTML + neutral variant for the selected theme mode */
  function getTemplateContent(templateKey, mode) {
    if (mode === undefined) mode = state.templateThemeMode;
    if (GM.SAMPLE_TEMPLATES[templateKey]) {
      const source = GM.SAMPLE_TEMPLATES[templateKey];
      const themed = Boolean(source.seasonal);
      const useThemed = themed && mode !== 'card';
      return {
        id: templateKey,
        subject: source.subject,
        html: useThemed ? source.html : (source.neutralHtml || (themed ? source.neutralHtml : source.html)),
        themed: useThemed,
        theme: source.theme || null,
        category: source.category || 'business',
        label: source.label,
        desc: source.desc,
      };
    }
    const custom = getTemplateByKey(templateKey);
    if (custom) return { ...custom, themed: false, html: custom.html };
    return null;
  }

  Object.assign(GM, {
    state,
    el,
    loadDatabase,
    saveDatabase,
    savePrefs,
    saveSuppressed,
    isSuppressed,
    getTemplateByKey,
    getTemplateContent,
  });
})();
