/* ============================================================
   G-MAILMAN: SPOTLIGHT TOUR ENGINE
   Launched on demand from the top bar or the User Manual tab.
   Automatically opens the collapsed section a step points at.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;

  let scrollRaf = 0;
  /* Remaining <details> panels the tour may open (Send Options inside the composer) */
  const DETAILS_TARGETS = new Set(['#send-options-panel']);
  let tutorOpenedDetails = [];

  function getTutorSteps() {
    if (state.devMode) return GM.TUTOR_STEPS || [];
    return GM.SIMPLE_TUTOR_STEPS || GM.TUTOR_STEPS || [];
  }

  function closeTutorDetails(keepSelector) {
    tutorOpenedDetails.forEach((sel) => {
      if (sel === keepSelector) return;
      const node = document.querySelector(sel);
      if (node && node.tagName === 'DETAILS') node.open = false;
    });
    tutorOpenedDetails = tutorOpenedDetails.filter((sel) => sel === keepSelector);
  }

  /* Place the cut-out spotlight and explanation card around a target element */
  function positionSpotlight(targetEl) {
    if (!targetEl) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;
    const gap = 18;

    const rect = targetEl.getBoundingClientRect();
    const top = Math.max(8, rect.top - pad);
    const left = Math.max(8, rect.left - pad);
    const right = Math.min(vw - 8, rect.right + pad);
    const bottom = Math.min(vh - 8, rect.bottom + pad);
    const width = Math.max(24, right - left);
    const height = Math.max(24, bottom - top);

    el.tutorSpotlight.style.top = `${Math.round(top)}px`;
    el.tutorSpotlight.style.left = `${Math.round(left)}px`;
    el.tutorSpotlight.style.width = `${Math.round(width)}px`;
    el.tutorSpotlight.style.height = `${Math.round(height)}px`;

    const cardW = Math.min(el.tutorCard.offsetWidth || 342, vw - 24);
    const cardH = el.tutorCard.offsetHeight || 250;
    const spaceRight = vw - right - gap - 8;
    const spaceLeft = left - gap - 8;
    const spaceBelow = vh - bottom - gap - 8;
    const spaceAbove = top - gap - 8;

    let cLeft;
    let cTop;

    if (height > vh * 0.62) {
      /* Tall target: dock the card beside it when possible, otherwise to a corner */
      if (spaceLeft >= cardW) {
        cLeft = left - gap - cardW;
        cTop = 16;
      } else if (spaceRight >= cardW) {
        cLeft = right + gap;
        cTop = 16;
      } else {
        cLeft = vw - cardW - 16;
        cTop = vh - cardH - 16;
      }
    } else if (spaceRight >= cardW) {
      cLeft = right + gap;
      cTop = rect.top;
    } else if (spaceBelow >= cardH) {
      cLeft = rect.left;
      cTop = bottom + gap;
    } else if (spaceAbove >= cardH) {
      cLeft = rect.left;
      cTop = top - gap - cardH;
    } else if (spaceLeft >= cardW) {
      cLeft = left - gap - cardW;
      cTop = rect.top;
    } else {
      cLeft = vw - cardW - 16;
      cTop = vh - cardH - 16;
    }

    cLeft = Math.min(Math.max(12, cLeft), Math.max(12, vw - cardW - 12));
    cTop = Math.min(Math.max(12, cTop), Math.max(12, vh - cardH - 12));

    el.tutorCard.style.left = `${Math.round(cLeft)}px`;
    el.tutorCard.style.top = `${Math.round(cTop)}px`;
  }

  function repositionActiveSpotlight() {
    if (!state.tutorActive) return;
    const step = getTutorSteps()[state.tutorStep];
    if (!step) return;
    const targetEl = document.querySelector(step.target);
    if (targetEl) positionSpotlight(targetEl);
  }

  function renderTutorStep() {
    const steps = getTutorSteps();
    const step = steps[state.tutorStep];
    if (!step) return;

    if (step.tab) GM.switchTab(step.tab);

    /* Compose steps live in ribbon tabs: switch to the tab that owns the target */
    if (GM.showWorkspaceView) {
      if (step.view) GM.showWorkspaceView(step.view, { scroll: false, ensureTab: false });
      else if (step.tab === 'compose') GM.showWorkspaceView('compose', { scroll: false, ensureTab: false });
    }

    const detailsStep = step.details && DETAILS_TARGETS.has(step.details) ? step.details : null;
    closeTutorDetails(detailsStep);

    if (step.details) {
      const detailsEl = document.querySelector(step.details);
      if (detailsEl && detailsEl.tagName === 'DETAILS') {
        detailsEl.open = true;
        if (detailsStep && !tutorOpenedDetails.includes(detailsStep)) tutorOpenedDetails.push(detailsStep);
      }
    }

    el.tutorStepPill.textContent = `STEP ${state.tutorStep + 1} OF ${steps.length}`;
    el.tutorStepTitle.textContent = step.title;
    el.tutorStepBody.textContent = step.body;

    el.tutorDots.innerHTML = '';
    steps.forEach((_, i) => {
      const dot = document.createElement('span');
      dot.className = `tutor-dot${i === state.tutorStep ? ' active' : ''}`;
      el.tutorDots.appendChild(dot);
    });

    el.tutorPrevBtn.disabled = state.tutorStep === 0;
    el.tutorNextBtn.textContent = state.tutorStep === steps.length - 1 ? 'FINISH ✓' : 'NEXT →';

    requestAnimationFrame(() => {
      const targetEl = document.querySelector(step.target);
      if (!targetEl) return;
      targetEl.scrollIntoView({ behavior: 'instant', block: 'center' });
      positionSpotlight(targetEl);
      /* Re-measure after the browser paints the tab and ribbon for this step */
      requestAnimationFrame(() => {
        if (state.tutorActive) positionSpotlight(targetEl);
      });
    });
  }

  function startTutorial() {
    state.tutorActive = true;
    state.tutorStep = 0;
    el.tutorOverlay.classList.remove('hidden');

    GM.updateSenderStatusUI();
    GM.renderAll();
    renderTutorStep();
  }

  function finishTutorial(message, type = 'info') {
    state.tutorActive = false;
    state.tutorStep = 0;
    el.tutorOverlay.classList.add('hidden');
    closeTutorDetails(null);
    if (message) GM.showToast(message, type);
  }

  function nextTutorStep() {
    const steps = getTutorSteps();
    if (state.tutorStep >= steps.length - 1) {
      finishTutorial('Tutorial complete. Open Tutorial in the top bar to replay it.', 'success');
      return;
    }
    state.tutorStep += 1;
    renderTutorStep();
  }

  function prevTutorStep() {
    if (state.tutorStep <= 0) return;
    state.tutorStep -= 1;
    renderTutorStep();
  }

  function initTutorial() {
    el.replayTutorialBtn.addEventListener('click', startTutorial);
    el.manualStartTourBtn.addEventListener('click', startTutorial);

    el.tutorNextBtn.addEventListener('click', nextTutorStep);
    el.tutorPrevBtn.addEventListener('click', prevTutorStep);
    el.tutorSkipBtn.addEventListener('click', () => {
      finishTutorial('Tutorial closed. Open Tutorial in the top bar to start it again.');
    });

    window.addEventListener('resize', repositionActiveSpotlight);

    window.addEventListener(
      'scroll',
      () => {
        if (!state.tutorActive) return;
        cancelAnimationFrame(scrollRaf);
        scrollRaf = requestAnimationFrame(repositionActiveSpotlight);
      },
      true
    );

    window.addEventListener('keydown', (e) => {
      if (!state.tutorActive) return;
      if (e.key === 'Escape') {
        finishTutorial('Tutorial closed. Open Tutorial in the top bar to start it again.');
      } else if (e.key === 'ArrowRight') {
        nextTutorStep();
      } else if (e.key === 'ArrowLeft') {
        prevTutorStep();
      }
    });
  }

  Object.assign(GM, {
    initTutorial,
    startTutorial,
    finishTutorial,
  });
})();
