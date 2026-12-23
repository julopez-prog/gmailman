/* ============================================================
   G-MAILMAN: APP ENTRY, TAB SWITCHING, WORKSPACE VIEWS & STARTUP
   Opens directly into the dashboard. The Compose tab uses a
   Word-style ribbon of tabs above the Message Creator instead of
   collapsing long accordions or taking space with a sidebar.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;

  const DELIVERY_VIEWS = ['preflight', 'recipient', 'scheduled', 'progress'];
  const COMPOSE_VIEWS = ['compose', 'layout', 'templates', 'signatures', 'blocks', 'brand', 'tokens'];
  const WORKSPACE_VIEWS = ['compose', 'layout', 'templates', 'signatures', 'blocks', 'brand', 'tokens', 'preflight', 'recipient', 'scheduled', 'progress'];
  const SIMPLE_DELIVERY_VIEW = 'progress';
  const SIMPLE_COMPOSE_VIEWS = ['compose', 'layout', 'templates', 'tokens'];
  const SECTION_TO_VIEW = {
    '#composer-card': 'compose',
    '#preview-card': 'compose',
    '#layout-panel': 'layout',
    '#layout-choices': 'layout',
    '#studio-card': 'templates',
    '#template-cards': 'templates',
    '#signature-panel': 'signatures',
    '#blocks-panel': 'blocks',
    '#block-grid': 'blocks',
    '#brand-panel': 'brand',
    '#tokens-panel': 'tokens',
    '#preflight-card': 'preflight',
    '#stepper-card': 'recipient',
    '#scheduled-card': 'scheduled',
    '#send-progress-card': 'progress',
    '#progress-empty': 'progress',
  };

  /* Sync Design Studio, signature, schedule and send-option controls with state */
  function initializeDesignStudio() {
    GM.renderTemplateChoices();
    GM.populateSignatureForm();
    GM.renderScheduledList();

    if (el.smartComposeToggle) el.smartComposeToggle.checked = state.smartCompose;
    if (el.appendSignatureToggle) el.appendSignatureToggle.checked = state.appendSignature;
    GM.updateSignatureStatusUI();

    if (el.confidentialToggle) el.confidentialToggle.checked = state.confidential.enabled;
    if (el.confidentialOptions) el.confidentialOptions.classList.toggle('hidden', !state.confidential.enabled);
    if (el.confidentialExpiry) el.confidentialExpiry.value = state.confidential.expiry;
    if (el.confidentialPasscode) el.confidentialPasscode.value = state.confidential.passcode;

    if (GM.applyEmailTheme) GM.applyEmailTheme(state.emailBg, state.emailFullBg);
    else {
      if (el.richEditor) el.richEditor.style.backgroundColor = state.emailBg;
      if (el.tbBgColor) el.tbBgColor.value = state.emailBg;
    }

    if (el.ccInput) el.ccInput.value = state.cc;
    if (el.bccInput) el.bccInput.value = state.bcc;

    if (GM.tokens) GM.tokens.renderTokenUI();
    if (GM.brandKit) GM.brandKit.renderBrandKitForm();

    updateRecipientToLabel();
  }

  /* Gmail-style "To" summary based on the selected send audience */
  function updateRecipientToLabel() {
    if (!el.recipientToLabel) return;
    const mode = GM.getActiveTargetMode ? GM.getActiveTargetMode() : (el.sendTargetMode ? el.sendTargetMode.value : 'valid');
    const targets = GM.getTargetRecipientsByMode(mode);
    if (!state.devMode) {
      const simpleLabels = { valid: 'Recipients', pending: 'Pending recipients', selected: 'Selected recipients' };
      el.recipientToLabel.textContent = `${simpleLabels[mode] || 'Recipients'} (${targets.length})`;
    } else {
      const labels = {
        valid: 'Valid emails',
        all: 'All emails',
        selected: 'Selected emails',
        pending: 'Pending emails',
      };
      el.recipientToLabel.textContent = `${labels[mode] || 'Recipients'} (${targets.length})`;
    }
    if (GM.updatePreflight) GM.updatePreflight();
  }

  /* Keep the single Live Preview element mounted in the active tab column */
  function movePreviewTo(tabName) {
    const preview = document.querySelector('.compose-preview');
    if (!preview) return;
    if (tabName === 'delivery') {
      if (el.deliveryPreviewSlot && preview.parentElement !== el.deliveryPreviewSlot) {
        el.deliveryPreviewSlot.appendChild(preview);
      }
      return;
    }
    if (tabName === 'compose') {
      const host = document.getElementById('view-compose');
      if (host && preview.parentElement !== host) host.appendChild(preview);
    }
  }

  function switchTab(tabName, options = {}) {
    /* User Manual is part of Dev Mode; never leave the app on a hidden tab */
    if (tabName === 'manual' && !state.devMode) tabName = 'compose';

    el.navTabs.forEach((tab) => {
      const active = tab.dataset.tab === tabName;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    el.tabPanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });

    if (tabName === 'drafts' && GM.renderDraftsList) GM.renderDraftsList();

    if (tabName === 'delivery') {
      movePreviewTo('delivery');
      if (!state.devMode) {
        if (state.workspaceView !== SIMPLE_DELIVERY_VIEW) {
          showWorkspaceView(SIMPLE_DELIVERY_VIEW, { ensureTab: false, scroll: false });
        }
      } else if (!DELIVERY_VIEWS.includes(state.workspaceView)) {
        const target = DELIVERY_VIEWS.includes(state.lastDeliveryView) ? state.lastDeliveryView : 'preflight';
        showWorkspaceView(target, { ensureTab: false, scroll: false });
      }
    } else if (tabName === 'compose') {
      movePreviewTo('compose');
      if (!state.devMode) {
        if (!SIMPLE_COMPOSE_VIEWS.includes(state.workspaceView)) {
          const target = SIMPLE_COMPOSE_VIEWS.includes(state.lastComposeView) ? state.lastComposeView : 'compose';
          showWorkspaceView(target, { ensureTab: false, scroll: false });
        }
      } else if (DELIVERY_VIEWS.includes(state.workspaceView)) {
        const target = COMPOSE_VIEWS.includes(state.lastComposeView) ? state.lastComposeView : 'compose';
        showWorkspaceView(target, { ensureTab: false, scroll: false });
      }
      if (!options.silentPreview && GM.renderPreview) GM.renderPreview();
    }
  }

  function stickyOffset() {
    const topbar = document.querySelector('.topbar');
    return (topbar ? topbar.getBoundingClientRect().height : 104) + 10;
  }

  /* ---------- Word-style ribbon tabs and tool panels ---------- */
  function showWorkspaceView(view, options = {}) {
    let key = WORKSPACE_VIEWS.includes(view) ? view : 'compose';
    const deliveryRequest = DELIVERY_VIEWS.includes(key);
    if (!state.devMode) {
      if (deliveryRequest) key = SIMPLE_DELIVERY_VIEW;
      else if (!SIMPLE_COMPOSE_VIEWS.includes(key)) key = 'compose';
    }
    const isDelivery = DELIVERY_VIEWS.includes(key);
    state.workspaceView = key;
    if (isDelivery) state.lastDeliveryView = key;
    else state.lastComposeView = key;

    /* Each workspace group lives under its own top-level tab */
    if (options.ensureTab !== false) {
      const tabName = isDelivery ? 'delivery' : 'compose';
      const panel = document.getElementById(`tab-${tabName}`);
      if (panel && !panel.classList.contains('active')) switchTab(tabName);
    }

    let activeBtn = null;
    el.workspaceViewBtns.forEach((btn) => {
      const on = btn.dataset.view === key;
      btn.classList.toggle('active', on);
      if (on) {
        btn.setAttribute('aria-current', 'page');
        activeBtn = btn;
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    /* The Message Creator stays visible; compose ribbon tabs swap only the dock above it */
    if (el.ribbonHome) el.ribbonHome.classList.toggle('hidden', key !== 'compose');
    el.workspaceViews.forEach((section) => {
      if (section.id === 'view-compose') {
        section.hidden = false;
        section.classList.add('is-active');
        return;
      }
      const on = section.dataset.viewPanel === key;
      section.classList.toggle('is-active', on);
      section.hidden = !on;
    });

    /* Narrow screens scroll the ribbon tabs: keep the active tab in view */
    const nav = activeBtn ? activeBtn.closest('.workspace-nav') : null;
    if (activeBtn && nav && nav.scrollWidth > nav.clientWidth + 4) {
      const navRect = nav.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      const delta = (btnRect.left + btnRect.width / 2) - (navRect.left + navRect.width / 2);
      nav.scrollTo({ left: Math.max(0, nav.scrollLeft + delta), behavior: 'auto' });
    }

    if (options.scroll !== false) {
      const rootSelector = isDelivery ? '.delivery-workspace' : '.compose-workspace';
      const ws = document.querySelector(rootSelector);
      if (ws) {
        /* Instant jump: switching ribbon tabs should feel like changing pages, not a long scroll */
        const top = Math.max(0, ws.getBoundingClientRect().top + window.scrollY - stickyOffset());
        window.scrollTo({ top, behavior: 'instant' });
        requestAnimationFrame(() => {
          if (state.workspaceView !== key) return;
          const wsNow = document.querySelector(rootSelector);
          if (!wsNow) return;
          const topNow = Math.max(0, wsNow.getBoundingClientRect().top + window.scrollY - stickyOffset());
          if (Math.abs(window.scrollY - topNow) > 2) window.scrollTo({ top: topNow, behavior: 'instant' });
        });
      }
    }

    if (!options.silentPreview && key === 'compose' && GM.renderPreview) GM.renderPreview();

    if (options.focusEditor && el.richEditor) {
      requestAnimationFrame(() => el.richEditor.focus({ preventScroll: true }));
    }
    return key;
  }

  /* Compatibility helper: jump to the workspace view that owns a selector (opens details if needed) */
  function openSection(selector, options = {}) {
    const target = selector ? document.querySelector(selector) : null;
    let view = SECTION_TO_VIEW[selector] || (WORKSPACE_VIEWS.includes(selector) ? selector : null);
    if (!view && target) {
      const panel = target.closest('[data-view-panel]');
      if (panel) view = panel.dataset.viewPanel;
    }
    if (view) {
      showWorkspaceView(view, {
        scroll: options.scroll !== false,
        focusEditor: options.focusEditor,
        instant: options.instant,
      });
      if (target && target.tagName === 'DETAILS') target.open = true;
      return;
    }
    if (!target) return;
    if (target.tagName === 'DETAILS') target.open = true;
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (options.focusEditor && el.richEditor) {
      requestAnimationFrame(() => el.richEditor.focus({ preventScroll: true }));
    }
  }

  function jumpToComposer() {
    switchTab('compose');
    showWorkspaceView('compose', { scroll: true, focusEditor: true });
  }

  /* ---------- DEV MODE: restores every advanced feature ---------- */
  function syncDevModeButton() {
    const btn = el.devModeBtn || document.getElementById('dev-mode-btn');
    if (!btn) return;
    btn.setAttribute('aria-pressed', state.devMode ? 'true' : 'false');
    btn.title = state.devMode
      ? 'Dev Mode is on. Click to return to the simplified workspace.'
      : 'Show every advanced feature';
  }

  function persistDevMode() {
    try {
      localStorage.setItem(GM.STORAGE_KEYS.DEV_MODE, state.devMode ? '1' : '0');
    } catch {
      /* storage can be unavailable in private or locked-down browsers */
    }
  }

  function leaveDevOnlyView() {
    const activeTab = document.querySelector('.nav-tab.active')?.dataset.tab;
    const view = state.workspaceView;
    const inDelivery = DELIVERY_VIEWS.includes(view);

    if (activeTab === 'manual') {
      switchTab('compose');
      showWorkspaceView('compose', { ensureTab: false, scroll: false });
      return;
    }
    if (inDelivery) {
      if (view !== SIMPLE_DELIVERY_VIEW) {
        showWorkspaceView(SIMPLE_DELIVERY_VIEW, { ensureTab: false, scroll: false });
      }
      return;
    }
    if (!SIMPLE_COMPOSE_VIEWS.includes(view)) {
      showWorkspaceView('compose', { ensureTab: false, scroll: false });
    }
  }

  function setDevMode(active, options = {}) {
    const next = Boolean(active);
    const changed = state.devMode !== next;
    state.devMode = next;
    document.documentElement.classList.toggle('dev-mode', next);
    if (document.body) document.body.classList.toggle('dev-mode', next);
    persistDevMode();
    syncDevModeButton();

    if (!next) {
      /* Simple mode always sends to all valid, non-suppressed recipients with no hidden extras */
      if (state.tutorActive && GM.finishTutorial) {
        GM.finishTutorial('Tutorial closed because Dev Mode was turned off.', 'info');
      }
      if (state.activeFilter !== 'all') {
        state.activeFilter = 'all';
        el.filterPills.forEach((pill) => pill.classList.toggle('active', pill.dataset.filter === 'all'));
      }
      if (el.sendTargetMode) el.sendTargetMode.value = 'valid';
      if (el.simpleTargetMode) el.simpleTargetMode.value = 'valid';
      if (el.ccInput) el.ccInput.value = '';
      if (el.bccInput) el.bccInput.value = '';
      state.cc = '';
      state.bcc = '';
      state.confidential.enabled = false;
      if (el.confidentialToggle) el.confidentialToggle.checked = false;
      if (el.confidentialOptions) el.confidentialOptions.classList.add('hidden');
      state.previewRaw = false;
      state.previewDark = false;
      if (el.ccBccFields) el.ccBccFields.classList.add('hidden');
      if (el.ccBccToggle) el.ccBccToggle.setAttribute('aria-expanded', 'false');
      if (state.templateFilter === 'saved') state.templateFilter = 'all';
      state.templateThemeMode = 'full';
      if (GM.renderTemplateChoices) GM.renderTemplateChoices();
      if (GM.savePrefs) GM.savePrefs();
      leaveDevOnlyView();
    }

    if (GM.updateSenderStatusUI) GM.updateSenderStatusUI();
    if (GM.renderAll) {
      GM.renderAll();
    } else {
      updateRecipientToLabel();
      if (GM.updatePreflight) GM.updatePreflight();
      if (GM.renderPreview) GM.renderPreview();
    }

    if (changed && !options.silent) {
      GM.showToast(
        next
          ? 'Dev Mode on. Every advanced tool is now visible.'
          : 'Dev Mode off. Simplified workspace restored.',
        next ? 'info' : 'success'
      );
    }
    return state.devMode;
  }

  /* Load workspace data and render the dashboard */
  function activateApp() {
    document.documentElement.classList.toggle('dev-mode', state.devMode);
    if (document.body) document.body.classList.toggle('dev-mode', state.devMode);
    syncDevModeButton();
    if (!state.devMode) {
      state.templateThemeMode = 'full';
      state.templateFilter = 'all';
    }
    GM.loadDatabase();
    initializeDesignStudio();
    const restoredDraft = GM.restoreSessionDraft ? GM.restoreSessionDraft() : false;
    if (!restoredDraft) {
      if (state.devMode) GM.loadSampleIntoEditor(state.activeTemplate);
      else if (GM.loadSimpleStarter) GM.loadSimpleStarter();
    }
    if (GM.syncEffectiveSenderState) GM.syncEffectiveSenderState();
    if (GM.updateSenderStatusUI) GM.updateSenderStatusUI();
    GM.renderAll();
    showWorkspaceView('compose', { scroll: false, ensureTab: false });
    /* Broker sign-in redirects back with ?auth=connected or ?auth=error&auth_code=... */
    if (GM.handleBrokerRedirectReturn) GM.handleBrokerRedirectReturn();
  }

  function initShell() {
    if (el.devModeBtn) {
      el.devModeBtn.addEventListener('click', () => setDevMode(!state.devMode));
    }
    syncDevModeButton();

    el.navTabs.forEach((tab) => {
      tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    /* Ribbon tabs switch the visible tool panel above the Message Creator */
    el.workspaceViewBtns.forEach((btn) => {
      btn.addEventListener('click', () => showWorkspaceView(btn.dataset.view));
    });

    /* Shortcuts anywhere in the workspace: preview quick links and panel edit buttons */
    document.addEventListener('click', (e) => {
      const switchBtn = e.target.closest('[data-switch-view]');
      if (switchBtn) {
        const view = switchBtn.dataset.switchView;
        const focusEditor = switchBtn.dataset.focusEditor === '1';
        if (view === 'compose' && focusEditor) jumpToComposer();
        else showWorkspaceView(view, { focusEditor });
        return;
      }
      const openBtn = e.target.closest('[data-open-section]');
      if (openBtn) openSection(openBtn.dataset.openSection);
    });

    /* Preview quick actions: keep the editor and test send one click away from the live preview */
    el.previewEditBtn?.addEventListener('click', jumpToComposer);
    el.previewTestBtn?.addEventListener('click', () => GM.testSendToSelf());

    /* Delivery tab header actions */
    document.getElementById('delivery-connect-btn')?.addEventListener('click', () => {
      if (GM.openSenderModal) GM.openSenderModal('oauth');
    });
    document.getElementById('delivery-back-compose-btn')?.addEventListener('click', () => {
      switchTab('compose');
      showWorkspaceView('compose', { scroll: true });
    });

    activateApp();
  }

  Object.assign(GM, {
    WORKSPACE_VIEWS,
    initShell,
    activateApp,
    initializeDesignStudio,
    updateRecipientToLabel,
    switchTab,
    showWorkspaceView,
    openSection,
    jumpToComposer,
    setDevMode,
    syncDevModeButton,
  });
})();
