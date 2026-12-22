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

  const WORKSPACE_VIEWS = ['compose', 'studio', 'signatures', 'brand', 'tokens', 'preflight', 'recipient', 'scheduled', 'progress'];
  const SECTION_TO_VIEW = {
    '#composer-card': 'compose',
    '#preview-card': 'compose',
    '#studio-card': 'studio',
    '#signature-panel': 'signatures',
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

    if (el.richEditor) el.richEditor.style.backgroundColor = state.emailBg;
    if (el.tbBgColor) el.tbBgColor.value = state.emailBg;

    if (el.ccInput) el.ccInput.value = state.cc;
    if (el.bccInput) el.bccInput.value = state.bcc;

    if (GM.tokens) GM.tokens.renderTokenUI();
    if (GM.brandKit) GM.brandKit.renderBrandKitForm();

    updateRecipientToLabel();
  }

  /* Gmail-style "To" summary based on the selected send audience */
  function updateRecipientToLabel() {
    if (!el.recipientToLabel) return;
    const mode = el.sendTargetMode ? el.sendTargetMode.value : 'valid';
    const targets = GM.getTargetRecipientsByMode(mode);
    const labels = {
      valid: 'Valid emails',
      all: 'All emails',
      selected: 'Selected emails',
      pending: 'Pending emails',
    };
    el.recipientToLabel.textContent = `${labels[mode] || 'Recipients'} (${targets.length})`;
    if (GM.updatePreflight) GM.updatePreflight();
  }

  function switchTab(tabName) {
    el.navTabs.forEach((tab) => {
      const active = tab.dataset.tab === tabName;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    el.tabPanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
    if (tabName === 'compose' && GM.renderPreview) GM.renderPreview();
  }

  function stickyOffset() {
    const topbar = document.querySelector('.topbar');
    return (topbar ? topbar.getBoundingClientRect().height : 104) + 10;
  }

  /* ---------- Word-style ribbon tabs and tool panels ---------- */
  function showWorkspaceView(view, options = {}) {
    const key = WORKSPACE_VIEWS.includes(view) ? view : 'compose';
    state.workspaceView = key;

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

    /* The Message Creator remains visible; the active tab swaps only the ribbon dock */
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

    /* Make sure the Compose tab is the visible tab whenever a workspace view is requested */
    if (options.ensureTab !== false) {
      const composePanel = document.getElementById('tab-compose');
      if (composePanel && !composePanel.classList.contains('active')) switchTab('compose');
    }

    /* Narrow screens scroll the ribbon tabs: keep the active tab in view */
    const nav = el.workspaceNav;
    if (activeBtn && nav && nav.scrollWidth > nav.clientWidth + 4) {
      const navRect = nav.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      const delta = (btnRect.left + btnRect.width / 2) - (navRect.left + navRect.width / 2);
      nav.scrollTo({ left: Math.max(0, nav.scrollLeft + delta), behavior: options.instant ? 'auto' : 'smooth' });
    }

    if (options.scroll !== false) {
      const ws = document.querySelector('.compose-workspace');
      if (ws) {
        /* Instant jump: switching ribbon tabs should feel like changing pages, not a long scroll */
        const top = Math.max(0, ws.getBoundingClientRect().top + window.scrollY - stickyOffset());
        window.scrollTo(0, top);
        requestAnimationFrame(() => {
          if (state.workspaceView !== key) return;
          const wsNow = document.querySelector('.compose-workspace');
          if (!wsNow) return;
          const topNow = Math.max(0, wsNow.getBoundingClientRect().top + window.scrollY - stickyOffset());
          if (Math.abs(window.scrollY - topNow) > 2) window.scrollTo(0, topNow);
        });
      }
    }

    if (key === 'compose' && GM.renderPreview) GM.renderPreview();

    if (options.focusEditor && el.richEditor) {
      setTimeout(() => el.richEditor.focus({ preventScroll: true }), options.scroll === false ? 40 : 80);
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
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (options.focusEditor && el.richEditor) {
      setTimeout(() => el.richEditor.focus({ preventScroll: true }), 280);
    }
  }

  function jumpToComposer() {
    switchTab('compose');
    showWorkspaceView('compose', { scroll: true, focusEditor: true });
  }

  /* Load workspace data and render the dashboard */
  function activateApp() {
    GM.loadDatabase();
    initializeDesignStudio();
    GM.loadSampleIntoEditor(state.activeTemplate);
    if (GM.syncEffectiveSenderState) GM.syncEffectiveSenderState();
    if (GM.updateSenderStatusUI) GM.updateSenderStatusUI();
    GM.renderAll();
    showWorkspaceView('compose', { scroll: false, ensureTab: false });
    /* Broker sign-in redirects back with ?auth=connected or ?auth=error&auth_code=... */
    if (GM.handleBrokerRedirectReturn) GM.handleBrokerRedirectReturn();
  }

  function initShell() {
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
  });
})();
