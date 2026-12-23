/* ============================================================
   G-MAILMAN - USER MANUAL RENDERER
   Steps plus reference cards. Rendered in the User Manual tab.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  function buildCodeSample(headLabel, codeText) {
    const wrap = document.createElement('div');
    wrap.className = 'code-sample';

    const head = document.createElement('div');
    head.className = 'code-sample-head';
    head.textContent = headLabel;

    const pre = document.createElement('pre');
    pre.textContent = codeText;

    wrap.append(head, pre);
    return wrap;
  }

  function renderManual() {
    const grid = GM.el.manualGrid;
    if (!grid) return;
    grid.innerHTML = '';

    GM.MANUAL_STEPS.forEach((step, index) => {
      const card = document.createElement('article');
      card.className = 'card manual-card';

      const tag = document.createElement('span');
      tag.className = 'manual-step-tag';
      tag.textContent = `STEP ${String(index + 1).padStart(2, '0')}`;

      const title = document.createElement('h3');
      title.textContent = step.title;

      const body = document.createElement('p');
      body.innerHTML = step.html;

      card.append(tag, title, body);

      if (step.sampleTxt) {
        card.appendChild(buildCodeSample('Supported .txt lines', step.sampleTxt));
      }
      grid.appendChild(card);
    });

    (GM.MANUAL_EXTRAS || []).forEach((item) => {
      const card = document.createElement('article');
      card.className = 'card manual-card manual-ref-card';
      const tag = document.createElement('span');
      tag.className = 'manual-step-tag manual-step-tag--info';
      tag.textContent = item.tag;
      const title = document.createElement('h3');
      title.textContent = item.title;
      const body = document.createElement('div');
      body.className = 'manual-rich';
      body.innerHTML = item.html;
      card.append(tag, title, body);
      grid.appendChild(card);
    });
  }

  GM.initManual = renderManual;
})();
