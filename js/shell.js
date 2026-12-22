/* ============================================================
   G-MAILMAN: APP ENTRY, TAB SWITCHING, QUICK JUMPS & STARTUP
   Opens directly into the dashboard. Sections stay collapsed
   except the Message Creator and Live Preview workbench.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;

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
    if (tabName === 'compose') GM.renderPreview();
  }

  /* ---------- Quick jumps between collapsed sections and the workbench ---------- */
  function openSection(selector, options = {}) {
    const target = document.querySelector(selector);
    if (!target) return;
    if (target.tagName === 'DETAILS') target.open = true;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (options.focusEditor && el.richEditor) {
      setTimeout(() => el.richEditor.focus({ preventScroll: true }), 280);
    }
  }

  function jumpToComposer() {
    openSection('#composer-card', { focusEditor: true });
  }

  /* Add a compact "Back to Message Creator" link at the bottom of every accordion body */
  function addAccordionBackLinks() {
    document.querySelectorAll('#tab-compose .card--collapsible .card-collapsible-body').forEach((body) => {
      if (body.querySelector('.jump-back-row')) return;
      const row = document.createElement('div');
      row.className = 'jump-back-row';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-link';
      btn.dataset.jumpComposer = '1';
      btn.textContent = 'BACK TO MESSAGE CREATOR ↑';
      row.appendChild(btn);
      body.appendChild(row);
    });
  }

  /* Load workspace data and render the dashboard */
  function activateApp() {
    GM.loadDatabase();
    initializeDesignStudio();
    GM.loadSampleIntoEditor(state.activeTemplate);
    el.oauthClientId.value = state.oauthClientId;
    el.autoSenderUrl.value = state.autoSenderUrl;
    GM.updateSenderStatusUI();
    GM.renderAll();
  }

  function initShell() {
    el.navTabs.forEach((tab) => {
      tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    addAccordionBackLinks();

    /* Buttons and links that open a collapsed section (preview quick links, etc.) */
    document.querySelectorAll('[data-open-section]').forEach((btn) => {
      btn.addEventListener('click', () => openSection(btn.dataset.openSection));
    });

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-jump-composer]')) jumpToComposer();
    });

    /* Preview quick actions: keep the editor and test send one click away from the live preview */
    el.previewEditBtn?.addEventListener('click', jumpToComposer);
    el.previewTestBtn?.addEventListener('click', () => {
      const testBtn = document.getElementById('test-send-btn');
      if (testBtn) testBtn.click();
    });

    activateApp();
  }

  Object.assign(GM, {
    initShell,
    activateApp,
    initializeDesignStudio,
    updateRecipientToLabel,
    switchTab,
    openSection,
    jumpToComposer,
  });
})();
