/* ============================================================
   G-MAILMAN - COMPOSER, TOOLBAR, SMART COMPOSE & IMAGE TOOLS
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  const { escapeHtml } = GM;

  const SIG_MARKER = '<!--gm-signature-->';

  /* ---------- Caret / selection utilities ---------- */
  function saveEditorSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (el.richEditor.contains(range.commonAncestorContainer)) {
      state.savedRange = range.cloneRange();
    }
  }

  function restoreEditorSelection() {
    el.richEditor.focus();
    const sel = window.getSelection();
    if (!sel) return;
    if (state.savedRange && el.richEditor.contains(state.savedRange.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(state.savedRange);
      return;
    }
    /* No usable caret (for example right after switching ribbon tabs): append at the end */
    const range = document.createRange();
    range.selectNodeContents(el.richEditor);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  /* Remember the editor caret/selection even after focus moves to a ribbon tab or toolbar control */
  function trackEditorSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (range.commonAncestorContainer && el.richEditor.contains(range.commonAncestorContainer)) {
      state.savedRange = range.cloneRange();
    }
  }

  function editorIsVisible() {
    return Boolean(el.richEditor) && el.richEditor.getClientRects().length > 0;
  }

  function insertHtmlAtCaret(html) {
    hideOverlay();
    const editor = el.richEditor;
    if (!editor) return;

    if (editorIsVisible()) {
      /* Visible editor: native command keeps the browser's formatting and undo behaviour */
      restoreEditorSelection();
      document.execCommand('insertHTML', false, html);
      state.savedRange = null;
    } else {
      /* Editor sits in the Message Creator column (token, block or signature pickers in a ribbon tab):
         insert into the DOM at the remembered caret, or append at the end. */
      const saved = state.savedRange && editor.contains(state.savedRange.commonAncestorContainer)
        ? state.savedRange
        : null;
      if (saved) {
        try {
          const range = saved.cloneRange();
          range.collapse(false); /* never delete selected text from another view */
          range.deleteContents();
          const fragment = range.createContextualFragment(html);
          const lastNode = fragment.lastChild;
          range.insertNode(fragment);
          if (lastNode) {
            const after = document.createRange();
            after.setStartAfter(lastNode);
            after.collapse(true);
            state.savedRange = after.cloneRange();
          } else {
            state.savedRange = null;
          }
        } catch {
          editor.insertAdjacentHTML('beforeend', html);
          state.savedRange = null;
        }
      } else {
        editor.insertAdjacentHTML('beforeend', html);
        state.savedRange = null;
      }
    }
    hideSmartHint();
    GM.renderPreview();
  }

  /* ---------- Inline edit state for links, buttons, and images ---------- */
  let editLinkEl = null;
  let editCtaEl = null;
  let editImageEl = null;
  let editCtaOriginalColor = '';
  let editImageOriginal = { src: '', size: 'full', align: 'center' };

  function setPopoverHeading(popover, title, confirmBtn, confirmText) {
    const titleEl = popover ? popover.querySelector('.popover-title') : null;
    if (titleEl) titleEl.textContent = title;
    if (confirmBtn) confirmBtn.textContent = confirmText;
  }

  function rgbToHex(color) {
    const raw = String(color || '').trim();
    if (/^#[0-9a-f]{3,6}$/i.test(raw)) {
      if (raw.length === 4) return ('#' + raw.slice(1).split('').map((c) => c + c).join('')).toUpperCase();
      return raw.toUpperCase();
    }
    const m = raw.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)$/i);
    if (!m) return '';
    if (m[4] !== undefined && Number(m[4]) === 0) return '';
    return ('#' + [m[1], m[2], m[3]].map((v) => Math.max(0, Math.min(255, Number(v))).toString(16).padStart(2, '0')).join('')).toUpperCase();
  }

  function removeCustomCtaColors() {
    if (!el.ctaColorSelect) return;
    el.ctaColorSelect.querySelectorAll('option[data-edit-color]').forEach((opt) => opt.remove());
  }

  function setCtaColorSelect(hex) {
    const sel = el.ctaColorSelect;
    if (!sel) return;
    removeCustomCtaColors();
    const norm = String(hex || '').toUpperCase();
    const match = Array.from(sel.options).find((opt) => opt.value.toUpperCase() === norm);
    if (match) {
      sel.value = match.value;
      return;
    }
    if (norm) {
      const opt = document.createElement('option');
      opt.value = norm;
      opt.textContent = `Current (${norm})`;
      opt.dataset.editColor = '1';
      sel.appendChild(opt);
      sel.value = norm;
    }
  }

  function resetPopoverEditState() {
    editLinkEl = null;
    editCtaEl = null;
    editImageEl = null;
    editCtaOriginalColor = '';
    editImageOriginal = { src: '', size: 'full', align: 'center' };
    setPopoverHeading(el.popoverLink, 'Insert Hyperlink', el.confirmLinkBtn, 'INSERT LINK →');
    setPopoverHeading(el.popoverButton, 'Insert Form / Action Button', el.confirmCtaBtn, 'INSERT BUTTON →');
    setPopoverHeading(el.popoverImage, 'Insert Publication Image (or press Ctrl+V inside the editor)', el.confirmImgBtn, 'INSERT IMAGE →');
    if (el.imgEditHint) {
      el.imgEditHint.textContent = '';
      el.imgEditHint.classList.add('hidden');
    }
    if (el.imgUrlInput) el.imgUrlInput.placeholder = 'https://... or Drive File ID';
    removeCustomCtaColors();
    if (el.ctaColorSelect) el.ctaColorSelect.value = '#CA3535';
  }

  function closeAllPopovers() {
    [el.popoverLink, el.popoverButton, el.popoverImage, el.popoverFile, el.popoverOverlayImage, el.popoverDrive, el.popoverBlocks].forEach((pop) => {
      if (pop) pop.classList.add('hidden');
    });
    resetPopoverEditState();
    if (GM.attachments && GM.attachments.resetEditor) GM.attachments.resetEditor();
    hideEditorHint();
  }

  function togglePopover(popoverEl) {
    if (!popoverEl) return;
    const willOpen = popoverEl.classList.contains('hidden');
    saveEditorSelection();
    closeAllPopovers();
    if (willOpen) popoverEl.classList.remove('hidden');
  }

  /* ---------- Ctrl + click / long press edit hints for editor links, buttons and images ---------- */
  let lastTouchAt = 0;
  let longPressTimer = 0;
  let longPressHit = null;
  let longPressStart = { x: 0, y: 0 };
  let suppressClickUntil = 0;
  let hoveredHitEl = null;
  let editHintTimer = 0;

  function isCtaAnchor(anchor) {
    if (!anchor || anchor.tagName !== 'A') return false;
    if (anchor.dataset && anchor.dataset.gmCta === '1') return true;
    const cs = window.getComputedStyle(anchor);
    const bg = cs.backgroundColor || '';
    const hasBg = bg && bg !== 'transparent' && !/^rgba\(\s*0,\s*0,\s*0,\s*0\s*\)$/i.test(bg);
    const display = cs.display;
    const padLeft = parseFloat(cs.paddingLeft) || 0;
    return hasBg && (display === 'inline-block' || display === 'block') && padLeft >= 6;
  }

  function isInlineMediaControl(target) {
    return Boolean(target && typeof target.closest === 'function' && target.closest('[data-gm-audio-toggle], [data-gm-attachment-download], [data-gm-video-launch], [data-gm-video-element], [data-gm-doc-open], [data-gm-doc-frame], audio, video, iframe'));
  }

  function closestEditorTarget(target) {
    if (!el.richEditor || !target) return null;
    const node = target.nodeType === 1 ? target : target.parentElement;
    if (!node || node === el.richEditor || !el.richEditor.contains(node)) return null;
    const attachmentBlock = node.closest('[data-gm-attachment]');
    if (attachmentBlock && el.richEditor.contains(attachmentBlock)) {
      return { type: 'attachment', element: attachmentBlock };
    }
    const img = node.closest('img');
    if (img && el.richEditor.contains(img)) return { type: 'image', element: img };
    const anchor = node.closest('a[href]');
    if (anchor && el.richEditor.contains(anchor)) {
      return { type: isCtaAnchor(anchor) ? 'button' : 'link', element: anchor };
    }
    return null;
  }

  function ensureEditHint() {
    if (!el.editHint) {
      const hint = document.createElement('div');
      hint.id = 'editor-edit-hint';
      hint.className = 'editor-edit-hint hidden';
      hint.setAttribute('role', 'status');
      hint.setAttribute('aria-live', 'polite');
      document.body.appendChild(hint);
      el.editHint = hint;
    }
    return el.editHint;
  }

  function positionEditHint(targetEl, hintEl) {
    if (!targetEl || !hintEl) return;
    const rect = targetEl.getBoundingClientRect();
    const w = hintEl.offsetWidth || 140;
    const h = hintEl.offsetHeight || 24;
    let left = rect.left;
    let top = rect.bottom + 8;
    if (top + h > window.innerHeight - 8) top = rect.top - h - 8;
    if (left + w > window.innerWidth - 8) left = window.innerWidth - w - 8;
    left = Math.max(8, left);
    top = Math.max(8, top);
    hintEl.style.left = `${Math.round(left)}px`;
    hintEl.style.top = `${Math.round(top)}px`;
  }

  function showEditorHint(targetEl, text, touch = false) {
    const hintEl = ensureEditHint();
    if (!hintEl) return;
    clearTimeout(editHintTimer);
    hintEl.textContent = text;
    hintEl.classList.remove('hidden');
    positionEditHint(targetEl, hintEl);
    if (touch) {
      editHintTimer = setTimeout(() => hideEditorHint(), 2800);
    }
  }

  function hideEditorHint() {
    clearTimeout(editHintTimer);
    if (el.editHint) el.editHint.classList.add('hidden');
    hoveredHitEl = null;
  }

  function inferImageSize(img) {
    const rawMax = String(img.style.maxWidth || '').trim();
    const px = /^(\d+(?:\.\d+)?)px$/i.exec(rawMax);
    let base = px ? parseFloat(px[1]) : parseFloat(img.getAttribute('width') || '0') || 0;
    if (!base) base = img.getBoundingClientRect().width;
    if (base > 0 && base <= 280) return 'small';
    if (base > 0 && base <= 440) return 'medium';
    return 'full';
  }

  function inferImageAlign(img) {
    const parent = img.parentElement;
    if (parent) {
      const ta = String(window.getComputedStyle(parent).textAlign || '').toLowerCase();
      if (ta === 'left' || ta === 'start') return 'left';
      if (ta === 'right' || ta === 'end') return 'right';
      if (ta === 'center') return 'center';
      const attr = String(parent.getAttribute('align') || '').toLowerCase();
      if (attr === 'left' || attr === 'right' || attr === 'center') return attr;
    }
    return 'center';
  }

  function inferAnchorAlign(anchor) {
    const parent = anchor.parentElement;
    if (parent) {
      const ta = String(window.getComputedStyle(parent).textAlign || '').toLowerCase();
      if (ta === 'left' || ta === 'start') return 'left';
      const attr = String(parent.getAttribute('align') || '').toLowerCase();
      if (attr === 'left') return 'left';
    }
    return 'center';
  }

  function applyButtonAlignment(anchor, align) {
    const parent = anchor.parentElement;
    if (parent && ['DIV', 'P', 'TD', 'TH', 'CENTER'].includes(parent.tagName)) {
      const meaningful = Array.from(parent.childNodes).filter((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()));
      if (meaningful.length === 1 && meaningful[0] === anchor) {
        parent.style.textAlign = align === 'left' ? 'left' : 'center';
        if (parent.hasAttribute('align')) parent.setAttribute('align', align === 'left' ? 'left' : 'center');
        return;
      }
    }
    anchor.style.display = 'inline-block';
  }

  function openLinkEditor(anchor) {
    closeAllPopovers();
    editLinkEl = anchor;
    setPopoverHeading(el.popoverLink, 'Edit Link', el.confirmLinkBtn, 'SAVE LINK →');
    const href = anchor.getAttribute('href') || '';
    el.linkTextInput.value = anchor.textContent.trim() || href;
    el.linkUrlInput.value = href;
    el.popoverLink.classList.remove('hidden');
    el.popoverLink.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    el.linkUrlInput.focus();
    el.linkUrlInput.select();
  }

  function openCtaEditor(anchor) {
    closeAllPopovers();
    editCtaEl = anchor;
    editCtaOriginalColor = rgbToHex(anchor.style.backgroundColor) || rgbToHex(window.getComputedStyle(anchor).backgroundColor) || '#CA3535';
    setPopoverHeading(el.popoverButton, 'Edit Button', el.confirmCtaBtn, 'SAVE BUTTON →');
    el.ctaLabelInput.value = anchor.textContent.trim();
    el.ctaUrlInput.value = anchor.getAttribute('href') || '';
    setCtaColorSelect(editCtaOriginalColor);
    el.ctaAlignSelect.value = inferAnchorAlign(anchor);
    el.popoverButton.classList.remove('hidden');
    el.popoverButton.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    el.ctaUrlInput.focus();
    el.ctaUrlInput.select();
  }

  function openImageEditor(img) {
    closeAllPopovers();
    hideOverlay();
    editImageEl = img;
    const src = img.getAttribute('src') || '';
    const isData = /^data:/i.test(src);
    editImageOriginal = { src, size: inferImageSize(img), align: inferImageAlign(img) };
    setPopoverHeading(el.popoverImage, 'Edit Image', el.confirmImgBtn, 'SAVE IMAGE →');
    el.imgFileInput.value = '';
    el.imgUrlInput.value = isData ? '' : src;
    el.imgUrlInput.placeholder = isData ? 'Current image kept unless you paste a new URL' : 'https://... or Drive File ID';
    el.imgAltInput.value = img.getAttribute('alt') || '';
    el.imgSizeSelect.value = editImageOriginal.size;
    el.imgAlignSelect.value = editImageOriginal.align;
    if (el.imgEditHint) {
      el.imgEditHint.textContent = 'Current image stays unless you choose a new file or URL.';
      el.imgEditHint.classList.remove('hidden');
    }
    el.popoverImage.classList.remove('hidden');
    el.popoverImage.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    el.imgUrlInput.focus();
  }

  function openEditablePopover(hit) {
    if (!hit || !hit.element) return;
    hideEditorHint();
    if (hit.type === 'attachment') {
      if (GM.attachments && GM.attachments.openEditor) {
        GM.attachments.openEditor(hit.element.getAttribute('data-gm-attachment'));
      }
      return;
    }
    if (hit.type === 'image') openImageEditor(hit.element);
    else if (hit.type === 'button') openCtaEditor(hit.element);
    else openLinkEditor(hit.element);
  }

  function initInlineEditGestures() {
    if (!el.richEditor) return;

    const cancelLongPress = () => {
      clearTimeout(longPressTimer);
      longPressTimer = 0;
      longPressHit = null;
    };

    const fireLongPress = () => {
      if (!longPressHit) return;
      clearTimeout(longPressTimer);
      longPressTimer = 0;
      const hit = longPressHit;
      longPressHit = null;
      suppressClickUntil = Date.now() + 1200;
      openEditablePopover(hit);
      try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* ignore */ }
    };

    document.addEventListener('pointerdown', (e) => {
      if (!el.richEditor.contains(e.target)) hideEditorHint();
    }, true);

    el.richEditor.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      lastTouchAt = Date.now();
      if (isInlineMediaControl(e.target)) return;
      const hit = closestEditorTarget(e.target);
      if (!hit) {
        hideEditorHint();
        return;
      }
      longPressHit = hit;
      longPressStart = { x: e.clientX, y: e.clientY };
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(fireLongPress, 520);
    });

    el.richEditor.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch' || !longPressHit) return;
      if (Math.hypot(e.clientX - longPressStart.x, e.clientY - longPressStart.y) > 12) cancelLongPress();
    });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach((evt) => {
      el.richEditor.addEventListener(evt, cancelLongPress);
    });

    el.richEditor.addEventListener('contextmenu', (e) => {
      if (isInlineMediaControl(e.target)) return;
      const hit = closestEditorTarget(e.target);
      if (!hit) return;
      if (Date.now() - lastTouchAt < 1800) {
        e.preventDefault();
        fireLongPress();
      }
    });

    el.richEditor.addEventListener('click', (e) => {
      if (isInlineMediaControl(e.target)) return;
      const hit = closestEditorTarget(e.target);
      if (!hit) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        openEditablePopover(hit);
        return;
      }
      if (Date.now() - lastTouchAt < 1200) {
        e.preventDefault();
        e.stopPropagation();
        if (Date.now() < suppressClickUntil) return;
        showEditorHint(hit.element, '"Long press to edit"', true);
      }
    }, true);

    el.richEditor.addEventListener('mousemove', (e) => {
      if (Date.now() - lastTouchAt < 1200) return;
      if (isInlineMediaControl(e.target)) {
        if (hoveredHitEl) hideEditorHint();
        return;
      }
      const hit = closestEditorTarget(e.target);
      if (!hit) {
        if (hoveredHitEl) hideEditorHint();
        return;
      }
      if (hoveredHitEl !== hit.element) {
        hoveredHitEl = hit.element;
        showEditorHint(hit.element, '"Ctrl + click to edit"', false);
      } else if (el.editHint && !el.editHint.classList.contains('hidden')) {
        positionEditHint(hit.element, el.editHint);
      }
    });

    el.richEditor.addEventListener('mouseleave', () => {
      if (Date.now() - lastTouchAt < 1500) return;
      hideEditorHint();
    });

    window.addEventListener('scroll', hideEditorHint, true);
    window.addEventListener('resize', hideEditorHint);
  }

  function applyEditorCommand(cmd, value, useCss = false) {
    el.richEditor.focus();
    if (useCss) document.execCommand('styleWithCSS', false, true);
    document.execCommand(cmd, false, value);
    GM.renderPreview();
    if (GM.syncEditorToolbar) GM.syncEditorToolbar();
  }

  function syncEmailThemeUI() {
    const stroke = /^#[0-9a-f]{6}$/i.test(state.emailBg || '') ? state.emailBg : '#ffffff';
    const full = /^#[0-9a-f]{6}$/i.test(state.emailFullBg || '') ? state.emailFullBg : '#ffffff';
    const hasStroke = stroke.toLowerCase() !== '#ffffff';
    const hasFull = full.toLowerCase() !== '#ffffff';
    if (el.richEditor) {
      el.richEditor.style.backgroundColor = hasStroke ? stroke : (hasFull ? full : '#ffffff');
      el.richEditor.style.setProperty('--gm-full-bg', full);
      el.richEditor.classList.toggle('gm-fullbg-on', hasFull);
    }
    if (el.tbBgColor) el.tbBgColor.value = stroke;
    if (el.tbFullBgColor) el.tbFullBgColor.value = full;
    if (GM.refreshFullBgRules) GM.refreshFullBgRules();
  }

  function applyEmailTheme(stroke, full) {
    state.emailBg = /^#[0-9a-f]{6}$/i.test(stroke || '') ? stroke : '#ffffff';
    state.emailFullBg = /^#[0-9a-f]{6}$/i.test(full || '') ? full : '#ffffff';
    syncEmailThemeUI();
  }

  function applyEmailBackground(color) {
    applyEmailTheme(color, state.emailFullBg);
    GM.renderPreview();
  }

  function applyEmailFullBackground(color) {
    applyEmailTheme(state.emailBg, color);
    GM.renderPreview();
  }

  /* ---------- Undo / redo history ---------- */
  const editorHistory = { stack: [], index: -1, timer: null };

  function updateUndoRedoButtons() {
    if (el.undoBtn) el.undoBtn.disabled = editorHistory.index <= 0;
    if (el.redoBtn) el.redoBtn.disabled = editorHistory.index >= editorHistory.stack.length - 1;
  }

  function pushEditorHistory(immediate = false) {
    const commit = () => {
      if (!el.richEditor) return;
      const html = el.richEditor.innerHTML;
      if (editorHistory.stack[editorHistory.index] === html) return;
      /* Insert new snapshot; drop oldest when over the 40-state memory cap */
      if (editorHistory.index < editorHistory.stack.length - 1) {
        editorHistory.stack.splice(editorHistory.index + 1);
      }
      editorHistory.stack.push(html);
      if (editorHistory.stack.length > 40) editorHistory.stack.shift();
      editorHistory.index = editorHistory.stack.length - 1;
      updateUndoRedoButtons();
    };
    clearTimeout(editorHistory.timer);
    if (immediate) commit();
    else editorHistory.timer = setTimeout(commit, 280);
  }

  function resetEditorHistory() {
    clearTimeout(editorHistory.timer);
    editorHistory.stack = [el.richEditor.innerHTML];
    editorHistory.index = 0;
    updateUndoRedoButtons();
  }

  function undoEditor() {
    if (editorHistory.index <= 0) return;
    editorHistory.index--;
    el.richEditor.innerHTML = editorHistory.stack[editorHistory.index];
    updateUndoRedoButtons();
    GM.renderPreview();
  }

  function redoEditor() {
    if (editorHistory.index >= editorHistory.stack.length - 1) return;
    editorHistory.index++;
    el.richEditor.innerHTML = editorHistory.stack[editorHistory.index];
    updateUndoRedoButtons();
    GM.renderPreview();
  }

  /* ---------- Smart Compose ---------- */
  /* Extract visible text before the caret without cloning the DOM or forcing layout */
  function getTextBeforeCaret(range) {
    try {
      const pre = document.createRange();
      pre.setStart(el.richEditor, 0);
      pre.setEnd(range.startContainer, range.startOffset);
      return pre.toString();
    } catch {
      return '';
    }
  }

  function getSmartComposeContext() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    if (!el.richEditor.contains(range.startContainer)) return null;

    const before = getTextBeforeCaret(range);
    let rect = range.getBoundingClientRect();
    if (!rect || (rect.left === 0 && rect.top === 0 && rect.width === 0 && rect.height === 0)) {
      const er = el.richEditor.getBoundingClientRect();
      rect = { left: er.left + 18, top: er.top + 18, bottom: er.top + 18, right: er.left + 18 };
    }
    return { before, rect };
  }

  function computeSmartSuggestion() {
    if (!state.smartCompose) return '';
    const context = getSmartComposeContext();
    if (!context) return '';
    const lastSentence = context.before.split(/[.!?](?:\s+|(?=[A-Z]))/).pop() || '';
    const tailMatch = lastSentence.match(/[A-Za-z][A-Za-z0-9,'’\- ]{2,}$/);
    const tail = tailMatch ? tailMatch[0] : '';
    const typed = tail.trimStart().toLowerCase();
    if (typed.length < 3) return '';
    const phrase = GM.SMART_COMPOSE_PHRASES.find(
      (candidate) => candidate.toLowerCase().startsWith(typed) && candidate.toLowerCase() !== typed
    );
    if (!phrase) return '';
    return phrase.slice(tail.trimStart().length);
  }

  function hideSmartHint() {
    state.smartSuggestion = '';
    if (el.smartHint) el.smartHint.classList.add('hidden');
  }

  function updateSmartHint() {
    if (!el.smartHint) return;
    if (!state.smartCompose) {
      hideSmartHint();
      return;
    }
    const context = getSmartComposeContext();
    const suggestion = computeSmartSuggestion();
    if (!context || !suggestion) {
      hideSmartHint();
      return;
    }
    state.smartSuggestion = suggestion;
    el.smartHintText.textContent = suggestion;
    el.smartHint.classList.remove('hidden');

    const rect = context.rect;
    const editorRect = el.richEditor.getBoundingClientRect();
    const hintWidth = Math.min(300, window.innerWidth - 24);
    const left = Math.min(window.innerWidth - hintWidth - 12, Math.max(12, rect.left || editorRect.left));
    const estimatedHeight = 34;
    let top = (rect.bottom || editorRect.top) + 6;
    if (top + estimatedHeight > window.innerHeight - 8) top = Math.max(8, (rect.top || editorRect.top) - estimatedHeight - 6);
    el.smartHint.style.left = `${Math.round(left)}px`;
    el.smartHint.style.top = `${Math.round(top)}px`;
  }

  function acceptSmartSuggestion() {
    if (!state.smartSuggestion) return false;
    const suggestion = state.smartSuggestion;
    document.execCommand('insertText', false, suggestion);
    hideSmartHint();
    GM.renderPreview();
    return true;
  }

  /* ---------- Standalone export helpers ---------- */
  function getEditorHtmlWithBottomSignature(options = {}) {
    let bodyHtml = GM.prepareOutgoingHtml ? GM.prepareOutgoingHtml(el.richEditor.innerHTML, null, options) : el.richEditor.innerHTML;
    if (state.appendSignature) {
      const signatureHtml = GM.getSignatureHtml(state.signature);
      if (signatureHtml && !bodyHtml.includes(SIG_MARKER)) {
        bodyHtml += `<div style="clear:both; display:block; width:100%; margin-top:16px;">${signatureHtml}</div>`;
      }
    }
    const footer = GM.brandKit ? GM.brandKit.getFooterHtml() : '';
    if (footer && !bodyHtml.includes('<!--gm-brand-footer-->')) {
      bodyHtml += `<div style="clear:both; display:block; width:100%;">${footer}</div>`;
    }
    if (GM.applyEmailBackgroundToHtml) {
      bodyHtml = GM.applyEmailBackgroundToHtml(bodyHtml, { emailBg: state.emailBg, emailFullBg: state.emailFullBg });
    }
    return bodyHtml;
  }

  function buildStandaloneGmailHtml() {
    const subject = el.emailSubject?.value || 'G-Mailman Email';
    const theme = GM.resolveEmailThemeColors
      ? GM.resolveEmailThemeColors({ emailBg: state.emailBg, emailFullBg: state.emailFullBg })
      : { hasStroke: false, hasFullBg: false };
    const bg = theme.hasStroke ? theme.stroke : (theme.hasFullBg ? theme.fullBg : '#ffffff');
    return (
      '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8" />\n' +
      `<title>${escapeHtml(subject)}</title>\n</head>\n` +
      `<body style="margin:0; padding:16px; background-color:${bg};">\n${getEditorHtmlWithBottomSignature()}\n</body>\n</html>`
    );
  }

  /* ---------- Pasted HTML sanitizer ---------- */
  function sanitizePastedHtml(html) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    doc.querySelectorAll('script, style, meta, link, iframe, object, embed, base, input, button, select, textarea').forEach((node) => node.remove());
    doc.querySelectorAll('form').forEach((form) => form.replaceWith(...Array.from(form.childNodes)));
    doc.querySelectorAll('*').forEach((node) => {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim();
        if (name.startsWith('on') || name.startsWith('data-') || name === 'class' || name === 'id' || name === 'lang' || name === 'xmlns' || name.startsWith('xmlns:')) {
          node.removeAttribute(attr.name);
        } else if ((name === 'href' || name === 'src' || name === 'xlink:href') && /^\s*(javascript|vbscript|data:text\/html)/i.test(value)) {
          node.removeAttribute(attr.name);
        } else if (name === 'style') {
          const cleaned = value
            .split(';')
            .map((s) => s.trim())
            .filter((s) => s && !/^mso-/i.test(s) && !/^(position\s*:\s*(fixed|sticky)|behavior\s*:)/i.test(s))
            .join('; ');
          if (cleaned) node.setAttribute('style', cleaned); else node.removeAttribute('style');
        }
      });
    });
    return doc.body.innerHTML;
  }

  /* ============================================================
     IMAGE SELECTION MODEL - resize, copy, duplicate, alt, delete
     ============================================================ */
  let overlay = null;
  let selectedImg = null;
  let activeContainer = null;
  let dragState = null;

  function getEditableContainer(node) {
    if (!node || node.nodeType !== 1) return null;
    if (el.richEditor && el.richEditor.contains(node)) return el.richEditor;
    if (el.signaturePreview && el.signaturePreview.contains(node)) return el.signaturePreview;
    return null;
  }

  function buildOverlay() {
    overlay = document.createElement('div');
    overlay.className = 'word-img-resizer hidden';
    overlay.setAttribute('role', 'group');
    overlay.setAttribute('aria-label', 'Selected image actions');
    overlay.innerHTML =
      '<div class="word-resize-handle" data-dir="nw" title="Resize diagonally"></div>' +
      '<div class="word-resize-handle" data-dir="n" title="Resize height"></div>' +
      '<div class="word-resize-handle" data-dir="ne" title="Resize diagonally"></div>' +
      '<div class="word-resize-handle" data-dir="e" title="Resize width"></div>' +
      '<div class="word-resize-handle" data-dir="se" title="Resize diagonally"></div>' +
      '<div class="word-resize-handle" data-dir="s" title="Resize height"></div>' +
      '<div class="word-resize-handle" data-dir="sw" title="Resize diagonally"></div>' +
      '<div class="word-resize-handle" data-dir="w" title="Resize width"></div>' +
      '<div class="image-action-bar">' +
        '<span class="word-resize-badge"></span>' +
        '<button type="button" class="img-act" data-img-action="copy" title="Copy image (Ctrl+C)">COPY</button>' +
        '<button type="button" class="img-act" data-img-action="duplicate" title="Duplicate image">DUPLICATE</button>' +
        '<button type="button" class="img-act" data-img-action="alt" title="Edit alt text">ALT</button>' +
        '<button type="button" class="img-act img-act--danger" data-img-action="delete" title="Delete image (Backspace / Delete)">DELETE</button>' +
      '</div>';
    document.body.appendChild(overlay);
  }

  function positionOverlay() {
    if (!overlay || !selectedImg || !document.body.contains(selectedImg)) {
      hideOverlay();
      return;
    }
    const rect = selectedImg.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      hideOverlay();
      return;
    }
    overlay.style.left = `${rect.left}px`;
    overlay.style.top = `${rect.top}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;
    const badge = overlay.querySelector('.word-resize-badge');
    if (badge) badge.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)} px`;
    /* Flip action bar above the image when close to the viewport bottom */
    overlay.classList.toggle('is-flipped', rect.bottom + 86 > window.innerHeight);
  }

  function selectImage(img) {
    const container = getEditableContainer(img);
    if (!container || !overlay) return;
    selectedImg = img;
    activeContainer = container;
    overlay.classList.remove('hidden');
    overlay.dataset.container = container === el.signaturePreview ? 'signature' : 'editor';
    positionOverlay();
  }

  function hideOverlay() {
    selectedImg = null;
    activeContainer = null;
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.classList.remove('is-flipped');
    }
  }

  function afterImageChanged(container) {
    if (container === el.richEditor) {
      pushEditorHistory(true);
      GM.renderPreview();
    } else if (container === el.signaturePreview) {
      el.signaturePreview.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function deleteSelectedImage() {
    if (!selectedImg) return;
    const container = activeContainer;
    const img = selectedImg;
    const parent = img.parentElement;
    img.remove();
    hideOverlay();
    /* Remove our empty wrapper div (never tables/cells) */
    if (
      parent && parent.tagName === 'DIV' && parent !== el.richEditor && parent !== el.signaturePreview &&
      !parent.textContent.trim() && !parent.querySelector('img')
    ) {
      parent.remove();
    }
    afterImageChanged(container);
    if (container === el.richEditor) GM.showToast('Image removed from the email.', 'info');
  }

  function duplicateSelectedImage() {
    if (!selectedImg) return;
    const container = activeContainer;
    const clone = selectedImg.cloneNode(true);
    clone.removeAttribute('id');
    selectedImg.parentNode.insertBefore(clone, selectedImg.nextSibling);
    afterImageChanged(container);
    selectImage(clone);
    GM.showToast('Image duplicated.', 'success');
  }

  async function imageToPngBlob(img) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 300;
      canvas.height = img.naturalHeight || 200;
      canvas.getContext('2d').drawImage(img, 0, 0);
      return await new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
    } catch {
      return null;
    }
  }

  async function copySelectedImage() {
    if (!selectedImg) return;
    const imgHtml = selectedImg.outerHTML;
    const plain = selectedImg.getAttribute('alt') || selectedImg.getAttribute('src') || 'image';
    try {
      const items = {
        'text/html': new Blob([imgHtml], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      };
      const png = await imageToPngBlob(selectedImg);
      if (png && window.ClipboardItem && ClipboardItem.supports && ClipboardItem.supports('image/png')) {
        items['image/png'] = png;
      }
      await navigator.clipboard.write([new ClipboardItem(items)]);
      GM.showToast('Image copied. Paste it here or into another draft with Ctrl+V.', 'success');
    } catch {
      GM.showToast('Clipboard was blocked. Use DUPLICATE or copy from the image’s right-click menu.', 'warning');
    }
  }

  function editSelectedImageAlt() {
    if (!selectedImg) return;
    const current = selectedImg.getAttribute('alt') || '';
    const next = prompt('Describe this image (alt text for accessibility):', current);
    if (next === null) return;
    const container = activeContainer;
    selectedImg.setAttribute('alt', next.trim());
    afterImageChanged(container);
    GM.showToast('Alt text updated.', 'success');
  }

  function setupImageTools() {
    buildOverlay();

    document.addEventListener('mousedown', (e) => {
      const handle = e.target.closest('.word-resize-handle');
      if (handle && selectedImg) {
        e.preventDefault();
        e.stopPropagation();
        const rect = selectedImg.getBoundingClientRect();
        handle.classList.add('is-active');
        dragState = {
          dir: handle.dataset.dir,
          handle,
          startX: e.clientX,
          startY: e.clientY,
          startW: rect.width,
          startH: rect.height,
          aspect: rect.height > 0 ? rect.width / rect.height : 1,
        };
        return;
      }

      if (overlay.contains(e.target)) return; /* action buttons keep image selected */

      if (e.target && e.target.tagName === 'IMG' && getEditableContainer(e.target)) {
        selectImage(e.target);
        return;
      }

      hideOverlay();
    }, true);

    /* Action bar clicks (Copy / Duplicate / Alt / Delete) */
    overlay.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-img-action]');
      if (!btn) return;
      const action = btn.dataset.imgAction;
      if (action === 'delete') deleteSelectedImage();
      else if (action === 'duplicate') duplicateSelectedImage();
      else if (action === 'copy') copySelectedImage();
      else if (action === 'alt') editSelectedImageAlt();
    });

    /* Keyboard: Backspace/Delete removes the selected image, Ctrl/Cmd+C copies it */
    document.addEventListener('keydown', (e) => {
      if (!selectedImg) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        e.stopPropagation();
        deleteSelectedImage();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.toString().trim()) return; /* normal text copy */
        e.preventDefault();
        copySelectedImage();
        return;
      }
      if (e.key === 'Escape') hideOverlay();
    }, true);

    document.addEventListener('mousemove', (e) => {
      if (!dragState || !selectedImg) return;
      e.preventDefault();

      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const dir = dragState.dir;
      const minSize = 20;

      let newW = dragState.startW;
      let newH = dragState.startH;

      const isCorner = dir.length === 2;
      const affectsX = dir.includes('e') || dir.includes('w');
      const affectsY = dir.includes('n') || dir.includes('s');

      if (affectsX) newW = Math.max(minSize, dragState.startW + (dir.includes('e') ? dx : -dx));
      if (affectsY) newH = Math.max(minSize, dragState.startH + (dir.includes('s') ? dy : -dy));

      /* Corner drag scales proportionally by default (hold Shift for free stretch) */
      if (isCorner && !e.shiftKey) {
        const scaleW = newW / dragState.startW;
        const scaleH = newH / dragState.startH;
        const scale = Math.abs(scaleW - 1) >= Math.abs(scaleH - 1) ? scaleW : scaleH;
        newW = Math.max(minSize, dragState.startW * scale);
        newH = Math.max(minSize, newW / (dragState.aspect || 1));
      }

      const wPx = Math.round(newW);
      const hPx = Math.round(newH);

      selectedImg.setAttribute('width', String(wPx));
      selectedImg.style.width = `${wPx}px`;
      selectedImg.style.maxWidth = '100%';

      if (isCorner && !e.shiftKey) {
        selectedImg.removeAttribute('height');
        selectedImg.style.height = 'auto';
      } else {
        selectedImg.setAttribute('height', String(hPx));
        selectedImg.style.height = `${hPx}px`;
      }

      positionOverlay();
    });

    document.addEventListener('mouseup', () => {
      if (!dragState) return;
      dragState.handle.classList.remove('is-active');
      const finishedContainer = activeContainer;
      dragState = null;
      positionOverlay();
      if (finishedContainer) afterImageChanged(finishedContainer);
    });

    window.addEventListener('scroll', positionOverlay, true);
    window.addEventListener('resize', positionOverlay);
    el.richEditor?.addEventListener('input', positionOverlay);
    el.signaturePreview?.addEventListener('input', positionOverlay);
  }

  /* ---------- Discard draft ---------- */
  /* Keep the current draft across a same-tab broker sign-in redirect */
  function saveSessionDraft() {
    try {
      sessionStorage.setItem(GM.STORAGE_KEYS.SESSION_DRAFT, JSON.stringify({
        html: el.richEditor.innerHTML,
        subject: el.emailSubject.value,
        cc: el.ccInput ? el.ccInput.value : '',
        bcc: el.bccInput ? el.bccInput.value : '',
        emailBg: state.emailBg || '#ffffff',
        emailFullBg: state.emailFullBg || '#ffffff',
        attachments: state.attachments || [],
        activeDraftId: state.activeDraftId || '',
        savedAt: Date.now(),
      }));
    } catch { /* storage unavailable */ }
  }

  function restoreSessionDraft() {
    let raw = '';
    try {
      raw = sessionStorage.getItem(GM.STORAGE_KEYS.SESSION_DRAFT) || '';
      if (raw) sessionStorage.removeItem(GM.STORAGE_KEYS.SESSION_DRAFT);
    } catch { return false; }
    if (!raw) return false;
    try {
      const draft = JSON.parse(raw);
      if (!draft || typeof draft.html !== 'string') return false;
      el.emailSubject.value = typeof draft.subject === 'string' ? draft.subject : '';
      el.richEditor.innerHTML = draft.html;
      if (typeof draft.cc === 'string') {
        if (el.ccInput) el.ccInput.value = draft.cc;
        state.cc = draft.cc;
      }
      if (typeof draft.bcc === 'string') {
        if (el.bccInput) el.bccInput.value = draft.bcc;
        state.bcc = draft.bcc;
      }
      applyEmailTheme(draft.emailBg || '#ffffff', draft.emailFullBg || '#ffffff');
      if (GM.restoreAttachments) GM.restoreAttachments(Array.isArray(draft.attachments) ? draft.attachments : []);
      if (GM.pruneOrphanAttachments) GM.pruneOrphanAttachments();
      state.activeDraftId = typeof draft.activeDraftId === 'string' ? draft.activeDraftId : '';
      if (GM.renderDraftsList) GM.renderDraftsList();
      state.activeTemplate = '';
      state.activeTheme = null;
      GM.renderTemplateChoices();
      resetEditorHistory();
      return true;
    } catch {
      return false;
    }
  }

  function discardDraft() {
    if (!confirm('Permanently discard this draft? The message, subject, Cc/Bcc, attachments, and send options will be cleared. This cannot be undone.')) return;
    hideOverlay();
    closeAllPopovers();
    if (GM.clearAttachments) GM.clearAttachments();
    el.richEditor.innerHTML = '';
    el.emailSubject.value = '';
    el.ccInput.value = '';
    el.bccInput.value = '';
    state.cc = '';
    state.bcc = '';
    state.confidential.enabled = false;
    state.confidential.passcode = '';
    el.confidentialToggle.checked = false;
    el.confidentialPasscode.value = '';
    el.confidentialOptions.classList.add('hidden');
    applyEmailTheme('#ffffff', '#ffffff');
    state.activeTemplate = '';
    state.activeTheme = null;
    GM.renderTemplateChoices();
    state.activeDraftId = '';
    if (GM.renderDraftsList) GM.renderDraftsList();
    resetEditorHistory();
    GM.renderPreview();
    GM.showToast('Draft discarded. Pick a template or start typing a fresh message.', 'info');
  }

  /* ---------- Event wiring ---------- */
  function initComposer() {
    /* Follow the caret inside the editor so insertions from ribbon tabs land where expected */
    document.addEventListener('selectionchange', trackEditorSelection);

    /* Standard toolbar commands - mousedown keeps editor selection, click handles keyboard activation */
    el.toolbarCmdBtns.forEach((btn) => {
      const run = () => {
        applyEditorCommand(btn.dataset.cmd, null);
        pushEditorHistory(false);
      };
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        run();
      });
      btn.addEventListener('click', (e) => {
        if (e.detail === 0) run();
      });
    });

    el.tbBlockFormat.addEventListener('change', () => {
      applyEditorCommand('formatBlock', el.tbBlockFormat.value);
      pushEditorHistory(false);
    });

    el.tbLetterStyle?.addEventListener('change', (e) => {
      const mode = e.target.value;
      if (!mode) return;
      el.richEditor.focus();
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
        saveEditorSelection();
        const styleMap = {
          normal: 'text-transform:none; letter-spacing:normal; font-variant:normal; text-shadow:none;',
          'uppercase-wide': 'text-transform:uppercase; letter-spacing:2.5px; font-weight:700;',
          'uppercase-tight': 'text-transform:uppercase; letter-spacing:0.6px; font-weight:800;',
          'small-caps': 'font-variant:small-caps; letter-spacing:1px;',
          shadow: 'text-shadow:0 2px 6px rgba(23,23,23,0.3);',
        };
        insertHtmlAtCaret(`<span style="${styleMap[mode] || ''}">${escapeHtml(sel.toString())}</span>`);
        pushEditorHistory(true);
      }
      e.target.value = '';
    });

    el.tbTextColor.addEventListener('input', () => applyEditorCommand('foreColor', el.tbTextColor.value, true));
    el.tbHighlightColor.addEventListener('input', () => applyEditorCommand('hiliteColor', el.tbHighlightColor.value, true));
    el.tbBgColor.addEventListener('input', () => applyEmailBackground(el.tbBgColor.value));
    el.tbClearBg.addEventListener('click', () => {
      applyEmailBackground('#ffffff');
      GM.showToast('Stroke color reset to white.', 'info');
    });
    el.tbFullBgColor?.addEventListener('input', () => applyEmailFullBackground(el.tbFullBgColor.value));
    el.tbClearFullBg?.addEventListener('click', () => {
      applyEmailFullBackground('#ffffff');
      GM.showToast('Full background reset to white.', 'info');
    });

    el.tbRemoveFormat.addEventListener('mousedown', (e) => {
      e.preventDefault();
      applyEditorCommand('removeFormat', null);
    });
    el.tbRemoveFormat.addEventListener('click', (e) => {
      if (e.detail === 0) applyEditorCommand('removeFormat', null);
    });

    const insertNameToken = () => {
      insertHtmlAtCaret('{{name}}');
      pushEditorHistory(true);
    };
    el.tbNameBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      insertNameToken();
    });
    el.tbNameBtn.addEventListener('click', (e) => {
      if (e.detail === 0) insertNameToken();
    });

    const insertSavedSignature = () => GM.insertSignatureNow?.();
    el.tbSignatureBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      insertSavedSignature();
    });
    el.tbSignatureBtn.addEventListener('click', (e) => {
      if (e.detail === 0) insertSavedSignature();
    });

    /* Popover toggles */
    el.tbLinkBtn.addEventListener('click', () => {
      const selText = window.getSelection()?.toString() || '';
      el.linkTextInput.value = selText;
      el.linkUrlInput.value = '';
      togglePopover(el.popoverLink);
      if (!el.popoverLink.classList.contains('hidden')) el.linkUrlInput.focus();
    });

    el.tbCtaBtn.addEventListener('click', () => {
      el.ctaLabelInput.value = '';
      el.ctaUrlInput.value = '';
      el.ctaAlignSelect.value = 'center';
      togglePopover(el.popoverButton);
      if (!el.popoverButton.classList.contains('hidden')) el.ctaLabelInput.focus();
    });

    el.tbImgBtn.addEventListener('click', () => {
      el.imgFileInput.value = '';
      el.imgUrlInput.value = '';
      el.imgAltInput.value = 'Publication material';
      el.imgSizeSelect.value = 'full';
      el.imgAlignSelect.value = 'center';
      togglePopover(el.popoverImage);
    });

    el.tbOverlayImgBtn?.addEventListener('click', () => togglePopover(el.popoverOverlayImage));

    el.tbDriveBtn.addEventListener('click', () => {
      togglePopover(el.popoverDrive);
      if (!el.popoverDrive.classList.contains('hidden')) el.driveUrlInput.focus();
    });

    el.tbBlocksBtn?.addEventListener('click', () => togglePopover(el.popoverBlocks));

    el.popoverCloseBtns.forEach((btn) => btn.addEventListener('click', closeAllPopovers));

    /* Insert or edit hyperlink */
    el.confirmLinkBtn.addEventListener('click', () => {
      const editing = editLinkEl;
      const text = el.linkTextInput.value.trim() || el.linkUrlInput.value.trim();
      const url = el.linkUrlInput.value.trim();
      if (!url) {
        GM.showToast('Please enter a link URL.', 'error');
        return;
      }
      const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
      if (editing) {
        editing.setAttribute('href', normalizedUrl);
        editing.textContent = text || normalizedUrl;
        if (!editing.getAttribute('target')) editing.setAttribute('target', '_blank');
        pushEditorHistory(true);
        GM.renderPreview();
        closeAllPopovers();
        return;
      }
      const safeUrl = escapeHtml(normalizedUrl);
      insertHtmlAtCaret(`<a href="${safeUrl}" target="_blank" style="color: #2563EB; text-decoration: underline;">${escapeHtml(text)}</a>`);
      pushEditorHistory(true);
      closeAllPopovers();
    });

    /* Insert or edit CTA button */
    el.confirmCtaBtn.addEventListener('click', () => {
      const editing = editCtaEl;
      const label = el.ctaLabelInput.value.trim() || 'Open Form';
      const url = el.ctaUrlInput.value.trim();
      const color = el.ctaColorSelect.value || '#CA3535';
      const align = el.ctaAlignSelect.value || 'center';
      if (!url) {
        GM.showToast('Please enter a form or link URL for the button.', 'error');
        return;
      }
      const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
      if (editing) {
        editing.setAttribute('href', normalizedUrl);
        editing.textContent = label;
        editing.setAttribute('data-gm-cta', '1');
        if (String(color).toUpperCase() !== String(editCtaOriginalColor || '').toUpperCase()) {
          editing.style.backgroundColor = color;
          editing.style.color = '#ffffff';
        }
        applyButtonAlignment(editing, align);
        pushEditorHistory(true);
        GM.renderPreview();
        closeAllPopovers();
        return;
      }
      const safeUrl = escapeHtml(normalizedUrl);
      const btnHtml = `<div style="text-align: ${escapeHtml(align)}; margin: 14px 0;"><a href="${safeUrl}" target="_blank" data-gm-cta="1" style="display: inline-block; background-color: ${escapeHtml(color)}; color: #ffffff; font-size: 14px; font-weight: 700; text-decoration: none; padding: 12px 26px; border-radius: 8px;">${escapeHtml(label)}</a></div>`;
      insertHtmlAtCaret(btnHtml);
      el.ctaLabelInput.value = '';
      el.ctaUrlInput.value = '';
      pushEditorHistory(true);
      closeAllPopovers();
    });

    /* Insert or edit image (file, URL, or Drive ID) */
    el.confirmImgBtn.addEventListener('click', async () => {
      const editing = editImageEl;
      const file = el.imgFileInput.files?.[0];
      const rawUrlOrId = el.imgUrlInput.value.trim();
      const altRaw = el.imgAltInput.value.trim() || 'Publication material';
      const alt = escapeHtml(altRaw);
      const size = el.imgSizeSelect ? el.imgSizeSelect.value : 'full';
      const align = el.imgAlignSelect ? el.imgAlignSelect.value : 'center';

      if (editing) {
        let nextSrc = editImageOriginal.src || editing.getAttribute('src') || '';
        if (file) {
          try {
            nextSrc = await GM.fileToResizedDataUrl(file);
          } catch {
            GM.showToast('Could not read the selected image file.', 'error');
            return;
          }
        } else if (rawUrlOrId && rawUrlOrId !== nextSrc) {
          nextSrc = GM.resolveImageSource(rawUrlOrId);
        }
        if (!nextSrc) {
          GM.showToast('Choose an image file or enter an image URL / Drive ID.', 'error');
          return;
        }
        editing.setAttribute('src', nextSrc);
        editing.setAttribute('alt', altRaw);
        if (size !== editImageOriginal.size) {
          const maxWidth = size === 'small' ? '240px' : size === 'medium' ? '400px' : '560px';
          editing.style.width = '100%';
          editing.style.maxWidth = maxWidth;
          editing.style.height = 'auto';
          editing.removeAttribute('height');
        }
        if (size !== editImageOriginal.size || align !== editImageOriginal.align) {
          const margin = align === 'center' ? '0 auto' : align === 'right' ? '0 0 0 auto' : '0';
          const parent = editing.parentElement;
          if (parent && parent.tagName === 'DIV' && parent !== el.richEditor && parent.children.length === 1) {
            parent.style.textAlign = align;
            editing.style.margin = margin;
            if (size !== editImageOriginal.size) editing.style.display = 'block';
          } else {
            editing.style.display = 'block';
            editing.style.margin = margin;
          }
        }
        el.imgFileInput.value = '';
        el.imgUrlInput.value = '';
        pushEditorHistory(true);
        GM.renderPreview();
        closeAllPopovers();
        return;
      }

      let src = '';
      if (file) {
        try {
          src = await GM.fileToResizedDataUrl(file);
        } catch {
          GM.showToast('Could not read the selected image file.', 'error');
          return;
        }
      } else if (rawUrlOrId) {
        src = GM.resolveImageSource(rawUrlOrId);
      } else {
        GM.showToast('Choose an image file or enter an image URL / Drive ID.', 'error');
        return;
      }

      const maxWidth = size === 'small' ? '240px' : size === 'medium' ? '400px' : '560px';
      const margin = align === 'center' ? '0 auto' : align === 'right' ? '0 0 0 auto' : '0';
      const imgHtml = `<div style="margin: 12px 0; text-align: ${escapeHtml(align)};"><img src="${escapeHtml(src)}" alt="${alt}" style="width: 100%; max-width: ${maxWidth}; border-radius: 8px; display: block; margin: ${margin};"></div>`;
      insertHtmlAtCaret(imgHtml);
      el.imgFileInput.value = '';
      el.imgUrlInput.value = '';
      pushEditorHistory(true);
      closeAllPopovers();
    });

    /* Insert text-over-image banner */
    el.confirmOverlayImgBtn?.addEventListener('click', () => {
      const heading = el.overlayHeadingInput?.value || "YOU'RE INVITED, {{name}}!";
      const subtext = el.overlaySubtextInput?.value || '';
      const textColor = el.overlayTextColor?.value || '#ffffff';
      const scrim = el.overlayScrimSelect?.value || '0.45';

      const insertOverlayBanner = (bgSrc) => {
        if (!bgSrc) return;
        const overlayCss = scrim !== '0'
          ? `linear-gradient(rgba(0,0,0,${scrim}), rgba(0,0,0,${scrim})), url('${bgSrc}')`
          : `url('${bgSrc}')`;
        const html =
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 14px 0;">` +
            `<tr><td class="gm-overlay-banner" background="${escapeHtml(bgSrc)}" style="background-image: ${overlayCss}; background-size: cover; background-position: center; border-radius: 12px; padding: 48px 24px; text-align: center; color: ${escapeHtml(textColor)}; text-shadow: 0 2px 8px rgba(0,0,0,0.65);">` +
              `<h2 style="margin: 0 0 8px 0; font-size: 26px; font-weight: 800; color: ${escapeHtml(textColor)};">${escapeHtml(heading)}</h2>` +
              `<p style="margin: 0; font-size: 15px; color: ${escapeHtml(textColor)};">${escapeHtml(subtext)}</p>` +
            `</td></tr>` +
          `</table><p><br></p>`;
        insertHtmlAtCaret(html);
        pushEditorHistory(true);
        closeAllPopovers();
      };

      const file = el.overlayImgFile?.files?.[0];
      if (file) {
        GM.fileToResizedDataUrl(file, 1200)
          .then((dataUrl) => insertOverlayBanner(dataUrl))
          .catch(() => GM.showToast('Could not read the selected image file.', 'error'));
      } else {
        const rawUrl = (el.overlayImgUrl?.value || '').trim();
        const resolved = /^[a-zA-Z0-9_-]{20,}$/.test(rawUrl) ? GM.driveImgUrl(rawUrl) : rawUrl;
        insertOverlayBanner(resolved || GM.assets.overlayDefault);
      }
    });

    /* Insert Google Drive file */
    el.confirmDriveBtn.addEventListener('click', () => {
      const raw = el.driveUrlInput.value.trim();
      const driveId = GM.parseDriveId(raw);
      if (!driveId) {
        GM.showToast('Paste a valid Google Drive link or file ID.', 'error');
        return;
      }
      const title = el.driveTitleInput.value.trim() || 'Google Drive File';
      const mode = el.driveModeSelect.value;
      const isImage = /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(raw) || /banner|poster|photo|image|pubmat/i.test(title);
      const useImage = mode === 'image' || (mode === 'auto' && isImage);
      let html = '';

      if (useImage) {
        html = `<div style="margin: 12px 0; text-align: center;"><img src="${escapeHtml(GM.driveImgUrl(driveId))}" alt="${escapeHtml(title)}" style="width: 100%; max-width: 560px; border-radius: 8px; display: block; margin: 0 auto;"${GM.IMG_ONERROR}></div>`;
      } else if (mode === 'link') {
        html = `<p style="margin: 12px 0; font-size: 14px;"><a href="https://drive.google.com/file/d/${escapeHtml(driveId)}/view" target="_blank" style="color: #2563EB; font-weight: 600; text-decoration: underline;">${escapeHtml(title)}</a></p>`;
      } else {
        const icon = /\.(xlsx?|csv)(\?|$)/i.test(raw) ? '▦' : /\.(pptx?)(\?|$)/i.test(raw) ? '▤' : /\.pdf(\?|$)/i.test(raw) ? '▣' : '▧';
        html =
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 14px 0; background: #f6f6f7; border: 1px solid #e5e5e5; border-radius: 10px;">` +
            `<tr><td width="52" valign="top" style="padding: 14px 0 14px 14px; font-size: 24px; color: #CA3535;">${icon}</td>` +
            `<td valign="top" style="padding: 14px; font-family: Arial, Helvetica, sans-serif;"><div style="font-size: 14px; font-weight: 700; color: #171717;">${escapeHtml(title)}</div><div style="font-size: 12px; color: #6b7280; margin: 4px 0 8px 0;">Google Drive file</div><a href="https://drive.google.com/file/d/${escapeHtml(driveId)}/view" target="_blank" style="display: inline-block; background: #171717; color: #ffffff; font-size: 12px; font-weight: 700; text-decoration: none; padding: 7px 14px; border-radius: 6px;">Open in Google Drive →</a></td></tr>` +
          `</table>`;
      }
      insertHtmlAtCaret(html);
      el.driveUrlInput.value = '';
      el.driveTitleInput.value = '';
      pushEditorHistory(true);
      closeAllPopovers();
      GM.showToast('Google Drive file inserted.', 'success');
    });

    /* Recipient strip + Cc/Bcc */
    el.ccBccToggle.addEventListener('click', () => {
      const isHidden = el.ccBccFields.classList.contains('hidden');
      el.ccBccFields.classList.toggle('hidden', !isHidden);
      if (isHidden && el.ccInput) el.ccInput.focus();
    });
    [el.ccInput, el.bccInput].forEach((input) => {
      if (!input) return;
      input.addEventListener('input', () => {
        state.cc = el.ccInput.value;
        state.bcc = el.bccInput.value;
        GM.schedulePreviewRender();
      });
    });

    /* Smart Compose switch */
    el.smartComposeToggle.addEventListener('change', () => {
      state.smartCompose = el.smartComposeToggle.checked;
      GM.savePrefs();
      if (!state.smartCompose) hideSmartHint();
      else updateSmartHint();
      GM.showToast(state.smartCompose ? 'Smart Compose enabled.' : 'Smart Compose disabled.', 'info');
    });

    /* Confidential Mode */
    el.confidentialToggle.addEventListener('change', () => {
      state.confidential.enabled = el.confidentialToggle.checked;
      el.confidentialOptions.classList.toggle('hidden', !state.confidential.enabled);
      GM.renderPreview();
    });
    el.confidentialExpiry.addEventListener('change', () => {
      state.confidential.expiry = el.confidentialExpiry.value;
      GM.renderPreview();
    });
    el.confidentialPasscode.addEventListener('input', () => {
      state.confidential.passcode = el.confidentialPasscode.value;
      GM.schedulePreviewRender();
    });

    /* Undo / redo buttons + discard + inspect */
    el.undoBtn?.addEventListener('click', undoEditor);
    el.redoBtn?.addEventListener('click', redoEditor);
    el.discardDraftBtn?.addEventListener('click', discardDraft);

    /* Rich editor: paste (images + sanitized HTML) */
    el.richEditor.addEventListener('paste', async (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imageItem = items.find((it) => it.type.startsWith('image/'));
      if (imageItem) {
        e.preventDefault();
        const file = imageItem.getAsFile();
        if (!file) return;
        try {
          const dataUrl = await GM.fileToResizedDataUrl(file);
          const imgHtml = `<div style="margin: 12px 0; text-align: center;"><img src="${escapeHtml(dataUrl)}" alt="Pasted image" style="width: 100%; max-width: 560px; border-radius: 8px; display: block; margin: 0 auto;"></div>`;
          insertHtmlAtCaret(imgHtml);
          pushEditorHistory(true);
          GM.showToast('Pasted image into the email.', 'success');
        } catch {
          GM.showToast('Could not read the pasted image.', 'error');
        }
        return;
      }

      const html = e.clipboardData?.getData('text/html');
      if (!html) return;
      e.preventDefault();
      insertHtmlAtCaret(sanitizePastedHtml(html));
      pushEditorHistory(true);
    });

    /* Rich editor: drag & drop images */
    el.richEditor.addEventListener('drop', async (e) => {
      const file = Array.from(e.dataTransfer?.files || []).find((f) => f.type.startsWith('image/'));
      if (!file) return;
      e.preventDefault();
      try {
        const dataUrl = await GM.fileToResizedDataUrl(file);
        const imgHtml = `<div style="margin: 12px 0; text-align: center;"><img src="${escapeHtml(dataUrl)}" alt="${escapeHtml(file.name)}" style="width: 100%; max-width: 560px; border-radius: 8px; display: block; margin: 0 auto;"></div>`;
        insertHtmlAtCaret(imgHtml);
        pushEditorHistory(true);
        GM.showToast('Inserted dropped image.', 'success');
      } catch {
        GM.showToast('Could not read the dropped image.', 'error');
      }
    });

    el.richEditor.addEventListener('dragover', (e) => {
      if (Array.from(e.dataTransfer?.types || []).includes('Files')) e.preventDefault();
    });

    el.richEditor.addEventListener('input', () => {
      GM.schedulePreviewRender();
      pushEditorHistory(false);
    });

    el.richEditor.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undoEditor();
        return;
      }
      if ((mod && key === 'y') || (mod && e.shiftKey && key === 'z')) {
        e.preventDefault();
        redoEditor();
        return;
      }
      if (e.key === 'Tab') {
        if (state.smartSuggestion) {
          e.preventDefault();
          acceptSmartSuggestion();
          pushEditorHistory(true);
          return;
        }
        if (GM.editorFormat && GM.editorFormat.adjustIndent) {
          e.preventDefault();
          GM.editorFormat.adjustIndent(e.shiftKey ? -1 : 1);
        }
        return;
      }
      if (mod && key === 'm' && GM.editorFormat && GM.editorFormat.adjustIndent) {
        e.preventDefault();
        GM.editorFormat.adjustIndent(e.shiftKey ? -1 : 1);
        return;
      }
      if (e.key === 'Escape') {
        hideSmartHint();
        closeAllPopovers();
      }
    });

    el.richEditor.addEventListener('blur', hideSmartHint);
    el.richEditor.addEventListener('scroll', hideSmartHint);

    /* Draft export / import / copy for Gmail */
    el.exportDraftBtn?.addEventListener('click', () => {
      const payload = {
        version: 4,
        app: 'G-Mailman',
        exportedAt: new Date().toISOString(),
        subject: el.emailSubject?.value || '',
        cc: el.ccInput?.value || '',
        bcc: el.bccInput?.value || '',
        emailBg: state.emailBg || '#ffffff',
        emailFullBg: state.emailFullBg || '#ffffff',
        html: el.richEditor.innerHTML,
        attachments: state.attachments || [],
      };
      GM.downloadTextFile(`gmailman-draft-${Date.now()}.json`, JSON.stringify(payload, null, 2), 'application/json');
      GM.showToast('Editable draft (.json) exported.', 'success');
    });

    el.exportHtmlBtn?.addEventListener('click', async () => {
      if (GM.ensureAllPdfPreviews) {
        try { await GM.ensureAllPdfPreviews(state.attachments); } catch { /* fall back to cards */ }
      }
      GM.downloadTextFile(`gmailman-email-${Date.now()}.html`, buildStandaloneGmailHtml(), 'text/html');
      GM.showToast('Ready-to-send Gmail HTML (.html) exported.', 'success');
    });

    el.copyGmailBtn?.addEventListener('click', async () => {
      const html = getEditorHtmlWithBottomSignature({ inlinePdfImages: false });
      const tmpDiv = document.createElement('div');
      tmpDiv.innerHTML = html;
      const plain = tmpDiv.innerText || el.richEditor.innerText;
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' }),
          }),
        ]);
        GM.showToast('Copied. Open Gmail Compose and press Ctrl+V.', 'success');
      } catch {
        GM.showToast('Clipboard was blocked. Use Export HTML instead.', 'warning');
      }
    });

    el.importDesignInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        if (file.name.toLowerCase().endsWith('.json')) {
          try {
            const data = JSON.parse(text);
            if (el.emailSubject && typeof data.subject === 'string') el.emailSubject.value = data.subject;
            if (typeof data.html === 'string') el.richEditor.innerHTML = data.html;
            if (typeof data.cc === 'string') el.ccInput.value = data.cc;
            if (typeof data.bcc === 'string') el.bccInput.value = data.bcc;
            if (data.emailBg || data.emailFullBg) applyEmailTheme(data.emailBg || '#ffffff', data.emailFullBg || '#ffffff');
            if (GM.restoreAttachments) GM.restoreAttachments(Array.isArray(data.attachments) ? data.attachments : []);
            if (GM.pruneOrphanAttachments) GM.pruneOrphanAttachments();
            state.activeDraftId = '';
            if (GM.renderDraftsList) GM.renderDraftsList();
            resetEditorHistory();
            GM.renderPreview();
            GM.showToast('Draft imported.', 'success');
          } catch {
            GM.showToast('Invalid JSON draft file.', 'error');
          }
        } else {
          const parsed = new DOMParser().parseFromString(text, 'text/html');
          el.richEditor.innerHTML = sanitizePastedHtml(parsed.body ? parsed.body.innerHTML : text);
          if (GM.clearAttachments) GM.clearAttachments();
          state.activeDraftId = '';
          if (GM.renderDraftsList) GM.renderDraftsList();
          pushEditorHistory(true);
          GM.renderPreview();
          GM.showToast('HTML email design imported.', 'success');
        }
        e.target.value = '';
      };
      reader.readAsText(file);
    });

    resetEditorHistory();
    setupImageTools();
    initInlineEditGestures();
  }

  Object.assign(GM, {
    initComposer,
    insertHtmlAtCaret,
    pushEditorHistory,
    resetEditorHistory,
    closeAllPopovers,
    applyEmailBackground,
    applyEmailFullBackground,
    applyEmailTheme,
    syncEmailThemeUI,
    hideSmartHint,
    updateSmartHint,
    saveSessionDraft,
    restoreSessionDraft,
    discardDraft,
    restoreEditorSelection,
  });
})();
