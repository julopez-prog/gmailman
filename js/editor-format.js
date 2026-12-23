/* ============================================================
   G-MAILMAN - WORD-STYLE EDITOR FORMATTING
   Fonts, pixel font sizes, colors, compact paragraph controls,
   line and letter spacing, tables, and Tab indentation.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  if (!state || !el) return;

  const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  const LINE_SPACINGS = [
    ['1', 'Single (1.0)'],
    ['1.15', '1.15'],
    ['1.3', '1.3'],
    ['1.5', '1.5'],
    ['1.7', '1.7'],
    ['2', 'Double (2.0)'],
    ['2.5', '2.5'],
    ['3', '3.0'],
  ];
  const LETTER_SPACINGS = [
    ['-1', 'Tight (-1 px)'],
    ['-0.5', 'Slightly tight (-0.5 px)'],
    ['0', 'Normal (0 px)'],
    ['0.5', 'Slightly wide (0.5 px)'],
    ['1', 'Wide (1 px)'],
    ['1.5', 'Wider (1.5 px)'],
    ['2', 'Extra wide (2 px)'],
    ['3', 'Loose (3 px)'],
    ['4', 'Extra loose (4 px)'],
  ];
  const BULLET_STYLES = [
    ['disc', 'Disc / standard bullet'],
    ['circle', 'Open circle'],
    ['square', 'Square bullet'],
    ['none', 'No bullet'],
  ];
  const NUMBER_STYLES = [
    ['decimal', '1. 2. 3.  Decimal', 'decimal'],
    ['lower-alpha', 'a. b. c.  Lower letter', 'lower-alpha'],
    ['upper-alpha', 'A. B. C.  Upper letter', 'upper-alpha'],
    ['lower-roman', 'i. ii. iii.  Lower Roman', 'lower-roman'],
    ['upper-roman', 'I. II. III.  Upper Roman', 'upper-roman'],
  ];

  const FONT_GROUPS = [
    {
      label: 'Word fonts',
      fonts: [
        ['Aptos (Body)', 'Aptos, Calibri, Arial, sans-serif'],
        ['Aptos Display', '"Aptos Display", Calibri, Arial, sans-serif'],
        ['Aptos Narrow', '"Aptos Narrow", Calibri, Arial, sans-serif'],
        ['Aptos Mono', '"Aptos Mono", Consolas, monospace'],
        ['Calibri (Body)', 'Calibri, Arial, sans-serif'],
        ['Calibri Light', '"Calibri Light", Calibri, Arial, sans-serif'],
        ['Cambria', 'Cambria, Georgia, serif'],
        ['Cambria Math', '"Cambria Math", Cambria, Georgia, serif'],
        ['Agency FB', '"Agency FB", Arial, sans-serif'],
        ['Algerian', 'Algerian, Georgia, serif'],
        ['Arial', 'Arial, Helvetica, sans-serif'],
        ['Arial Black', '"Arial Black", Arial, sans-serif'],
        ['Arial Narrow', '"Arial Narrow", Arial, sans-serif'],
        ['Arial Rounded MT Bold', '"Arial Rounded MT Bold", Arial, sans-serif'],
        ['Bahnschrift', 'Bahnschrift, "Segoe UI", sans-serif'],
        ['Baskerville', 'Baskerville, "Baskerville Old Face", Georgia, serif'],
        ['Bauhaus 93', '"Bauhaus 93", "Century Gothic", sans-serif'],
        ['Bell MT', '"Bell MT", Georgia, serif'],
        ['Berlin Sans FB', '"Berlin Sans FB", Arial, sans-serif'],
        ['Bernard MT Condensed', '"Bernard MT Condensed", Impact, serif'],
        ['Blackadder ITC', '"Blackadder ITC", "Old English Text MT", cursive'],
        ['Bodoni MT', '"Bodoni MT", Didot, Georgia, serif'],
        ['Bodoni MT Condensed', '"Bodoni MT Condensed", "Bodoni MT", Georgia, serif'],
        ['Bodoni MT Poster Compressed', '"Bodoni MT Poster Compressed", "Bodoni MT", Georgia, serif'],
        ['Book Antiqua', '"Book Antiqua", Palatino, Georgia, serif'],
        ['Bookman Old Style', '"Bookman Old Style", Georgia, serif'],
        ['Braggadocio', 'Braggadocio, Impact, sans-serif'],
        ['Britannic Bold', '"Britannic Bold", "Arial Black", sans-serif'],
        ['Broadway', 'Broadway, "Broadway", sans-serif'],
        ['Brush Script MT', '"Brush Script MT", "Segoe Script", cursive'],
        ['Calisto MT', '"Calisto MT", Georgia, serif'],
        ['Candara', 'Candara, Calibri, sans-serif'],
        ['Castellar', 'Castellar, Georgia, serif'],
        ['Centaur', 'Centaur, "Book Antiqua", serif'],
        ['Century', 'Century, Georgia, serif'],
        ['Century Gothic', '"Century Gothic", "Trebuchet MS", sans-serif'],
        ['Century Schoolbook', '"Century Schoolbook", Georgia, serif'],
        ['Chiller', 'Chiller, "Segoe Print", cursive'],
        ['Colonna MT', '"Colonna MT", Georgia, serif'],
        ['Comic Sans MS', '"Comic Sans MS", "Comic Sans", cursive'],
        ['Consolas', 'Consolas, "Courier New", monospace'],
        ['Constantia', 'Constantia, Georgia, serif'],
        ['Cooper Black', '"Cooper Black", Georgia, serif'],
        ['Copperplate Gothic', '"Copperplate Gothic Light", Copperplate, serif'],
        ['Copperplate Gothic Bold', '"Copperplate Gothic Bold", Copperplate, serif'],
        ['Corbel', 'Corbel, Calibri, sans-serif'],
        ['Courier New', '"Courier New", Courier, monospace'],
        ['Curlz MT', '"Curlz MT", "Comic Sans MS", cursive'],
        ['Dubai', 'Dubai, "Segoe UI", sans-serif'],
        ['Edwardian Script ITC', '"Edwardian Script ITC", "Segoe Script", cursive'],
        ['Elephant', 'Elephant, Georgia, serif'],
        ['Engravers MT', '"Engravers MT", Georgia, serif'],
        ['Eras Bold ITC', '"Eras Bold ITC", Arial, sans-serif'],
        ['Felix Titling', '"Felix Titling", Georgia, serif'],
        ['Footlight MT Light', '"Footlight MT Light", Georgia, serif'],
        ['Forte', 'Forte, "Segoe Print", cursive'],
        ['Franklin Gothic Book', '"Franklin Gothic Book", "Franklin Gothic", Arial, sans-serif'],
        ['Franklin Gothic Demi', '"Franklin Gothic Demi", "Franklin Gothic Medium", Arial, sans-serif'],
        ['Franklin Gothic Medium', '"Franklin Gothic Medium", "Franklin Gothic", Arial, sans-serif'],
        ['Freestyle Script', '"Freestyle Script", "Segoe Script", cursive'],
        ['French Script MT', '"French Script MT", "Segoe Script", cursive'],
        ['Gabriola', 'Gabriola, Georgia, serif'],
        ['Garamond', 'Garamond, Georgia, serif'],
        ['Georgia', 'Georgia, serif'],
        ['Gigi', 'Gigi, "Segoe Script", cursive'],
        ['Gill Sans MT', '"Gill Sans MT", "Gill Sans", sans-serif'],
        ['Gloucester MT Extra Condensed', '"Gloucester MT Extra Condensed", Georgia, serif'],
        ['Goudy Old Style', '"Goudy Old Style", Georgia, serif'],
        ['Goudy Stout', '"Goudy Stout", Georgia, serif'],
        ['Harrington', 'Harrington, Georgia, serif'],
        ['Haettenschweiler', 'Haettenschweiler, Impact, sans-serif'],
        ['High Tower Text', '"High Tower Text", Georgia, serif'],
        ['Imprint MT Shadow', '"Imprint MT Shadow", Georgia, serif'],
        ['Impact', 'Impact, Charcoal, sans-serif'],
        ['Informal Roman', '"Informal Roman", "Segoe Script", cursive'],
        ['Jokerman', 'Jokerman, "Comic Sans MS", cursive'],
        ['Juice ITC', '"Juice ITC", "Comic Sans MS", cursive'],
        ['Kristen ITC', '"Kristen ITC", "Comic Sans MS", cursive'],
        ['Kunstler Script', '"Kunstler Script", "Segoe Script", cursive'],
        ['Lucida Calligraphy', '"Lucida Calligraphy", "Segoe Script", cursive'],
        ['Lucida Console', '"Lucida Console", Monaco, monospace'],
        ['Lucida Fax', '"Lucida Fax", Georgia, serif'],
        ['Lucida Handwriting', '"Lucida Handwriting", "Segoe Script", cursive'],
        ['Lucida Sans', '"Lucida Sans", "Lucida Grande", sans-serif'],
        ['Lucida Sans Typewriter', '"Lucida Sans Typewriter", "Lucida Console", monospace'],
        ['Lucida Sans Unicode', '"Lucida Sans Unicode", "Lucida Grande", sans-serif'],
        ['Magneto', 'Magneto, "Arial Black", sans-serif'],
        ['Maiandra GD', '"Maiandra GD", Verdana, sans-serif'],
        ['Matura MT Script Capitals', '"Matura MT Script Capitals", "Segoe Script", cursive'],
        ['Microsoft Sans Serif', '"Microsoft Sans Serif", Arial, sans-serif'],
        ['Mistral', 'Mistral, "Segoe Script", cursive'],
        ['Modern No. 20', '"Modern No. 20", Georgia, serif'],
        ['Monotype Corsiva', '"Monotype Corsiva", "Brush Script MT", cursive'],
        ['MS Gothic', '"MS Gothic", "Yu Gothic", sans-serif'],
        ['Niagara Engraved', '"Niagara Engraved", Georgia, serif'],
        ['Niagara Solid', '"Niagara Solid", Georgia, serif'],
        ['OCR A Extended', '"OCR A Extended", "Lucida Console", monospace'],
        ['Old English Text MT', '"Old English Text MT", Georgia, serif'],
        ['Onyx', 'Onyx, Georgia, serif'],
        ['Palace Script MT', '"Palace Script MT", "Segoe Script", cursive'],
        ['Palatino Linotype', '"Palatino Linotype", Palatino, "Book Antiqua", serif'],
        ['Papyrus', 'Papyrus, fantasy'],
        ['Parchment', 'Parchment, Georgia, serif'],
        ['Perpetua', 'Perpetua, Georgia, serif'],
        ['Perpetua Titling MT', '"Perpetua Titling MT", "Perpetua", Georgia, serif'],
        ['Playbill', 'Playbill, Impact, sans-serif'],
        ['Poor Richard', '"Poor Richard", Georgia, serif'],
        ['Rage Italic', '"Rage Italic", "Segoe Script", cursive'],
        ['Ravie', 'Ravie, "Comic Sans MS", cursive'],
        ['Rockwell', 'Rockwell, Georgia, serif'],
        ['Rockwell Condensed', '"Rockwell Condensed", "Rockwell", Georgia, serif'],
        ['Rockwell Extra Bold', '"Rockwell Extra Bold", "Rockwell", Georgia, serif'],
        ['Script MT Bold', '"Script MT Bold", "Segoe Script", cursive'],
        ['Segoe Print', '"Segoe Print", "Bradley Hand", cursive'],
        ['Segoe Script', '"Segoe Script", "Brush Script MT", cursive'],
        ['Segoe UI', '"Segoe UI", Tahoma, sans-serif'],
        ['Segoe UI Light', '"Segoe UI Light", "Segoe UI", sans-serif'],
        ['Segoe UI Semibold', '"Segoe UI Semibold", "Segoe UI", sans-serif'],
        ['Showcard Gothic', '"Showcard Gothic", Impact, sans-serif'],
        ['Sitka', 'Sitka, Georgia, serif'],
        ['Snap ITC', '"Snap ITC", Impact, sans-serif'],
        ['Stencil', 'Stencil, "Arial Black", sans-serif'],
        ['Sylfaen', 'Sylfaen, Georgia, serif'],
        ['Tahoma', 'Tahoma, Verdana, sans-serif'],
        ['Tempus Sans ITC', '"Tempus Sans ITC", "Trebuchet MS", sans-serif'],
        ['Times New Roman', '"Times New Roman", Times, serif'],
        ['Trebuchet MS', '"Trebuchet MS", Helvetica, sans-serif'],
        ['Tw Cen MT', '"Tw Cen MT", "Century Gothic", sans-serif'],
        ['Verdana', 'Verdana, Geneva, sans-serif'],
        ['Viner Hand ITC', '"Viner Hand ITC", "Segoe Print", cursive'],
        ['Vivaldi', 'Vivaldi, "Segoe Script", cursive'],
        ['Vladimir Script', '"Vladimir Script", "Segoe Script", cursive'],
        ['Wide Latin', '"Wide Latin", Arial, sans-serif'],
      ],
    },
    {
      label: 'Symbol fonts',
      fonts: [
        ['MT Extra', '"MT Extra", Symbol, serif'],
        ['Symbol', 'Symbol, serif'],
        ['Webdings', 'Webdings, "Wingdings", fantasy'],
        ['Wingdings', 'Wingdings, "Wingdings 2", fantasy'],
        ['Wingdings 2', '"Wingdings 2", "Wingdings", fantasy'],
        ['Wingdings 3', '"Wingdings 3", "Wingdings", fantasy'],
      ],
    },
    {
      label: 'Web fonts (Google)',
      fonts: [
        ['Exo 2 (G-Mailman UI)', "'Exo 2', sans-serif"],
        ['Chakra Petch (Display)', "'Chakra Petch', sans-serif"],
        ['Inter (Modern Clean)', "'Inter', sans-serif"],
        ['Montserrat (Bold Geometric)', "'Montserrat', sans-serif"],
        ['Playfair Display (Editorial)', "'Playfair Display', Georgia, serif"],
        ['Lora (Classic Serif)', "'Lora', Georgia, serif"],
        ['JetBrains Mono (Code)', "'JetBrains Mono', monospace"],
        ['Fira Code (Monospace)', "'Fira Code', monospace"],
        ['Pacifico (Script)', "'Pacifico', cursive"],
      ],
    },
  ];

  let initialized = false;
  const menuTriggers = [];
  let activeMenu = null;

  function finishFormat() {
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    if (GM.renderPreview) GM.renderPreview();
  }

  function restoreSelection() {
    if (GM.restoreEditorSelection) GM.restoreEditorSelection();
    else el.richEditor.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0);
    if (!el.richEditor.contains(range.commonAncestorContainer)) return null;
    return range;
  }

  function closestBlock(node) {
    let cur = node && node.nodeType === 1 ? node : (node ? node.parentElement : null);
    while (cur && cur !== el.richEditor) {
      if (/^(P|H[1-6]|LI|BLOCKQUOTE)$/.test(cur.tagName)) return cur;
      if (/^(DIV|TD|TH)$/.test(cur.tagName)) {
        if (!cur.querySelector('p,div,ul,ol,li,h1,h2,h3,h4,h5,h6,blockquote,table')) return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function selectedBlocks() {
    const range = restoreSelection();
    if (!range) return [];
    const blocks = new Set();
    if (range.collapsed) {
      const block = closestBlock(range.startContainer);
      if (block) blocks.add(block);
      return Array.from(blocks);
    }
    const startBlock = closestBlock(range.startContainer);
    const endBlock = closestBlock(range.endContainer);
    if (startBlock && startBlock === endBlock) return [startBlock];
    const walker = document.createTreeWalker(el.richEditor, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      if (!range.intersectsNode(node)) continue;
      const block = closestBlock(node);
      if (block) blocks.add(block);
    }
    if (blocks.size === 0) {
      if (startBlock) blocks.add(startBlock);
      if (endBlock) blocks.add(endBlock);
    }
    return Array.from(blocks);
  }

  function applyInlineStyles(styles) {
    const range = restoreSelection();
    if (!range) return false;
    const startBlock = closestBlock(range.startContainer);
    const endBlock = closestBlock(range.endContainer);
    if (!range.collapsed && startBlock && endBlock && startBlock !== endBlock) {
      selectedBlocks().forEach((block) => Object.assign(block.style, styles));
      finishFormat();
      return true;
    }
    if (range.collapsed) {
      const span = document.createElement('span');
      Object.assign(span.style, styles);
      span.appendChild(document.createTextNode('\u200B'));
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.setStart(span.firstChild, span.firstChild.length);
      nextRange.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(nextRange);
      finishFormat();
      return true;
    }
    const span = document.createElement('span');
    Object.assign(span.style, styles);
    span.appendChild(range.extractContents());
    range.insertNode(span);
    const nextRange = document.createRange();
    nextRange.selectNodeContents(span);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(nextRange);
    finishFormat();
    return true;
  }

  function applyBlockStyles(styles, options = {}) {
    const blocks = selectedBlocks();
    if (blocks.length === 0) {
      if (options.fallbackRoot) {
        Object.assign(el.richEditor.style, styles);
        finishFormat();
        return true;
      }
      return false;
    }
    blocks.forEach((block) => Object.assign(block.style, styles));
    finishFormat();
    return true;
  }

  function applyFontSize(value) {
    const px = Math.round(Number(value));
    if (!Number.isFinite(px) || px < 6 || px > 200) {
      if (GM.showToast) GM.showToast('Enter a font size between 6 and 200 pixels.', 'error');
      if (el.tbFontSize) el.tbFontSize.value = '15';
      return false;
    }
    if (el.tbFontSize) el.tbFontSize.value = String(px);
    return applyInlineStyles({ fontSize: `${px}px` });
  }

  function applyFontFamily(value) {
    if (!value) return false;
    const applied = applyInlineStyles({ fontFamily: value });
    if (el.tbFontFamily) el.tbFontFamily.value = '';
    return applied;
  }

  function applyLineSpacing(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0) return false;
    return applyBlockStyles({ lineHeight: String(number) });
  }

  function applyLetterSpacing(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return false;
    return applyInlineStyles({ letterSpacing: `${number}px` });
  }

  function applyListStyle(cmd, listStyleType) {
    restoreSelection();
    if (!el.richEditor) return false;
    document.execCommand(cmd, false, null);
    const lists = new Set();
    const start = window.getSelection() && window.getSelection().rangeCount ? window.getSelection().getRangeAt(0) : null;
    if (start) {
      const node = start.startContainer.nodeType === 1 ? start.startContainer : start.startContainer.parentElement;
      const direct = node && node.closest ? node.closest('ul,ol') : null;
      if (direct && el.richEditor.contains(direct)) lists.add(direct);
    }
    selectedBlocks().forEach((block) => {
      const list = block.closest ? block.closest('ul,ol') : null;
      if (list && el.richEditor.contains(list)) lists.add(list);
    });
    if (lists.size === 0) {
      el.richEditor.querySelectorAll('ul,ol').forEach((list) => {
        if (start && start.intersectsNode && start.intersectsNode(list)) lists.add(list);
      });
    }
    lists.forEach((list) => {
      list.style.listStyleType = listStyleType;
      list.style.marginTop = '0';
      list.style.marginBottom = '12px';
      list.style.paddingLeft = '26px';
    });
    finishFormat();
    return true;
  }

  function adjustIndent(direction) {
    const blocks = selectedBlocks();
    if (blocks.length === 0) return false;
    const delta = Number(direction) >= 0 ? 24 : -24;
    blocks.forEach((block) => {
      if (/^(TD|TH)$/.test(block.tagName)) {
        const base = parseFloat(block.style.paddingLeft) || 0;
        block.style.paddingLeft = `${Math.max(0, Math.min(240, base + delta))}px`;
      } else {
        const base = parseFloat(block.style.marginLeft) || 0;
        const next = Math.max(0, Math.min(240, base + delta));
        block.style.marginLeft = next === 0 ? '0' : `${next}px`;
      }
    });
    finishFormat();
    return true;
  }

  function buildTableHtml(rows, cols, hasHeader) {
    const safeRows = Math.max(1, Math.min(12, Math.round(Number(rows) || 3)));
    const safeCols = Math.max(1, Math.min(12, Math.round(Number(cols) || 3)));
    const border = '1px solid #cbd5e1';
    let html = `<table border="0" cellpadding="0" cellspacing="0" width="100%" style="width:100%; border-collapse:collapse; margin:14px 0; font-family:Arial,Helvetica,sans-serif; border:${border};">`;
    for (let r = 0; r < safeRows; r += 1) {
      html += '<tr>';
      for (let c = 0; c < safeCols; c += 1) {
        const isHeader = hasHeader && r === 0;
        const tag = isHeader ? 'th' : 'td';
        const bg = isHeader ? '#eef2f7' : (r % 2 === 0 ? '#ffffff' : '#f8fafc');
        const content = isHeader ? `Header ${c + 1}` : '<br>';
        html += `<${tag} style="border:${border}; padding:9px 11px; text-align:left; vertical-align:top; font-size:14px; line-height:1.5; font-weight:${isHeader ? '700' : '400'}; color:#171717; background-color:${bg};">${content}</${tag}>`;
      }
      html += '</tr>';
    }
    html += '</table><p><br></p>';
    return html;
  }

  function insertTable(rows, cols, hasHeader) {
    const safeRows = Math.max(1, Math.min(12, Math.round(Number(rows) || 3)));
    const safeCols = Math.max(1, Math.min(12, Math.round(Number(cols) || 3)));
    if (el.tbTableRows) el.tbTableRows.value = String(safeRows);
    if (el.tbTableCols) el.tbTableCols.value = String(safeCols);
    if (GM.insertHtmlAtCaret) GM.insertHtmlAtCaret(buildTableHtml(safeRows, safeCols, hasHeader));
    if (GM.pushEditorHistory) GM.pushEditorHistory(true);
    return true;
  }

  /* ---------- Dropdown menus ---------- */
  function positionMenu(trigger, menu) {
    const rect = trigger.getBoundingClientRect();
    menu.style.visibility = 'hidden';
    menu.classList.remove('hidden');
    const mw = menu.offsetWidth || 180;
    const mh = menu.offsetHeight || 160;
    let left = Math.min(rect.left, window.innerWidth - mw - 8);
    left = Math.max(8, left);
    let top = rect.bottom + 6;
    if (top + mh > window.innerHeight - 8) top = Math.max(8, rect.top - mh - 6);
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    menu.style.visibility = '';
  }

  function closeMenus(except) {
    menuTriggers.forEach(({ trigger, menu }) => {
      if (menu === except) return;
      menu.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
    });
    if (!except) activeMenu = null;
  }

  function toggleMenu(trigger, menu) {
    if (!menu) return;
    const opening = menu.classList.contains('hidden');
    closeMenus(menu);
    if (opening) {
      positionMenu(trigger, menu);
      trigger.setAttribute('aria-expanded', 'true');
      activeMenu = { trigger, menu };
    } else {
      menu.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
      activeMenu = null;
    }
  }

  function makeMenuItem(label, onSelect, extraClass = '') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tb-menu-item${extraClass ? ` ${extraClass}` : ''}`;
    btn.setAttribute('role', 'menuitem');
    btn.textContent = label;
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', () => {
      onSelect();
      closeMenus();
    });
    return btn;
  }

  function fillFontMenu(menu) {
    if (!menu) return;
    menu.innerHTML = '';
    FONT_SIZES.forEach((size) => {
      const btn = makeMenuItem(String(size), () => applyFontSize(size), 'tb-size-choice');
      btn.dataset.size = String(size);
      btn.setAttribute('aria-label', `${size} pixels`);
      menu.appendChild(btn);
    });
  }

  function fillListMenus() {
    if (el.tbBulletMenu) {
      el.tbBulletMenu.innerHTML = '';
      BULLET_STYLES.forEach(([value, label]) => {
        const btn = makeMenuItem(label, () => applyListStyle('insertUnorderedList', value), 'tb-menu-item--list');
        btn.dataset.listStyle = value;
        el.tbBulletMenu.appendChild(btn);
      });
    }
    if (el.tbNumberMenu) {
      el.tbNumberMenu.innerHTML = '';
      NUMBER_STYLES.forEach(([value, label]) => {
        const btn = makeMenuItem(label, () => applyListStyle('insertOrderedList', value), 'tb-menu-item--list');
        btn.dataset.listStyle = value;
        el.tbNumberMenu.appendChild(btn);
      });
    }
  }

  function fillSpacingMenus() {
    if (el.tbLineSpacingMenu) {
      el.tbLineSpacingMenu.innerHTML = '';
      LINE_SPACINGS.forEach(([value, label]) => {
        const btn = makeMenuItem(label, () => applyLineSpacing(value), 'tb-menu-item--spacing');
        btn.dataset.spacing = value;
        el.tbLineSpacingMenu.appendChild(btn);
      });
    }
    if (el.tbLetterSpacingMenu) {
      el.tbLetterSpacingMenu.innerHTML = '';
      LETTER_SPACINGS.forEach(([value, label]) => {
        const btn = makeMenuItem(label, () => applyLetterSpacing(value), 'tb-menu-item--spacing');
        btn.dataset.spacing = value;
        el.tbLetterSpacingMenu.appendChild(btn);
      });
    }
  }

  function populateFonts() {
    if (!el.tbFontFamily) return;
    el.tbFontFamily.innerHTML = '<option value="">Font...</option>';
    FONT_GROUPS.forEach((group) => {
      const optGroup = document.createElement('optgroup');
      optGroup.label = group.label;
      group.fonts.forEach(([label, value]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        option.style.fontFamily = value;
        optGroup.appendChild(option);
      });
      el.tbFontFamily.appendChild(optGroup);
    });
  }

  function initTableMenu() {
    const grid = el.tbTableGrid;
    if (!grid) return;
    grid.innerHTML = '';
    const cells = [];
    let hoverRow = 3;
    let hoverCol = 3;
    const setGrid = (row, col, moveInputs) => {
      hoverRow = row;
      hoverCol = col;
      cells.forEach((cell) => {
        const r = Number(cell.dataset.r);
        const c = Number(cell.dataset.c);
        cell.classList.toggle('is-hot', r <= row && c <= col);
      });
      if (el.tbTableSizeLabel) el.tbTableSizeLabel.textContent = `${row} x ${col} table`;
      if (moveInputs) {
        if (el.tbTableRows) el.tbTableRows.value = String(row);
        if (el.tbTableCols) el.tbTableCols.value = String(col);
      }
    };
    for (let r = 1; r <= 6; r += 1) {
      for (let c = 1; c <= 8; c += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'tb-grid-cell';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.setAttribute('aria-label', `${r} by ${c} table`);
        cell.title = `${r} x ${c}`;
        cell.addEventListener('mouseenter', () => setGrid(r, c, false));
        cell.addEventListener('focus', () => setGrid(r, c, false));
        cell.addEventListener('mousedown', (e) => e.preventDefault());
        cell.addEventListener('click', () => {
          insertTable(r, c, Boolean(el.tbTableHeader && el.tbTableHeader.checked));
          closeMenus();
        });
        cells.push(cell);
        grid.appendChild(cell);
      }
    }
    setGrid(3, 3, true);
    el.tbTableRows?.addEventListener('input', () => {
      const r = Math.max(1, Math.min(12, Number(el.tbTableRows.value) || 1));
      const c = Math.max(1, Math.min(8, Number(el.tbTableCols?.value) || 1));
      setGrid(Math.min(r, 6), Math.min(c, 8), false);
    });
    el.tbTableCols?.addEventListener('input', () => {
      const r = Math.max(1, Math.min(6, Number(el.tbTableRows?.value) || 1));
      const c = Math.max(1, Math.min(12, Number(el.tbTableCols.value) || 1));
      setGrid(r, Math.min(c, 8), false);
    });
    el.tbTableInsertBtn?.addEventListener('click', () => {
      insertTable(el.tbTableRows?.value, el.tbTableCols?.value, Boolean(el.tbTableHeader && el.tbTableHeader.checked));
      closeMenus();
    });
  }

  function initDropdowns() {
    document.querySelectorAll('[data-tb-menu]').forEach((trigger) => {
      const menu = document.getElementById(trigger.dataset.tbMenu);
      if (!menu) return;
      menuTriggers.push({ trigger, menu });
      trigger.addEventListener('mousedown', (e) => e.preventDefault());
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleMenu(trigger, menu);
      });
    });
    document.addEventListener('mousedown', (e) => {
      if (!activeMenu) return;
      if (activeMenu.menu.contains(e.target) || activeMenu.trigger.contains(e.target)) return;
      closeMenus();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activeMenu) closeMenus();
    });
    window.addEventListener('resize', () => closeMenus());
    window.addEventListener('scroll', (e) => {
      if (!activeMenu) return;
      if (e.target && e.target !== document && activeMenu.menu.contains(e.target)) return;
      closeMenus();
    }, true);
    document.getElementById('wysiwyg-toolbar')?.addEventListener('scroll', () => { if (activeMenu) closeMenus(); });
  }

  function initEditorFormat() {
    if (initialized) return;
    initialized = true;
    populateFonts();
    fillFontMenu(el.tbFontSizeMenu);
    fillListMenus();
    fillSpacingMenus();
    initTableMenu();
    initDropdowns();

    el.tbFontFamily?.addEventListener('change', () => {
      applyFontFamily(el.tbFontFamily.value);
    });
    el.tbFontSize?.addEventListener('change', () => {
      applyFontSize(el.tbFontSize.value);
    });
    el.tbFontSize?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyFontSize(el.tbFontSize.value);
      }
    });
    el.tbFontSizeToggle?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.tbFontSizeToggle.click();
      }
    });
    el.tbIndentBtn?.addEventListener('click', () => adjustIndent(1));
    el.tbOutdentBtn?.addEventListener('click', () => adjustIndent(-1));
  }

  Object.assign(GM, {
    initEditorFormat,
    applyFontSize,
    applyFontFamily,
    applyLineSpacing,
    applyLetterSpacing,
    applyListStyle,
    adjustIndent,
    insertTable,
  });
  GM.editorFormat = {
    applyFontSize,
    applyFontFamily,
    applyLineSpacing,
    applyLetterSpacing,
    applyListStyle,
    adjustIndent,
    insertTable,
  };
  GM.initEditorFormat = initEditorFormat;
})();
