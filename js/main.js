/* ============================================================
   G-MAILMAN - APPLICATION BOOTSTRAP
   ============================================================ */
(function () {
  'use strict';

  const GM = window.GM;
  if (!GM) return;

  function boot() {
    GM.initTutorial();
    GM.initChecker();
    GM.initStudio();
    GM.initAttachments();
    GM.initComposer();
    GM.initEditorFormat();
    GM.initDrafts();
    GM.initMessage();
    GM.initSignInGuide();
    GM.initSender();
    GM.initDelivery();
    GM.tokens.initTokens();
    GM.initBlocks();
    GM.initManual();
    GM.initShell();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
