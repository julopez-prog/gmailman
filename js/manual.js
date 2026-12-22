/* ============================================================
   G-MAILMAN - USER MANUAL RENDERER (14 steps + extra sender)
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

    /* Reference cards (themes, tokens, blocks/brand kit, constraints) */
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

    /* Extra: standalone Apps Script option */
    const extra = document.createElement('article');
    extra.className = 'card manual-card manual-wide';

    const extraTag = document.createElement('span');
    extraTag.className = 'manual-step-tag manual-step-tag--extra';
    extraTag.textContent = 'EXTRA: OPTION B';

    const extraTitle = document.createElement('h3');
    extraTitle.textContent = 'Alternative Zero-Cloud Sender (Standalone Apps Script)';

    const extraBody = document.createElement('p');
    extraBody.innerHTML =
      'If Google OAuth is not available for your account yet and you want a quick backup sender, open ' +
      '<a href="https://script.google.com" target="_blank" rel="noopener">script.google.com</a>, create a new project, ' +
      'paste the snippet below, and deploy it as a Web App (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>). ' +
      'Then paste the Web App URL under <strong>Connect / Switch Gmail → Option B</strong>. The snippet supports inline images, ' +
      'Cc, Bcc, and <code>{{name}}</code> personalization.';

    extra.append(
      extraTag,
      extraTitle,
      extraBody,
      buildCodeSample('Code.gs / doPost(e)', GM.APPS_SCRIPT_SNIPPET)
    );
    grid.appendChild(extra);
  }

  GM.initManual = renderManual;
})();
