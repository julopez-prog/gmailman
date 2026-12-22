/* ============================================================
   G-MAILMAN - HOVER AUTO-SCROLL FOR SCROLLABLE STRIPS
   Hovering a scrollbar strip scrolls the row continuously in the
   direction of the pointer, without dragging the thumb or using
   the wheel. The wheel over a horizontal strip also scrolls it.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const HORIZONTAL_SELECTOR = '.workspace-nav, #ribbon-home, .layout-choices, .template-filters, #template-cards, .custom-template-list, .tokens-builtin';
  const VERTICAL_SELECTOR = '.contrast-results, .log-list';
  const PAGE_EDGE = 20;
  const MIN_STRENGTH = 0.035;

  const state = {
    kind: '',
    el: null,
    axis: '',
    dir: 0,
    speed: 0,
    raf: 0,
    last: 0,
  };

  function computed(el) {
    try { return window.getComputedStyle(el); } catch { return null; }
  }

  function canScrollX(el) {
    if (!el || el.scrollWidth <= el.clientWidth + 2) return false;
    const cs = computed(el);
    return Boolean(cs && /(auto|scroll)/.test(cs.overflowX));
  }

  function canScrollY(el) {
    if (!el || el.scrollHeight <= el.clientHeight + 2) return false;
    const cs = computed(el);
    return Boolean(cs && /(auto|scroll)/.test(cs.overflowY));
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 4 && rect.height > 4;
  }

  function scrollbarStripX(el) {
    /* Actual horizontal scrollbar thickness, with a small comfortable hover margin */
    const thickness = el.offsetHeight - el.clientHeight;
    return Math.max(9, Math.min(22, thickness + 3));
  }

  function scrollbarStripY(el) {
    const thickness = el.offsetWidth - el.clientWidth;
    return Math.max(9, Math.min(22, thickness + 3));
  }

  function stop() {
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
    state.kind = '';
    state.el = null;
    state.axis = '';
    state.dir = 0;
    state.speed = 0;
  }

  function schedule() {
    if (state.raf || !state.dir) return;
    state.last = performance.now();
    state.raf = requestAnimationFrame(tick);
  }

  function tick(now) {
    state.raf = 0;
    if (!state.dir) return;

    const dt = Math.min(0.05, Math.max(0.008, (now - state.last) / 1000));
    state.last = now;
    const distance = state.dir * state.speed * dt * 60;

    if (state.kind === 'page') {
      const before = window.scrollY;
      window.scrollBy(0, distance);
      if (Math.abs(window.scrollY - before) < 0.1) { stop(); return; }
    } else if (state.el && state.el.isConnected) {
      if (state.axis === 'x') {
        const before = state.el.scrollLeft;
        state.el.scrollLeft = before + distance;
        if (Math.abs(state.el.scrollLeft - before) < 0.1) { stop(); return; }
      } else {
        const before = state.el.scrollTop;
        state.el.scrollTop = before + distance;
        if (Math.abs(state.el.scrollTop - before) < 0.1) { stop(); return; }
      }
    } else {
      stop();
      return;
    }
    schedule();
  }

  function setAuto(kind, el, axis, dir, speed) {
    if (!dir) { stop(); return; }
    state.kind = kind;
    state.el = el || null;
    state.axis = axis || '';
    state.dir = dir;
    state.speed = speed;
    schedule();
  }

  function directionFromRatio(ratio) {
    const distance = Math.abs(ratio - 0.5);
    if (distance < MIN_STRENGTH) return { dir: 0, speed: 0 };
    return {
      dir: ratio < 0.5 ? -1 : 1,
      speed: 3 + (distance - MIN_STRENGTH) * 34,
    };
  }

  function handleHorizontal(e) {
    const rows = document.querySelectorAll(HORIZONTAL_SELECTOR);
    for (const el of rows) {
      if (!isVisible(el) || !canScrollX(el)) continue;
      const rect = el.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right) continue;
      const strip = scrollbarStripX(el);
      const inStrip = e.clientY >= rect.bottom - strip && e.clientY <= rect.bottom + 3;
      if (!inStrip) continue;
      const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
      const dirInfo = directionFromRatio(ratio);
      if (dirInfo.dir) {
        setAuto('el', el, 'x', dirInfo.dir, dirInfo.speed);
        return true;
      }
    }
    return false;
  }

  function handleVerticalCustom(e) {
    const rows = document.querySelectorAll(VERTICAL_SELECTOR);
    for (const el of rows) {
      if (!isVisible(el) || !canScrollY(el)) continue;
      const rect = el.getBoundingClientRect();
      if (e.clientY < rect.top || e.clientY > rect.bottom) continue;
      const strip = scrollbarStripY(el);
      const inStrip = e.clientX >= rect.right - strip && e.clientX <= rect.right + 3;
      if (!inStrip) continue;
      const ratio = (e.clientY - rect.top) / Math.max(1, rect.height);
      const dirInfo = directionFromRatio(ratio);
      if (dirInfo.dir) {
        setAuto('el', el, 'y', dirInfo.dir, dirInfo.speed);
        return true;
      }
    }
    return false;
  }

  function handlePage(e) {
    if (document.documentElement.scrollHeight <= window.innerHeight + 2) return false;
    if (e.clientX < window.innerWidth - PAGE_EDGE) return false;
    const ratio = e.clientY / Math.max(1, window.innerHeight);
    const dirInfo = directionFromRatio(ratio);
    if (!dirInfo.dir) return false;
    setAuto('page', null, 'y', dirInfo.dir, dirInfo.speed);
    return true;
  }

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
      stop();
      return;
    }
    if (handleHorizontal(e)) return;
    if (handleVerticalCustom(e)) return;
    if (handlePage(e)) return;
    stop();
  }, { passive: true });

  document.addEventListener('pointerdown', stop, { passive: true });
  window.addEventListener('blur', stop);
  document.addEventListener('mouseleave', stop);

  /* Wheel over a horizontal scrollbar strip scrolls that strip instead of the page */
  document.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    const rows = document.querySelectorAll(HORIZONTAL_SELECTOR);
    for (const el of rows) {
      if (!isVisible(el) || !canScrollX(el)) continue;
      const rect = el.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right) continue;
      const strip = scrollbarStripX(el);
      const onStrip = e.clientY >= rect.bottom - strip && e.clientY <= rect.bottom + 3;
      if (!onStrip) continue;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      el.scrollLeft += delta;
      e.preventDefault();
      stop();
      return;
    }
  }, { passive: false });

  GM.stopAutoScroll = stop;
})();
