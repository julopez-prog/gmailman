/* ============================================================
   G-MAILMAN - DELIVERY ENGINE, PREFLIGHT, SUPPRESSION, QUEUE
   Throttled dispatch with retry/backoff, idempotent batches,
   test send, reports, failed-only retry, schedule queue.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const { state, el } = GM;
  const K = GM.STORAGE_KEYS;
  const { escapeHtml, normalizeEmail, checkEmail } = GM;

  const MODE_LABELS = {
    valid: 'Valid emails',
    all: 'All emails',
    selected: 'Selected emails',
    pending: 'Pending emails',
  };
  const AUDIENCE_LABELS = {
    valid: 'VALID (@gmail & other domains)',
    all: 'ALL EMAILS',
    selected: 'SELECTED ONLY',
    pending: 'PENDING ONLY',
  };

  const domainHistory = new Map(); /* domain → [timestamps ms] */
  let lastPreflight = null;

  /* True when a per-user Google sender is connected: broker session (recommended) or a browser Client ID token */
  const hasGoogleSender = () => Boolean(GM.hasGoogleTransport ? GM.hasGoogleTransport() : state.oauthToken);

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /* ---------- Suppression helpers ---------- */
  function isSuppressed(email) {
    return state.suppressed.has(normalizeEmail(email));
  }

  function renderSuppressionList() {
    if (!el.suppressionList) return;
    const items = Array.from(state.suppressed);
    if (el.suppressionCount) el.suppressionCount.textContent = items.length;
    if (items.length === 0) {
      el.suppressionList.innerHTML = '<span class="muted text-xs">No suppressed addresses. Unsubscribed contacts added here are excluded from every send.</span>';
      return;
    }
    el.suppressionList.innerHTML = items
      .map((email) => `<span class="supp-chip"><code>${escapeHtml(email)}</code><button type="button" data-unsuppress="${escapeHtml(email)}" title="Remove from suppression list" aria-label="Remove ${escapeHtml(email)}">&times;</button></span>`)
      .join('');
  }

  function addSuppressed(email) {
    const clean = normalizeEmail(email);
    if (!GM.isValidSyntax(clean)) {
      GM.showToast('Enter a valid email address to suppress.', 'error');
      return false;
    }
    if (state.suppressed.has(clean)) {
      GM.showToast('That address is already suppressed.', 'info');
      return false;
    }
    state.suppressed.add(clean);
    GM.saveSuppressed();
    renderSuppressionList();
    if (GM.updateRecipientToLabel) GM.updateRecipientToLabel();
    updatePreflight();
    GM.showToast(`Suppressed ${clean}. It is excluded from all sends.`, 'success');
    return true;
  }

  function removeSuppressed(email) {
    const clean = normalizeEmail(email);
    if (!state.suppressed.delete(clean)) return;
    GM.saveSuppressed();
    renderSuppressionList();
    if (GM.updateRecipientToLabel) GM.updateRecipientToLabel();
    updatePreflight();
    GM.showToast(`Removed ${clean} from the suppression list.`, 'info');
  }

  /* Raw audience WITHOUT suppression exclusion (used by preflight to count exclusions) */
  function rawTargetsByMode(mode) {
    if (mode === 'valid') return state.list.filter((r) => checkEmail(r.email).eligible);
    if (mode === 'selected') return state.list.filter((r) => state.selectedEmails.has(normalizeEmail(r.email)));
    if (mode === 'pending') return state.list.filter((r) => !r.sent);
    return [...state.list];
  }

  /* Effective audience: every send mode excludes invalid addresses and suppressed contacts */
  function effectiveTargetsByMode(mode) {
    return rawTargetsByMode(mode).filter((r) => checkEmail(r.email).eligible && !isSuppressed(r.email));
  }

  function getActiveTargetMode() {
    if (!state.devMode && el.simpleTargetMode) {
      const value = el.simpleTargetMode.value;
      return ['valid', 'pending', 'selected'].includes(value) ? value : 'valid';
    }
    return el.sendTargetMode ? el.sendTargetMode.value : 'valid';
  }

  function renderSimpleSendSummary(pf) {
    if (!el.simpleSendSummary) return;
    const count = pf.sendCount;
    const plural = (n) => (n === 1 ? '' : 's');
    let text;
    if (pf.mode === 'selected' && count === 0) {
      text = 'No recipients are selected. Tick recipients in the Recipients tab first.';
    } else if (pf.mode === 'pending' && count === 0) {
      text = 'No pending recipients remain. All valid recipients are marked Sent.';
    } else if (count === 0) {
      text = 'No recipients are ready. Add a valid email address in the Recipients tab.';
    } else {
      const parts = [`${count} recipient${plural(count)} will receive this email.`];
      if (pf.mode === 'valid') parts.push('Recipients already marked Sent are included.');
      if (pf.mode === 'pending') parts.push('Recipients already marked Sent are skipped.');
      if (pf.mode === 'selected') parts.push('Only ticked recipients are included.');
      if (pf.invalidExcluded) parts.push(`${pf.invalidExcluded} invalid address${plural(pf.invalidExcluded)} excluded.`);
      if (pf.suppressed) parts.push(`${pf.suppressed} suppressed address${plural(pf.suppressed)} excluded.`);
      if (pf.attachmentError) parts.push(pf.attachmentError);
      if (!hasGoogleSender()) parts.push('Connect your Gmail before sending.');
      text = parts.join(' ');
    }
    el.simpleSendSummary.textContent = text;
    if (el.simpleSendNowBtn) el.simpleSendNowBtn.disabled = count === 0 || state.sending || Boolean(pf.attachmentError);
  }

  /* ---------- Preflight ---------- */
  function computePreflight() {
    const mode = getActiveTargetMode();
    const raw = rawTargetsByMode(mode);
    const invalidExcluded = raw.filter((r) => !checkEmail(r.email).eligible).length;
    const validRaw = raw.filter((r) => checkEmail(r.email).eligible);
    const effective = validRaw.filter((r) => !isSuppressed(r.email));
    const suppressed = validRaw.length - effective.length;
    const missingNames = effective.filter((r) => !String(r.name || '').trim()).length;
    const html = el.richEditor ? el.richEditor.innerHTML : '';
    const subject = el.emailSubject ? el.emailSubject.value : '';
    const tokenCheck = GM.tokens.countUnknown(`${html}\n${subject}`);
    const altMissing = GM.getAltAudit ? GM.getAltAudit().missing.length : 0;
    return {
      mode,
      audienceLabel: AUDIENCE_LABELS[mode] || 'RECIPIENTS',
      rawCount: raw.length,
      sendCount: effective.length,
      suppressed,
      invalidExcluded,
      missingNames,
      tokenIssues: tokenCheck.total,
      tokenNames: GM.tokens.describeUnknown(`${html}\n${subject}`),
      altMissing,
      attachmentError: GM.getAttachmentLimitError ? GM.getAttachmentLimitError(state.attachments) : '',
      effective,
    };
  }

  function updatePreflight() {
    if (!el.pfToSend) return;
    const pf = computePreflight();
    lastPreflight = pf;
    el.pfAudience.textContent = pf.audienceLabel;
    el.pfToSend.textContent = pf.sendCount;
    el.pfToSend.classList.toggle('txt-warn', pf.sendCount === 0);
    el.pfExcluded.textContent = pf.invalidExcluded;
    el.pfSuppressed.textContent = pf.suppressed;
    el.pfMissingNames.textContent = pf.missingNames;
    el.pfTokenWarn.textContent = pf.tokenIssues ? `${pf.tokenIssues} (${pf.tokenNames.slice(0, 3).join(', ')})` : '0';
    el.pfTokenWarn.classList.toggle('txt-err', pf.tokenIssues > 0);
    el.pfAltWarn.textContent = pf.altMissing;
    el.pfAltWarn.classList.toggle('txt-warn', pf.altMissing > 0);
    if (el.brandStatus) GM.brandKit.renderBrandStatus();

    /* Header summary and ribbon tab badge keep the counts visible from other tabs */
    const issues = pf.tokenIssues + pf.altMissing + (pf.attachmentError ? 1 : 0);
    const hasBlockingError = pf.tokenIssues > 0 || Boolean(pf.attachmentError);
    if (el.pfSummary) {
      el.pfSummary.textContent = `${pf.sendCount} TO SEND / ${issues === 0 ? 'READY' : `${issues} ISSUE${issues === 1 ? '' : 'S'}`}`;
      el.pfSummary.classList.remove('is-ok', 'is-warn', 'is-err');
      if (hasBlockingError) el.pfSummary.classList.add('is-err');
      else if (issues > 0) el.pfSummary.classList.add('is-warn');
      else el.pfSummary.classList.add('is-ok');
    }
    if (el.wsMetaPreflight) {
      el.wsMetaPreflight.textContent = issues === 0 ? `${pf.sendCount} READY` : `${issues} ISSUE${issues === 1 ? '' : 'S'}`;
      el.wsMetaPreflight.classList.remove('is-ok', 'is-warn', 'is-err');
      el.wsMetaPreflight.classList.add(hasBlockingError ? 'is-err' : issues > 0 ? 'is-warn' : 'is-ok');
    }
    renderSimpleSendSummary(pf);
    return pf;
  }

  /* Ribbon tab badge for Delivery Progress */
  function updateProgressMeta(done, total, failed) {
    if (!el.wsMetaProgress) return;
    el.wsMetaProgress.classList.remove('is-ok', 'is-warn', 'is-err', 'is-off');
    if (!total) {
      el.wsMetaProgress.textContent = 'IDLE';
      el.wsMetaProgress.classList.add('is-off');
      return;
    }
    if (done < total) {
      el.wsMetaProgress.textContent = `SENDING ${done}/${total}`;
      el.wsMetaProgress.classList.add('is-warn');
    } else if (failed > 0) {
      el.wsMetaProgress.textContent = `${failed} FAILED`;
      el.wsMetaProgress.classList.add('is-err');
    } else {
      el.wsMetaProgress.textContent = `${done} SENT`;
      el.wsMetaProgress.classList.add('is-ok');
    }
  }

  /* ---------- Throttle helpers ---------- */
  function getThrottle() {
    return {
      delayMs: Math.min(15000, Math.max(0, Number(state.throttle.delayMs) || 0)),
      domainCap: Math.min(500, Math.max(1, Number(state.throttle.domainCap) || 20)),
      retries: Math.min(5, Math.max(0, Number(state.throttle.retries) || 0)),
    };
  }

  /* Wait until this domain has sent fewer than domainCap messages in the trailing 60 s */
  async function waitForDomainSlot(email) {
    const domain = String(email || '').split('@')[1] || '';
    if (!domain) return;
    const cap = getThrottle().domainCap;
    for (let guard = 0; guard < 120; guard++) {
      const now = Date.now();
      const recent = (domainHistory.get(domain) || []).filter((t) => now - t < 60000);
      domainHistory.set(domain, recent);
      if (recent.length < cap) return;
      const waitMs = Math.max(250, 60000 - (now - recent[0]) + 50);
      GM.showToast(`Per-domain throttle: waiting ${(waitMs / 1000).toFixed(0)}s before the next @${domain} email.`, 'info');
      await sleep(Math.min(waitMs, 15000));
    }
  }

  function markDomainSent(email) {
    const domain = String(email || '').split('@')[1] || '';
    if (!domain) return;
    const arr = domainHistory.get(domain) || [];
    arr.push(Date.now());
    domainHistory.set(domain, arr);
  }

  async function withRetry(fn, maxRetries, onRetry) {
    let attempt = 0;
    for (;;) {
      attempt++;
      const result = await fn(attempt);
      if (result.ok || !result.retryable || attempt > maxRetries) {
        return { ...result, attempt };
      }
      const backoff = Math.min(8000, 400 * Math.pow(2, attempt - 1)) + Math.floor(Math.random() * 250);
      if (onRetry) onRetry(attempt, backoff, result.detail);
      await sleep(backoff);
    }
  }

  /* ---------- Progress log ---------- */
  function appendDeliveryLog(email, ok, detail, meta = {}) {
    const li = document.createElement('li');
    li.className = `log-item ${ok ? 'ok' : 'fail'}`;
    const left = document.createElement('span');
    left.innerHTML = `<strong>${escapeHtml(email)}</strong>${meta.label ? ` <span class="log-tag">${escapeHtml(meta.label)}</span>` : ''}${meta.attempt > 1 ? ` <span class="log-try">try ${meta.attempt}</span>` : ''}`;
    const right = document.createElement('span');
    right.textContent = detail;
    li.append(left, right);
    el.sendLogList.appendChild(li);
    el.sendLogList.scrollTop = el.sendLogList.scrollHeight;
  }

  function setProgress(done, total) {
    el.sendProgressBar.style.width = `${total > 0 ? Math.round((done / total) * 100) : 0}%`;
    el.sendProgressText.textContent = `[ ${done} / ${total} ]`;
  }

  function refreshRunActions() {
    const run = state.lastRun;
    if (el.retryFailedBtn) {
      el.retryFailedBtn.classList.toggle('hidden', !(run && run.failed > 0 && !state.sending));
    }
    if (el.downloadCsvBtn) el.downloadCsvBtn.disabled = !run;
    if (el.downloadJsonBtn) el.downloadJsonBtn.disabled = !run;
  }

  /* ---------- Dispatch ---------- */
  async function dispatchToGmail(targets, payload = GM.getComposerPayload(), options = {}) {
    if (state.sending) {
      GM.showToast('A send is already in progress. Wait for it to finish.', 'info');
      return null;
    }
    if (!targets || targets.length === 0) {
      GM.showToast(options.isTest ? 'Enter a valid test email address first.' : 'No recipients available for this send mode.', 'error');
      return null;
    }

    const attachmentError = GM.getAttachmentLimitError ? GM.getAttachmentLimitError(payload.attachments) : '';
    if (attachmentError) {
      GM.showToast(attachmentError, 'error');
      return null;
    }

    if (!hasGoogleSender()) {
      if (state.oauthState === 'expired' && GM.showOAuthSessionExpired) GM.showOAuthSessionExpired();
      else if (GM.openSenderModal) GM.openSenderModal();
      GM.showToast(
        state.oauthState === 'expired'
          ? 'Your Gmail session expired. Reconnect to continue sending.'
          : 'Connect your Gmail first. Sign-in takes one redirect or popup.',
        'info'
      );
      return null;
    }

    const ccCheck = GM.validateEmailField(payload.cc, 'Cc');
    if (!ccCheck.ok) { GM.showToast(ccCheck.message, 'error'); return null; }
    const bccCheck = GM.validateEmailField(payload.bcc, 'Bcc');
    if (!bccCheck.ok) { GM.showToast(bccCheck.message, 'error'); return null; }

    /* Refresh the OAuth token first when it is close to expiring (about 1 hour lifetime) */
    if (GM.ensureFreshOAuthToken) {
      const fresh = await GM.ensureFreshOAuthToken();
      if (!fresh) {
        if (GM.showOAuthSessionExpired) GM.showOAuthSessionExpired();
        else if (GM.openSenderModal) GM.openSenderModal();
        GM.showToast('Your Gmail session expired. Reconnect, then send again.', 'error');
        return null;
      }
    }
    if (state.sending) {
      GM.showToast('A send is already in progress. Wait for it to finish.', 'info');
      return null;
    }

    const throttle = getThrottle();
    const batchId = options.batchId || GM.newBatchId();
    const startedAt = new Date().toISOString();
    const testMode = Boolean(options.isTest);
    const quiet = Boolean(options.quiet);

    state.sending = true;
    el.sendBulkGmailBtn.disabled = true;
    el.sendSpecificBtn.disabled = true;
    if (el.simpleSendNowBtn) el.simpleSendNowBtn.disabled = true;
    el.testSendBtn && (el.testSendBtn.disabled = true);
    refreshRunActions();

    /* Delivery Progress is a dedicated ribbon tab: show it whenever a person-started send begins */
    if (options.switchView !== false && !options.scheduled && GM.showWorkspaceView) {
      GM.showWorkspaceView('progress');
    }

    if (!quiet) {
      el.progressEmpty?.classList.add('hidden');
      el.sendProgressCard.classList.remove('hidden');
      el.sendLogList.innerHTML = '';
      setProgress(0, targets.length);
    }
    updateProgressMeta(0, targets.length, 0);
    if (el.progressBadge) {
      el.progressBadge.textContent = testMode
        ? 'TEST SEND'
        : `${options.isRetry ? 'RETRY' : 'BATCH'} ${batchId.replace(/^gm_/, '').slice(0, 8).toUpperCase()}`;
    }

    const results = [];
    const succeededEmails = [];
    let transportError = '';
    let sessionExpiredDuringRun = false;
    let recordedFailed = 0;

    const record = (person, result, attempt) => {
      const email = normalizeEmail(person.email);
      const ok = Boolean(result.ok);
      if (ok) succeededEmails.push(email);
      else recordedFailed++;
      results.push({
        email,
        name: person.name || '',
        ok,
        attempt,
        detail: result.detail || (ok ? 'Sent' : 'Failed'),
        timestamp: new Date().toISOString(),
      });
      if (!quiet) {
        appendDeliveryLog(email, ok, result.detail || (ok ? 'Sent' : 'Failed'), {
          label: testMode ? 'TEST' : '',
          attempt,
        });
        setProgress(results.length, targets.length);
      }
      updateProgressMeta(results.length, targets.length, recordedFailed);
    };

    try {
      /* Gmail API through the broker or the browser access token: sequential with throttle and retry */
      let expiredAt = -1;
      for (let i = 0; i < targets.length; i++) {
        const person = targets[i];
        const toEmail = normalizeEmail(person.email);
        await waitForDomainSlot(toEmail);
        const final = await withRetry(
          (attempt) => GM.sendOneViaOAuth(person, payload, { ...options, stripCcBcc: testMode || options.stripCcBcc }),
          throttle.retries,
          (attempt, backoff, detail) => {
            if (!quiet) appendDeliveryLog(toEmail, false, `${detail}, retrying in ${(backoff / 1000).toFixed(1)}s`, { label: 'RETRY', attempt });
          }
        );
        markDomainSent(toEmail);
        record(person, final, final.attempt);
        if (final.sessionExpired) {
          /* Stop hitting Gmail with a dead token; mark the rest as not sent so Retry Failed Only can finish them */
          sessionExpiredDuringRun = true;
          expiredAt = i;
          break;
        }
        if (throttle.delayMs > 0 && i < targets.length - 1) await sleep(throttle.delayMs);
      }
      if (expiredAt >= 0) {
        for (let j = expiredAt + 1; j < targets.length; j++) {
          record(targets[j], {
            ok: false,
            retryable: false,
            sessionExpired: true,
            detail: 'Not sent: Gmail session expired. Reconnect, then use Retry Failed Only.',
          }, 1);
        }
      }
    } catch (err) {
      transportError = err.message || 'Unexpected transport error';
      GM.showToast(`Send error: ${transportError}`, 'error');
    } finally {
      state.sending = false;
      el.sendBulkGmailBtn.disabled = false;
      el.sendSpecificBtn.disabled = false;
      if (el.testSendBtn) el.testSendBtn.disabled = false;
      updatePreflight();
    }

    const sentCount = results.filter((r) => r.ok).length;
    const failedCount = results.length - sentCount;
    const summary = {
      batchId,
      startedAt,
      finishedAt: new Date().toISOString(),
      subject: payload.subject,
      mode: testMode ? 'test' : getActiveTargetMode(),
      testMode,
      total: targets.length,
      sent: sentCount,
      failed: failedCount,
      sessionExpired: sessionExpiredDuringRun,
      results,
      transportError,
    };

    state.lastRun = {
      ...summary,
      payload: testMode ? null : payload,
      targets: testMode ? null : targets.map((t) => ({ ...t })),
      isRetry: Boolean(options.isRetry),
    };
    savePendingRetry(state.lastRun);
    refreshRunActions();

    if (failedCount > 0 || sentCount > 0) {
      if (!testMode && succeededEmails.length > 0) GM.markRecipientsSent(succeededEmails);
    }

    if (sentCount > 0 || failedCount > 0) {
      const tone = failedCount === 0 ? 'success' : sentCount > 0 ? 'info' : 'error';
      if (testMode) {
        GM.showToast(sentCount ? `Test email sent to ${targets[0].email}. Recipients were not marked as Sent.` : `Test send failed: ${results[0]?.detail || transportError}`, sentCount ? 'success' : 'error');
      } else {
        GM.showToast(`Sent ${sentCount} of ${summary.total} email(s)${failedCount ? `, ${failedCount} failed` : ''}.`, tone);
      }
    } else if (transportError) {
      GM.showToast(`Send failed: ${transportError}`, 'error');
    }

    if (sessionExpiredDuringRun) {
      GM.showToast(
        `Gmail session expired after ${sentCount} of ${targets.length} email(s). Reconnect, then use Retry Failed Only to send the remaining ${failedCount}.`,
        'error'
      );
      if (GM.showOAuthSessionExpired) GM.showOAuthSessionExpired();
      else if (GM.openSenderModal) GM.openSenderModal('oauth');
    }

    if (options.scheduled) renderScheduledList();
    return state.lastRun;
  }

  /* ---------- Retry failed only ---------- */
  function retryFailedOnly() {
    const run = state.lastRun;
    if (!run || !run.payload || !run.targets) {
      GM.showToast('No failed batch available to retry.', 'info');
      return;
    }
    const failedEmails = new Set(run.results.filter((r) => !r.ok).map((r) => r.email));
    const failedTargets = run.targets.filter((t) => failedEmails.has(normalizeEmail(t.email)));
    if (failedTargets.length === 0) {
      GM.showToast('Nothing to retry. Every recipient succeeded.', 'info');
      return;
    }
    if (!hasGoogleSender()) {
      if (state.oauthState === 'expired' && GM.showOAuthSessionExpired) GM.showOAuthSessionExpired();
      else if (GM.openSenderModal) GM.openSenderModal();
      GM.showToast('Reconnect your Gmail first, then retry the failed recipients.', 'info');
      return;
    }
    if (!confirm(`Retry sending to ${failedTargets.length} failed recipient(s) only? Successful recipients will not be emailed again.`)) return;
    dispatchToGmail(failedTargets, run.payload, { isRetry: true });
  }

  /* ---------- Pending retry across redirect reconnects (broker sign-in reloads the page) ---------- */
  function savePendingRetry(run) {
    try {
      if (run && run.failed > 0 && run.payload && Array.isArray(run.targets) && !run.testMode) {
        sessionStorage.setItem(K.PENDING_RETRY, JSON.stringify({ savedAt: Date.now(), run }));
      } else {
        sessionStorage.removeItem(K.PENDING_RETRY);
      }
    } catch { /* storage full or blocked */ }
  }

  function readPendingRetry() {
    try {
      const raw = sessionStorage.getItem(K.PENDING_RETRY);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      const run = saved && saved.run ? saved.run : null;
      if (!run || !run.payload || !Array.isArray(run.targets)) {
        sessionStorage.removeItem(K.PENDING_RETRY);
        return null;
      }
      return saved;
    } catch {
      return null;
    }
  }

  function clearPendingRetry() {
    try { sessionStorage.removeItem(K.PENDING_RETRY); } catch { /* ignore */ }
  }

  /* Rebuild Delivery Progress and Retry Failed Only after a broker reconnect reload */
  function restoreLastRun(run) {
    if (!run || !run.payload || !Array.isArray(run.targets)) return false;
    state.lastRun = run;
    el.progressEmpty?.classList.add('hidden');
    el.sendProgressCard?.classList.remove('hidden');
    if (el.progressBadge) {
      el.progressBadge.textContent = `${run.isRetry ? 'RETRY' : 'BATCH'} ${String(run.batchId || '').replace(/^gm_/, '').slice(0, 8).toUpperCase()}`;
    }
    if (el.sendLogList) {
      el.sendLogList.innerHTML = '';
      (run.results || []).forEach((r) => {
        appendDeliveryLog(r.email, r.ok, r.detail, { label: run.testMode ? 'TEST' : '', attempt: r.attempt });
      });
    }
    const done = (run.results || []).length;
    const total = Math.max(Number(run.total) || 0, done);
    setProgress(done, total);
    updateProgressMeta(done, total, Number(run.failed) || 0);
    refreshRunActions();
    return true;
  }

  /* ---------- Reports (CSV / JSON) ---------- */
  function csvCell(v) {
    const s = String(v ?? '');
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function downloadReportCsv() {
    const run = state.lastRun;
    if (!run) return GM.showToast('Send something first. No delivery report yet.', 'info');
    const header = ['batch_id', 'mode', 'email', 'name', 'status', 'attempt', 'detail', 'timestamp', 'subject'];
    const rows = run.results.map((r) => [run.batchId, run.mode, r.email, r.name, r.ok ? 'sent' : 'failed', r.attempt, r.detail, r.timestamp, run.subject]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    GM.downloadTextFile(`gmailman-delivery-${run.batchId}.csv`, csv, 'text/csv;charset=utf-8');
    GM.showToast('Delivery report CSV downloaded.', 'success');
  }

  function downloadReportJson() {
    const run = state.lastRun;
    if (!run) return GM.showToast('Send something first. No delivery report yet.', 'info');
    const { payload, targets, ...safeRun } = run;
    GM.downloadTextFile(`gmailman-delivery-${run.batchId}.json`, JSON.stringify(safeRun, null, 2), 'application/json');
    GM.showToast('Delivery report JSON downloaded.', 'success');
  }

  /* ---------- Test send to self ---------- */
  function testSendToSelf() {
    const attachmentError = GM.getAttachmentLimitError ? GM.getAttachmentLimitError(state.attachments) : '';
    if (attachmentError) {
      GM.showToast(attachmentError, 'error');
      return;
    }
    if (!hasGoogleSender()) {
      if (state.oauthState === 'expired' && GM.showOAuthSessionExpired) GM.showOAuthSessionExpired();
      else if (GM.openSenderModal) GM.openSenderModal();
      GM.showToast(
        state.oauthState === 'expired'
          ? 'Your Gmail session expired. Reconnect to send a test email.'
          : 'Connect your Gmail first to send a test email.',
        'info'
      );
      return;
    }
    let address = '';
    if (!state.devMode) {
      /* Simple mode has no Pre-Send Check panel, so ask for the test destination directly */
      const suggested = state.testAddress
        || (hasGoogleSender() && state.senderEmail && GM.isValidSyntax(state.senderEmail) ? normalizeEmail(state.senderEmail) : '');
      const entered = window.prompt('Send a test copy to which email address?', suggested);
      if (entered === null) return;
      address = normalizeEmail(entered);
      if (!GM.isValidSyntax(address)) {
        GM.showToast('Enter a valid email address for the test send.', 'error');
        return;
      }
    } else {
      address = (el.testSendAddress?.value || '').trim();
      if (!address && hasGoogleSender() && state.senderEmail && GM.isValidSyntax(state.senderEmail)) {
        address = state.senderEmail;
      }
      address = normalizeEmail(address);
      if (!GM.isValidSyntax(address)) {
        if (GM.showWorkspaceView) GM.showWorkspaceView('preflight');
        GM.showToast('Enter a valid test recipient address in Pre-Send Check (for example your own email) first.', 'error');
        setTimeout(() => el.testSendAddress?.focus({ preventScroll: true }), 180);
        return;
      }
    }
    state.testAddress = address;
    GM.savePrefs();

    const sample = GM.getPreviewRecipient();
    const target = { ...sample, email: address };
    const payload = { ...GM.getComposerPayload(), cc: '', bcc: '' };
    dispatchToGmail([target], payload, { isTest: true, stripCcBcc: true });
  }

  /* ---------- Schedule Send ---------- */
  function localTimezoneLabel() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time';
      const offsetMin = -new Date().getTimezoneOffset();
      const sign = offsetMin >= 0 ? '+' : '-';
      const abs = Math.abs(offsetMin);
      const hh = String(Math.floor(abs / 60)).padStart(2, '0');
      const mm = String(abs % 60).padStart(2, '0');
      return `${tz} (UTC${sign}${hh}:${mm})`;
    } catch {
      return 'your local timezone';
    }
  }

  function toLocalInputValue(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function renderScheduledList() {
    if (!el.scheduledList) return;
    const tz = localTimezoneLabel();
    if (el.scheduleTimezone) el.scheduleTimezone.textContent = `SCHEDULED IN ${tz.toUpperCase()}`;
    if (el.scheduledTimezone) el.scheduledTimezone.textContent = `ALL TIMES SHOWN IN ${tz.toUpperCase()}`;
    if (el.scheduledCount) el.scheduledCount.textContent = state.scheduled.length;

    if (el.wsMetaScheduled) {
      const jobs = state.scheduled;
      const paused = jobs.filter((job) => job.paused).length;
      el.wsMetaScheduled.classList.remove('is-ok', 'is-warn', 'is-err', 'is-off');
      if (jobs.length === 0) {
        el.wsMetaScheduled.textContent = '0';
      } else {
        el.wsMetaScheduled.textContent = `${jobs.length} JOB${jobs.length === 1 ? '' : 'S'}`;
        el.wsMetaScheduled.classList.add(paused > 0 ? 'is-warn' : 'is-ok');
      }
    }

    if (state.scheduled.length === 0) {
      state.rescheduleId = null;
      el.scheduledList.innerHTML = '<p class="muted text-xs">No scheduled emails yet. Open Compose &amp; Preview, expand Send Options and pick a future date and time to queue one.</p>';
      return;
    }

    el.scheduledList.innerHTML = state.scheduled
      .slice()
      .sort((a, b) => new Date(a.due) - new Date(b.due))
      .map((item) => {
        const recipients = Array.isArray(item.recipients) ? item.recipients.length : 0;
        const statusTag = item.paused
          ? '<span class="status-pill typo">PAUSED</span>'
          : item.lastError
            ? `<span class="status-pill invalid" title="${escapeHtml(item.lastError)}">RETRY ${item.attempts || 1}/3</span>`
            : '<span class="status-pill gmail">QUEUED</span>';
        const editing = state.rescheduleId === item.id;
        const localDue = toLocalInputValue(new Date(item.due));
        return (
          `<div class="scheduled-item${item.paused ? ' is-paused' : ''}">` +
            `<div class="scheduled-item-main">` +
              `<div class="scheduled-item-title"><strong>${escapeHtml(item.subject || 'Scheduled email')}</strong>${statusTag}</div>` +
              `<span class="muted text-xs mono">${escapeHtml(GM.formatScheduleDate(item.due))} / ${recipients} RECIPIENT${recipients === 1 ? '' : 'S'}${item.payload && item.payload.cc ? ' / CC' : ''}${item.payload && item.payload.bcc ? ' / BCC' : ''}</span>` +
              (item.lastError ? `<span class="scheduled-error mono">LAST ERROR: ${escapeHtml(item.lastError)}</span>` : '') +
            `</div>` +
            `<div class="scheduled-actions">` +
              `<button type="button" class="btn btn-ghost btn-sm" data-schedule-action="toggle" data-id="${escapeHtml(item.id)}">${item.paused ? 'RESUME' : 'PAUSE'}</button>` +
              `<button type="button" class="btn btn-outline btn-sm" data-schedule-action="reschedule" data-id="${escapeHtml(item.id)}">RESCHEDULE</button>` +
              `<button type="button" class="btn btn-ghost btn-sm scheduled-cancel" data-schedule-action="cancel" data-id="${escapeHtml(item.id)}">CANCEL</button>` +
            `</div>` +
            (editing
              ? `<div class="reschedule-row"><label class="mono text-xs" for="reschedule-input">NEW DATE &amp; TIME (${escapeHtml(tz)})</label><div class="schedule-row"><input id="reschedule-input" type="datetime-local" class="select-input" value="${localDue}" /><button type="button" class="btn btn-primary btn-sm" data-schedule-action="save-reschedule" data-id="${escapeHtml(item.id)}">SAVE</button><button type="button" class="btn btn-ghost btn-sm" data-schedule-action="abort-reschedule">BACK</button></div></div>`
              : '') +
          `</div>`
        );
      })
      .join('');
  }

  function scheduleCurrentSend() {
    const when = el.scheduleDateTime ? el.scheduleDateTime.value : '';
    if (!when) {
      GM.showToast('Pick a future date and time first.', 'error');
      return;
    }
    const due = new Date(when);
    if (Number.isNaN(due.getTime())) { GM.showToast('That schedule date is invalid.', 'error'); return; }
    if (due.getTime() <= Date.now()) { GM.showToast('Choose a time in the future.', 'error'); return; }

    const targets = effectiveTargetsByMode(getActiveTargetMode());
    if (targets.length === 0) { GM.showToast('No valid, unsuppressed recipients match this audience.', 'error'); return; }
    const attachmentError = GM.getAttachmentLimitError ? GM.getAttachmentLimitError(state.attachments) : '';
    if (attachmentError) { GM.showToast(attachmentError, 'error'); return; }

    const payload = GM.getComposerPayload();
    const ccCheck = GM.validateEmailField(payload.cc, 'Cc');
    if (!ccCheck.ok) { GM.showToast(ccCheck.message, 'error'); return; }
    const bccCheck = GM.validateEmailField(payload.bcc, 'Bcc');
    if (!bccCheck.ok) { GM.showToast(bccCheck.message, 'error'); return; }

    const job = {
      id: `sched_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      due: due.toISOString(),
      subject: payload.subject,
      payload,
      recipients: targets.map((person) => ({ name: person.name, email: normalizeEmail(person.email) })),
      paused: false,
      attempts: 0,
      lastError: '',
    };
    state.scheduled.push(job);
    GM.writeJsonStorage(K.SCHEDULED, state.scheduled);
    renderScheduledList();
    /* Jump to the Scheduled Sends view so the new job and its controls are visible */
    if (GM.showWorkspaceView) GM.showWorkspaceView('scheduled');
    el.scheduleDateTime.value = '';
    GM.showToast(`Scheduled “${job.subject}” for ${GM.formatScheduleDate(job.due)} (${localTimezoneLabel()}).`, 'success');
    if (!hasGoogleSender()) {
      GM.showToast('Reminder: connect your Gmail before the scheduled time so it can send automatically. Keep this browser tab open.', 'info');
    }
  }

  function handleScheduleAction(action, id) {
    const job = state.scheduled.find((item) => item.id === id);
    if (action === 'abort-reschedule') {
      state.rescheduleId = null;
      renderScheduledList();
      return;
    }
    if (!job) return;

    if (action === 'toggle') {
      job.paused = !job.paused;
      if (!job.paused) { job.attempts = 0; job.lastError = ''; }
      GM.writeJsonStorage(K.SCHEDULED, state.scheduled);
      renderScheduledList();
      GM.showToast(job.paused ? `Paused “${job.subject}”.` : `Resumed “${job.subject}”.`, 'info');
      return;
    }

    if (action === 'reschedule') {
      state.rescheduleId = id;
      renderScheduledList();
      return;
    }

    if (action === 'save-reschedule') {
      const input = document.getElementById('reschedule-input');
      const next = input ? new Date(input.value) : null;
      if (!next || Number.isNaN(next.getTime())) { GM.showToast('Pick a valid date and time.', 'error'); return; }
      if (next.getTime() <= Date.now()) { GM.showToast('Choose a future date and time.', 'error'); return; }
      job.due = next.toISOString();
      job.attempts = 0;
      job.lastError = '';
      state.rescheduleId = null;
      GM.writeJsonStorage(K.SCHEDULED, state.scheduled);
      renderScheduledList();
      GM.showToast(`Rescheduled “${job.subject}” for ${GM.formatScheduleDate(job.due)}.`, 'success');
      return;
    }

    if (action === 'cancel') {
      if (!confirm(`Cancel the scheduled email “${job.subject}”?`)) return;
      state.scheduled = state.scheduled.filter((item) => item.id !== id);
      if (state.rescheduleId === id) state.rescheduleId = null;
      GM.writeJsonStorage(K.SCHEDULED, state.scheduled);
      renderScheduledList();
      GM.showToast('Scheduled email canceled.', 'success');
    }
  }

  async function processScheduledQueue() {
    if (state.sending || state.scheduled.length === 0) return;
    const dueJobs = state.scheduled.filter((job) => !job.paused && new Date(job.due).getTime() <= Date.now());
    if (dueJobs.length === 0) return;

    if (!hasGoogleSender()) {
      dueJobs.forEach((job) => {
        if (state.warnedScheduleIds.has(job.id)) return;
        state.warnedScheduleIds.add(job.id);
        GM.showToast(`Scheduled email “${job.subject}” is due, but no Gmail account is connected.`, 'error');
      });
      return;
    }

    for (const job of dueJobs) {
      if (state.sending) break;
      GM.showToast(`Sending scheduled email: ${job.subject}`, 'info');
      const summary = await dispatchToGmail(job.recipients, job.payload, { scheduled: true, batchId: `gm_sched_${job.id}` });
      if (!summary) continue;

      const okEmails = new Set(summary.results.filter((r) => r.ok).map((r) => r.email));
      const remaining = job.recipients.filter((r) => !okEmails.has(normalizeEmail(r.email)));

      if (remaining.length === 0) {
        /* Fully delivered → remove from queue */
        state.scheduled = state.scheduled.filter((item) => item.id !== job.id);
        state.warnedScheduleIds.delete(job.id);
      } else {
        /* Keep only failed recipients; retry later (max 3 attempts then pause) */
        job.recipients = remaining;
        job.attempts = (job.attempts || 0) + 1;
        const firstFail = summary.results.find((r) => !r.ok);
        job.lastError = summary.transportError || firstFail?.detail || 'Some recipients failed.';
        if (job.attempts >= 3) {
          job.paused = true;
          job.lastError = `Paused after 3 attempts: ${job.lastError}`;
          GM.showToast(`Scheduled “${job.subject}” paused after 3 failed attempts. Check the sender and resume it.`, 'error');
        } else {
          job.due = new Date(Date.now() + 5 * 60000).toISOString();
          GM.showToast(`Scheduled “${job.subject}” partially failed. ${remaining.length} recipient(s) will retry in 5 minutes.`, 'info');
        }
      }
      GM.writeJsonStorage(K.SCHEDULED, state.scheduled);
    }
    renderScheduledList();
  }

  /* ---------- Throttle UI sync ---------- */
  function syncThrottleInputs() {
    const t = getThrottle();
    if (el.throttleDelay) el.throttleDelay.value = t.delayMs;
    if (el.throttleDomainCap) el.throttleDomainCap.value = t.domainCap;
    if (el.throttleRetries) el.throttleRetries.value = t.retries;
  }

  function readThrottleInputs() {
    state.throttle = {
      delayMs: Math.min(15000, Math.max(0, Number(el.throttleDelay?.value) || 0)),
      domainCap: Math.min(500, Math.max(1, Number(el.throttleDomainCap?.value) || 20)),
      retries: Math.min(5, Math.max(0, Number(el.throttleRetries?.value) || 0)),
    };
    GM.savePrefs();
  }

  function startBulkSend() {
    const pf = updatePreflight();
    const targets = pf.effective;
    if (targets.length === 0) {
      const msg = pf.mode === 'selected'
        ? 'No recipients are selected. Tick recipients in the Recipients tab first.'
        : 'No valid, unsuppressed recipients match this audience.';
      GM.showToast(msg, 'error');
      return;
    }
    if (pf.attachmentError) {
      GM.showToast(pf.attachmentError, 'error');
      return;
    }
    if (hasGoogleSender()) {
      const extra = pf.tokenIssues ? `\n\nWarning: ${pf.tokenIssues} unknown or malformed token(s) will be removed or fall back to defaults.` : '';
      const nameNote = pf.missingNames ? `\n${pf.missingNames} recipient(s) have no name and will use “${GM.FALLBACK_NAME}”.` : '';
      const suppNote = pf.suppressed ? `\n${pf.suppressed} suppressed address(es) will be skipped.` : '';
      const invalidNote = pf.invalidExcluded ? `\n${pf.invalidExcluded} invalid address(es) will be skipped.` : '';
      if (!confirm(`Send "${el.emailSubject.value.trim() || 'this email'}" to ${targets.length} recipient(s) now?${suppNote}${invalidNote}${nameNote}${extra}`)) return;
    }
    dispatchToGmail(targets);
  }

  function openDeliverySend() {
    if (GM.switchTab) GM.switchTab('delivery');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => el.simpleTargetMode?.focus({ preventScroll: true }), 180);
  }

  /* ---------- Event wiring ---------- */
  function initDelivery() {
    /* Suppression list */
    renderSuppressionList();
    el.addSuppressionBtn?.addEventListener('click', () => {
      if (addSuppressed(el.suppressionInput.value)) el.suppressionInput.value = '';
    });
    el.suppressionInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (addSuppressed(el.suppressionInput.value)) el.suppressionInput.value = '';
      }
    });
    el.suppressionList?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-unsuppress]');
      if (btn) removeSuppressed(btn.dataset.unsuppress);
    });

    /* Throttle settings */
    syncThrottleInputs();
    [el.throttleDelay, el.throttleDomainCap, el.throttleRetries].forEach((input) => {
      input?.addEventListener('change', () => {
        readThrottleInputs();
        syncThrottleInputs();
      });
    });

    /* Test send */
    if (el.testSendAddress) {
      el.testSendAddress.value = state.testAddress || '';
      el.testSendAddress.addEventListener('change', () => {
        state.testAddress = el.testSendAddress.value.trim();
        GM.savePrefs();
      });
    }
    el.testSendBtn?.addEventListener('click', testSendToSelf);
    el.progressTestBtn?.addEventListener('click', testSendToSelf);

    /* Main send / specific send */
    el.sendBulkGmailBtn.addEventListener('click', startBulkSend);
    el.simpleSendNowBtn?.addEventListener('click', startBulkSend);
    el.simpleReviewSendBtn?.addEventListener('click', openDeliverySend);
    el.simpleTargetMode?.addEventListener('change', () => {
      if (GM.updatePreflight) GM.updatePreflight();
      if (GM.updateRecipientToLabel) GM.updateRecipientToLabel();
    });

    el.sendSpecificBtn.addEventListener('click', () => {
      const chosenEmail = normalizeEmail(el.specificRecipientSelect.value);
      const target = state.list.find((r) => normalizeEmail(r.email) === chosenEmail);
      if (!target) {
        GM.showToast('Select a specific recipient first.', 'error');
        return;
      }
      if (isSuppressed(chosenEmail)) {
        GM.showToast(`${chosenEmail} is on the suppression list. Remove it there before sending.`, 'error');
        return;
      }
      el.previewRecipientSelect.value = chosenEmail;
      GM.renderPreview();
      dispatchToGmail([target]);
    });

    /* Reports + failed-only retry */
    refreshRunActions();
    el.retryFailedBtn?.addEventListener('click', retryFailedOnly);
    el.downloadCsvBtn?.addEventListener('click', downloadReportCsv);
    el.downloadJsonBtn?.addEventListener('click', downloadReportJson);

    /* Schedule send + queue controls */
    el.scheduleSendBtn.addEventListener('click', scheduleCurrentSend);
    el.scheduledList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-schedule-action]');
      if (!btn) return;
      handleScheduleAction(btn.dataset.scheduleAction, btn.dataset.id);
    });

    refreshRunActions();
    setInterval(processScheduledQueue, 20000);
  }

  Object.assign(GM, {
    initDelivery,
    testSendToSelf,
    dispatchToGmail,
    updatePreflight,
    computePreflight,
    getActiveTargetMode,
    renderSimpleSendSummary,
    effectiveTargetsByMode,
    rawTargetsByMode,
    isSuppressed,
    renderScheduledList,
    processScheduledQueue,
    downloadReportCsv,
    downloadReportJson,
    updateProgressMeta,
    readPendingRetry,
    clearPendingRetry,
    restoreLastRun,
    refreshRunActions,
  });
})();
