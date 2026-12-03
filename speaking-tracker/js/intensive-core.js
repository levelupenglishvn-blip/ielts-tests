/* intensive-core.js — Speaking Intensive: shared logic used by the student and teacher screens.
 * Content: data/intensive/program.js (catalog, competencies, orientation) + one data file per module (loaded on demand).
 * Server : actions "intensive*" in backend/Code.gs. Nothing here is specific to one topic. */
(function () {
  'use strict';
  const LU = window.LU, h = LU.h, P = window.LU_INTENSIVE;
  const SI = LU.SI = { P: P };

  /* ---------------------------------------------------------------- small helpers */
  /** "**bold**" markup of the content files -> safe HTML. */
  SI.md = s => LU.raw(LU.esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'));
  SI.comp = id => P.competencies.find(c => c.id === id) || { id: id, name: id, goal: '' };
  SI.catalog = () => P.core.concat(P.extension);
  SI.entry = id => P.find(id);
  SI.isCore = id => P.core.some(m => m.id === id);
  SI.title = id => { const e = SI.entry(id); return e ? (SI.isCore(id) ? 'Module ' + e.no : e.no) + ' · ' + e.topic : id; };
  SI.fmtDate = iso => { const d = new Date(iso); return iso && !isNaN(d) ? d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''; };
  SI.fmtSec = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /** Loads a module's content file once (script tag: allowed by the CSP because it is same-origin). */
  const loading = {};
  SI.loadModule = function (id) {
    if (P.modules[id]) return Promise.resolve(P.modules[id]);
    const e = SI.entry(id);
    if (!e || !e.content) return Promise.resolve(null);
    if (!loading[id]) loading[id] = new Promise(resolve => {
      const s = document.createElement('script'); s.src = e.content; s.async = true;
      s.onload = () => resolve(P.modules[id] || null); s.onerror = () => { delete loading[id]; resolve(null); };
      document.head.appendChild(s);
    });
    return loading[id];
  };

  /* ---------------------------------------------------------------- statuses
   * Assignment status (who decided)  : 'assigned' (Teacher Assigned) | 'self' (Self-directed Practice)
   * Learning status (how far)        : not_started | in_progress | submitted | reviewed  — independent of each other. */
  SI.LEARN = {
    not_started: { label: 'Chưa bắt đầu', en: 'Not Started', glyph: '○' },
    in_progress: { label: 'Đang học', en: 'In Progress', glyph: '●' },
    submitted: { label: 'Đã nộp', en: 'Submitted', glyph: '↑' },
    reviewed: { label: 'Đã có feedback', en: 'Reviewed', glyph: '✓' }
  };
  SI.progressOf = (st, id) => { try { return JSON.parse((st.state || {})['progress:' + id] || 'null') || null; } catch (e) { return null; } };
  SI.subOf = (st, id) => (st.submissions || []).find(s => s.moduleId === id) || null;
  SI.isAssigned = (st, id) => (st.assignments || []).some(a => a.moduleId === id);
  SI.learnStatus = function (st, id) {
    const sub = SI.subOf(st, id);
    if (sub && sub.status === 'reviewed') return 'reviewed';
    if (sub && sub.status === 'submitted') return 'submitted';
    const p = SI.progressOf(st, id);
    if (sub || (p && (p.pct > 0 || p.touched))) return 'in_progress';
    return 'not_started';
  };
  SI.learnBadge = key => { const x = SI.LEARN[key]; return h`<span class="si-badge ${key}">${x.glyph} ${x.label}</span>`; };
  SI.assignBadge = (st, id) => SI.isAssigned(st, id) ? h`<span class="si-badge assigned">Thầy giao</span>`
    : (SI.learnStatus(st, id) !== 'not_started' ? h`<span class="si-badge self">Tự luyện</span>` : '');
  /** The focus to apply now = the Personal Focus of the teacher's MOST RECENT completed feedback (none if that feedback has none). */
  SI.currentFocus = st => (st.latestFeedback && st.latestFeedback.focus && st.latestFeedback.focus.length) ? st.latestFeedback : null;

  /* ---------------------------------------------------------------- progress model of one module
   * { pct, touched, p1:{i:{step,done,kw[],notes}}, p2:{...}, p3:{...}, ex1:{answers[],checked,score,best}, ex2:{done[]}, check:[], pref:{} } */
  SI.blankProgress = () => ({ v: 1, pct: 0, p1: {}, p2: {}, p3: {}, ex1: {}, ex2: {}, check: [], pref: {} });
  SI.computePct = function (mod, p) {
    if (!mod) return 0;
    let total = 0, done = 0;
    ['p1', 'p3'].forEach(k => { const list = mod[k === 'p1' ? 'part1' : 'part3'].questions; total += list.length; list.forEach((_, i) => { if (p[k][i] && p[k][i].done) done++; }); });
    total += 1; if (p.p2 && p.p2.done) done++;
    total += 1; if (p.ex1 && p.ex1.checked) done++;
    total += 1; if (p.ex2 && Array.isArray(p.ex2.done) && p.ex2.done.filter(Boolean).length >= mod.vocab.ex2.sentences.length) done++;
    return Math.round(done / total * 100);
  };

  /* ---------------------------------------------------------------- API */
  SI.api = {
    state: studentId => LU.api.call('intensiveState', studentId ? { studentId: studentId } : {}),
    saveState: (key, value) => LU.api.call('intensiveSaveState', { key: key, value: value }),
    start: (moduleId, questions) => LU.api.call('intensiveStartSubmission', { moduleId: moduleId, questions: questions }),
    upload: (submissionId, slot, mime, data, seconds) => LU.api.call('intensiveUploadRecording', { submissionId: submissionId, slot: slot, mime: mime, data: data, seconds: seconds }, { timeoutMs: 120000 }),
    recording: (submissionId, slot) => LU.api.call('intensiveGetRecording', { submissionId: submissionId, slot: slot }),
    submit: submissionId => LU.api.call('intensiveSubmit', { submissionId: submissionId }),
    feedback: submissionId => LU.api.call('intensiveGetFeedback', { submissionId: submissionId }),
    overview: () => LU.api.call('intensiveTeacherOverview'),
    assign: (studentId, moduleId, on) => LU.api.call('intensiveAssign', { studentId: studentId, moduleId: moduleId, on: on }),
    review: submissionId => LU.api.call('intensiveGetReview', { submissionId: submissionId }),
    saveFeedback: (submissionId, data, complete) => LU.api.call('intensiveSaveFeedback', { submissionId: submissionId, data: data, complete: !!complete })
  };
  /** The 5 recording questions offered to the server; it keeps 2 random Part 1 + Part 2 + 2 random Part 3, once. */
  SI.submissionQuestions = mod => ({ part1: mod.part1.questions.map(q => q.q), part2: { cue: mod.part2.cue, bullets: mod.part2.bullets }, part3: mod.part3.questions.map(q => q.q) });

  /** Recording from the server -> object URL (blob: URLs are allowed by the CSP media-src). Cached per submission+slot. */
  const audioCache = {};
  SI.recordingUrl = async function (subId, slot) {
    const k = subId + '|' + slot; if (audioCache[k]) return audioCache[k];
    const r = await SI.api.recording(subId, slot);
    const bin = atob(r.data), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return (audioCache[k] = URL.createObjectURL(new Blob([u8], { type: r.mime })));
  };
  SI.setRecordingUrl = (subId, slot, url) => { audioCache[subId + '|' + slot] = url; };
  SI.blobToBase64 = blob => new Promise((resolve, reject) => {
    const fr = new FileReader(); fr.onload = () => resolve(String(fr.result).split(',')[1] || ''); fr.onerror = () => reject(fr.error); fr.readAsDataURL(blob);
  });

  /* ---------------------------------------------------------------- modal (re-uses the app's <dialog>) */
  SI.modal = function (inner, opts) {
    opts = opts || {};
    const dlg = document.getElementById('dlg'); if (!dlg) return Promise.resolve(null);
    if (dlg.open) dlg.close();
    dlg.innerHTML = h`<div class="si-modal ${opts.cls || ''}">${inner}</div>`.s;
    return new Promise(resolve => {
      let done = false;
      const finish = v => { if (done) return; done = true; dlg.removeEventListener('click', onClick); dlg.removeEventListener('close', onClose); if (dlg.open) dlg.close(); dlg.innerHTML = ''; resolve(v); };
      const onClick = e => { const b = e.target.closest('[data-si-close]'); if (b) finish(b.dataset.siClose || 'ok'); else if (e.target === dlg) finish('backdrop'); };
      const onClose = () => finish('esc');
      dlg.addEventListener('click', onClick); dlg.addEventListener('close', onClose);
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      const f = dlg.querySelector('[autofocus]'); if (f) f.focus();
    });
  };
  SI.orientationHtml = function () {
    const o = P.orientation;
    return h`<div class="si-orient" role="document">
      <div class="si-orient-top">${LU.wordmark()}<h2>${o.title}</h2><p class="si-tag">${o.tagline}</p></div>
      <h3>${o.goalsTitle}</h3>
      <div class="si-goals">${o.goals.map(g => h`<div class="si-goal"><b>${g.name}</b><p>${g.text}</p></div>`)}</div>
      <p class="si-result">${o.goalsResult}</p>
      <h3>${o.compTitle}</h3><p class="si-muted">${o.compIntro}</p>
      <ol class="si-comp-list">${P.competencies.map(c => h`<li><b>${c.name}:</b> ${c.goal}</li>`)}</ol>
      <p class="si-closing">${o.closing}</p>
      <div class="si-modal-act"><button class="btn primary lg" data-si-close="start" autofocus>${o.button}</button></div></div>`;
  };
  SI.showOrientation = () => SI.modal(SI.orientationHtml(), { cls: 'wide' });
  SI.focusHtml = function (fb, startLabel) {
    return h`<div class="si-focus-pop"><p class="eyebrow">Based on your teacher's feedback</p><h2>YOUR PERSONAL FOCUS</h2>
      ${fb.focus.map(f => h`<div class="si-focus-item"><h3>${SI.comp(f.competency).name}</h3><p>${f.note}</p></div>`)}
      <p class="si-muted">Hãy chú ý vận dụng những feedback này trong quá trình luyện tập module mới.</p>
      <p class="si-src">Từ feedback ${SI.title(fb.moduleId)}${fb.completedAt ? ' · ' + SI.fmtDate(fb.completedAt) : ''}</p>
      <div class="si-modal-act"><button class="btn primary lg" data-si-close="start" autofocus>${startLabel || 'Start Module'}</button></div></div>`;
  };
  SI.focusPanel = function (fb, compact) {
    if (!fb) return '';
    return h`<section class="si-focus-panel ${compact ? 'compact' : ''}" aria-label="Personal Focus">
      <div class="si-fp-h"><span class="eyebrow">Your Personal Focus</span><small>Từ feedback ${SI.title(fb.moduleId)}</small></div>
      <div class="si-fp-list">${fb.focus.map(f => h`<div><b>${SI.comp(f.competency).name}</b><p>${f.note}</p></div>`)}</div></section>`;
  };

  /* ---------------------------------------------------------------- timers (one at a time; survive re-renders) */
  const TM = SI.timer = { id: null, mode: null, t0: 0, acc: 0, run: false, iv: null, target: '' };
  function paint() {
    document.querySelectorAll('[data-si-timer]').forEach(el => {
      const mine = el.dataset.siTimer === TM.id;
      const disp = el.querySelector('.si-t-disp'), msg = el.querySelector('.si-t-msg');
      el.classList.toggle('on', mine && TM.run);
      if (!mine) { if (disp) disp.textContent = el.dataset.kind === 'p2' ? '1:00' : '0:00'; if (msg) msg.textContent = el.dataset.idle || ''; setBtns(el, false); return; }
      const sec = TM.acc + (TM.run ? (Date.now() - TM.t0) / 1000 : 0);
      if (el.dataset.kind === 'p2') {
        if (TM.mode === 'prep') { disp.textContent = SI.fmtSec(60 - sec); msg.textContent = 'Chuẩn bị · 1 phút'; if (sec >= 60) { TM.mode = 'speak'; TM.acc = 0; TM.t0 = Date.now(); } }
        else { disp.textContent = SI.fmtSec(sec); msg.textContent = sec >= 120 ? 'Hết 2 phút' : (sec >= 90 ? 'Đã đủ 1,5 phút · tối đa 2 phút' : 'Đang nói · tối đa 2 phút'); if (sec >= 120) stop(); }
      } else {
        disp.textContent = SI.fmtSec(sec); msg.textContent = TM.run ? 'Đang nói · tham khảo ' + (el.dataset.target || '') : (sec ? 'Đã dừng' : el.dataset.idle || '');
        if (sec >= 180) stop();
      }
      setBtns(el, true);
    });
  }
  function setBtns(el, mine) {
    const go = el.querySelector('[data-action="si-t-go"]'), st = el.querySelector('[data-action="si-t-stop"]');
    if (go) go.hidden = mine && TM.run; if (st) st.hidden = !(mine && TM.run);
  }
  function stop() { if (TM.run) { TM.acc += (Date.now() - TM.t0) / 1000; TM.run = false; } clearInterval(TM.iv); TM.iv = null; }
  SI.stopTimer = () => { stop(); TM.id = null; paint(); };
  SI.paintTimers = paint;
  LU.actions['si-t-go'] = el => {
    const box = el.closest('[data-si-timer]'), id = box.dataset.siTimer, p2 = box.dataset.kind === 'p2', speakNow = el.dataset.mode === 'speak';
    if (TM.id !== id) { stop(); TM.id = id; TM.acc = 0; TM.mode = p2 ? (speakNow ? 'speak' : 'prep') : 'speak'; }
    else if (p2 && speakNow) { TM.mode = 'speak'; TM.acc = 0; }
    TM.run = true; TM.t0 = Date.now(); clearInterval(TM.iv); TM.iv = setInterval(paint, 250); paint();
  };
  LU.actions['si-t-stop'] = () => { stop(); paint(); };
  LU.actions['si-t-reset'] = el => { if (TM.id === el.closest('[data-si-timer]').dataset.siTimer) { stop(); TM.id = null; } paint(); };
  /** kind 'q' = stopwatch with a target range; kind 'p2' = 1:00 preparation then up to 2:00 speaking. */
  SI.timerHtml = function (id, kind, target) {
    const p2 = kind === 'p2';
    return h`<div class="si-timer" data-si-timer="${id}" data-kind="${kind}" data-target="${target || ''}" data-idle="${p2 ? '1 phút chuẩn bị → tối đa 2 phút nói' : 'Tham khảo ' + (target || '')}">
      <span class="si-t-disp" aria-live="off">${p2 ? '1:00' : '0:00'}</span><span class="si-t-msg">${p2 ? '1 phút chuẩn bị → tối đa 2 phút nói' : 'Tham khảo ' + (target || '')}</span>
      <span class="si-t-btns"><button type="button" class="btn ghost sm" data-action="si-t-go">${p2 ? 'Bắt đầu chuẩn bị' : 'Bấm giờ'}</button>
      ${p2 ? h`<button type="button" class="btn ghost sm" data-action="si-t-go" data-mode="speak">Nói ngay</button>` : ''}
      <button type="button" class="btn dark sm" data-action="si-t-stop" hidden>Dừng</button>
      <button type="button" class="linkbtn" data-action="si-t-reset">Đặt lại</button></span></div>`;
  };

  /* ---------------------------------------------------------------- microphone recorder (one at a time) */
  const REC = SI.rec = { slot: null, mr: null, chunks: [], t0: 0, iv: null, stream: null, max: 120 };
  SI.canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  SI.startRecording = async function (slot, maxSec, onTick, onDone) {
    if (REC.mr) return false;
    const stream = await SI.micStream();
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    const type = types.find(t => window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const mr = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
    Object.assign(REC, { slot: slot, mr: mr, chunks: [], t0: Date.now(), stream: stream, max: maxSec || 120 });
    mr.ondataavailable = e => { if (e.data && e.data.size) REC.chunks.push(e.data); };
    mr.onstop = () => {
      const secs = (Date.now() - REC.t0) / 1000, blob = new Blob(REC.chunks, { type: (mr.mimeType || type || 'audio/webm') });
      clearInterval(REC.iv);            // the microphone stays open for the next take (no new permission prompt)
      const s = REC.slot; Object.assign(REC, { slot: null, mr: null, chunks: [], stream: null, iv: null });
      onDone(s, blob, secs);
    };
    mr.start(1000);
    REC.iv = setInterval(() => { const s = (Date.now() - REC.t0) / 1000; onTick(slot, s); if (s >= REC.max) SI.stopRecording(); }, 250);
    return true;
  };
  SI.stopRecording = () => { if (REC.mr && REC.mr.state !== 'inactive') REC.mr.stop(); };
  /* Ask for the microphone ONCE per visit and reuse it for every take and every re-record.
     (Browsers ask again whenever a page requests the mic anew; Chrome cannot remember "Allow" for a file opened from disk.) */
  let mic = null;
  SI.micStream = async function () {
    if (mic && mic.getAudioTracks().some(t => t.readyState === 'live')) return mic;
    mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    return mic;
  };
  /* Turn the microphone off when the student leaves the recording page (the browser's red mic icon disappears). */
  SI.releaseMic = function () { if (REC.mr) return; if (mic) { mic.getTracks().forEach(t => t.stop()); mic = null; } };
  window.addEventListener('hashchange', () => { if (!/\/submit$/.test(location.hash)) SI.releaseMic(); });
  window.addEventListener('pagehide', () => { if (mic) { mic.getTracks().forEach(t => t.stop()); mic = null; } });
})();
