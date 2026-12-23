/* ============================================================
   G-MAILMAN - GOOGLE SIGN-IN GUIDE
   Shows Google's unverified-app warning steps before starting
   the broker redirect or the browser OAuth popup.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const STEPS = [
    {
      image: 'assets/signin-guide/step-1-unverified.svg',
      alt: 'Google warning screen titled Google has not verified this app. A red oval marks the link Go to g-mail-man.pages.dev unsafe.',
      title: "Google says the app isn't verified",
      text: "Google shows this warning because G-Mailman is owned by redja9210@gmail.com and has not completed Google's verification review for Gmail sending access. The warning is expected. It does not mean your Google Account is compromised.",
      action: "Click Go to g-mail-man.pages.dev (unsafe) in the red box. That link is Google's Continue option for an unverified app.",
      note: 'Continue only if the page shows g-mail-man.pages.dev and redja9210@gmail.com. Close the window if either name is different.',
    },
    {
      image: 'assets/signin-guide/step-2-account.svg',
      alt: 'Google sign-in screen for g-mail-man.pages.dev. A red oval marks the Continue button.',
      title: 'Choose your account and press Continue',
      text: 'Pick the Google account you want to send from. The page heading reads Sign in to g-mail-man.pages.dev.',
      action: 'Press Continue in the red box on the bottom right.',
      note: 'G-Mailman sends from this account only when you press a send button in the app.',
    },
    {
      image: 'assets/signin-guide/step-3-permission.svg',
      alt: 'Google permission screen for g-mail-man.pages.dev. A red circle marks the checkbox next to Send email on your behalf and the Continue button.',
      title: 'Tick the Gmail permission, then press Continue',
      text: 'Google lists one permission: Send email on your behalf. Tick the checkbox beside it, then press Continue.',
      action: "G-Mailman cannot send email without this permission. The checkbox must be ticked before you press Continue.",
      note: 'The gmail.send permission lets G-Mailman send messages you create here. It does not let G-Mailman read, search, or delete your Gmail messages.',
    },
  ];

  let stepIndex = 0;
  let onContinue = null;
  let lastFocus = null;

  const byId = (id) => document.getElementById(id);

  function nodes() {
    return {
      modal: byId('signin-guide-modal'),
      image: byId('signin-guide-image'),
      step: byId('signin-guide-step'),
      title: byId('signin-guide-step-title'),
      text: byId('signin-guide-step-text'),
      action: byId('signin-guide-step-action'),
      note: byId('signin-guide-step-note'),
      dots: document.querySelectorAll('#signin-guide-modal .signin-guide-dot'),
      back: byId('signin-guide-back'),
      next: byId('signin-guide-next'),
      cancel: byId('signin-guide-cancel'),
      close: byId('close-signin-guide'),
    };
  }

  function renderGuideStep() {
    const step = STEPS[stepIndex];
    const n = nodes();
    if (!step || !n.modal) return;
    n.image.src = step.image;
    n.image.alt = step.alt;
    n.step.textContent = `STEP ${stepIndex + 1} OF ${STEPS.length}`;
    n.title.textContent = step.title;
    n.text.textContent = step.text;
    n.action.textContent = step.action;
    n.note.textContent = step.note;
    n.dots.forEach((dot, index) => dot.classList.toggle('active', index === stepIndex));
    n.back.disabled = stepIndex === 0;
    n.next.textContent = stepIndex === STEPS.length - 1 ? 'CONTINUE TO GOOGLE' : 'NEXT →';
  }

  function openSignInGuide(options = {}) {
    const n = nodes();
    if (!n.modal) {
      if (typeof options.onContinue === 'function') options.onContinue();
      return;
    }
    onContinue = typeof options.onContinue === 'function' ? options.onContinue : null;
    lastFocus = document.activeElement;
    stepIndex = 0;
    renderGuideStep();
    n.modal.classList.remove('hidden');
    setTimeout(() => n.next?.focus({ preventScroll: true }), 50);
  }

  function closeSignInGuide(restoreFocus = true) {
    const n = nodes();
    if (!n.modal) return;
    n.modal.classList.add('hidden');
    onContinue = null;
    if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
    lastFocus = null;
  }

  function nextGuideStep() {
    if (stepIndex < STEPS.length - 1) {
      stepIndex += 1;
      renderGuideStep();
      nodes().next?.focus({ preventScroll: true });
      return;
    }
    const action = onContinue;
    closeSignInGuide(false);
    if (action) action();
  }

  function prevGuideStep() {
    if (stepIndex <= 0) return;
    stepIndex -= 1;
    renderGuideStep();
    nodes().next?.focus({ preventScroll: true });
  }

  function initSignInGuide() {
    const n = nodes();
    if (!n.modal) return;
    n.next?.addEventListener('click', nextGuideStep);
    n.back?.addEventListener('click', prevGuideStep);
    n.cancel?.addEventListener('click', () => closeSignInGuide(true));
    n.close?.addEventListener('click', () => closeSignInGuide(true));
    n.modal.addEventListener('click', (e) => {
      if (e.target === n.modal) closeSignInGuide(true);
    });
    window.addEventListener('keydown', (e) => {
      if (n.modal.classList.contains('hidden')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSignInGuide(true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextGuideStep();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevGuideStep();
      }
    });
  }

  Object.assign(GM, {
    initSignInGuide,
    openSignInGuide,
    closeSignInGuide,
  });
})();
