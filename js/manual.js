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
    extraTitle.textContent = 'Shared Gmail Sender (Standalone Apps Script, works for every visitor)';

    const extraBody = document.createElement('p');
    extraBody.innerHTML =
      'If Google OAuth is not available for your account yet, or you want every visitor to send with no sign-in at all, open ' +
      '<a href="https://script.google.com" target="_blank" rel="noopener">script.google.com</a>, create a new project, ' +
      'paste the snippet below, and deploy it as a Web App (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>). ' +
      'Then open <strong>Connect / Switch Gmail &gt; B // Shared Gmail Script</strong>, paste the Web App URL ending in <code>/exec</code> and click <strong>Test Connection</strong>. ' +
      'Put the URL in <code>js/deploy-config.js</code> as <code>appsScriptUrl</code> so every visitor is connected automatically. ' +
      'The snippet supports inline images, Cc, Bcc, and personalized HTML for every recipient. Google Apps Script daily quotas apply to the script owner.';

    const sample = buildCodeSample('Code.gs / doPost(e)', GM.APPS_SCRIPT_SNIPPET);
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-outline btn-sm manual-copy-btn';
    copyBtn.textContent = 'COPY CODE.GS';
    copyBtn.addEventListener('click', async () => {
      const text = GM.APPS_SCRIPT_SNIPPET || '';
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          ok = true;
        }
      } catch { /* fall through */ }
      if (!ok) {
        try {
          const area = document.createElement('textarea');
          area.value = text;
          area.style.position = 'fixed';
          area.style.top = '-1000px';
          document.body.appendChild(area);
          area.select();
          ok = document.execCommand('copy');
          area.remove();
        } catch { ok = false; }
      }
      GM.showToast(ok ? 'Code.gs copied to the clipboard.' : 'Clipboard blocked. Select the code and copy it manually.', ok ? 'success' : 'info');
    });
    sample.querySelector('.code-sample-head')?.appendChild(copyBtn);

    extra.append(extraTag, extraTitle, extraBody, sample);
    grid.appendChild(extra);
  }

  GM.initManual = renderManual;
})();
