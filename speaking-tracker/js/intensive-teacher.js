/* intensive-teacher.js — Speaking Intensive for the teacher (role: Speaking Coach — Diagnose · Intervene · Monitor).
 * Routes: #/t/intensive (review queue + students) · #/t/intensive/student/<id> · #/t/intensive/review/<submissionId>
 *         #/t/intensive/module/<id>/... (content preview, rendered by intensive-student.js in 'teacher' mode)
 * Feedback keeps the 4 IELTS criteria; Fluency & Coherence is diagnosed with the 6 Core Speaking Competencies (no score each);
 * the teacher chooses at most 2 of them as the Personal Focus, written ONCE here and shown to the student automatically. */
(function () {
  'use strict';
  const LU = window.LU, h = LU.h, SI = LU.SI, P = SI.P;
  const TS = { ov: null, err: null, rv: null, form: null, saving: false, assignSel: {} };
  const shell = body => LU.teacherShell('intensive', body);

  LU.routes.intensive = function (navId, rest) {
    rest = rest || [];
    if (rest[0] === 'module' && rest[1]) return SI.route({ mode: 'teacher', sid: null, base: '#/t/intensive', shell: shell }, ['m'].concat(rest.slice(1)), navId);
    if (rest[0] === 'review' && rest[1]) return reviewView(decodeURIComponent(rest[1]), navId);
    if (rest[0] === 'student' && rest[1]) return studentView(decodeURIComponent(rest[1]), navId);
    return overviewView(navId);
  };
  async function loadOv(navId) {
    LU.render(shell(h`<div class="loading" role="status">Đang tải Speaking Intensive…</div>`));
    try { TS.ov = await SI.api.overview(); TS.err = null; } catch (e) { TS.err = e; }
    return navId === LU.navId;
  }
  const errView = () => shell(h`<div class="notice bad">${LU.errText(TS.err, 'load')}<div class="row"><button class="btn dark sm" data-action="si-t-reload">Thử lại</button></div></div>`);
  LU.actions['si-t-reload'] = () => LU.route();
  /** Teacher-side copy of a student's data in the shape the shared status helpers expect. */
  function stOf(s) {
    const state = {}; Object.keys(s.progress || {}).forEach(id => { state['progress:' + id] = JSON.stringify({ pct: s.progress[id].pct, touched: true }); });
    return { assignments: s.assignments, submissions: s.submissions, state: state, latestFeedback: s.latestFeedback };
  }
  const available = () => P.core.filter(e => e.status === 'available');
  function focusChips(fb) {
    const f = fb && fb.focus && fb.focus.length ? fb.focus : null;
    return f ? h`<span class="si-chips">${f.map(x => h`<span class="si-chip focus">${SI.comp(x.competency).name}</span>`)}</span>` : h`<span class="si-muted small">—</span>`;
  }
  function assignControl(s) {
    const st = stOf(s), opts = available().filter(e => !SI.isAssigned(st, e.id));
    if (!opts.length) return h`<span class="si-muted small">Đã giao hết module đang mở</span>`;
    const sel = TS.assignSel[s.id] || opts[0].id;
    return h`<span class="si-assign"><select data-change="si-assign-sel" data-sid="${s.id}" aria-label="Chọn module để giao cho ${s.name}">${opts.map(e => h`<option value="${e.id}" ${e.id === sel ? 'selected' : ''}>${SI.title(e.id)}</option>`)}</select>
      <button class="btn primary sm" data-action="si-assign" data-sid="${s.id}">Giao</button></span>`;
  }
  LU.changes['si-assign-sel'] = el => { TS.assignSel[el.dataset.sid] = el.value; };
  LU.actions['si-assign'] = async el => {
    const sid = el.dataset.sid, s = TS.ov.students.find(x => x.id === sid), opts = available().filter(e => !SI.isAssigned(stOf(s), e.id));
    const mid = el.dataset.mid || TS.assignSel[sid] || (opts[0] && opts[0].id); if (!mid) return;
    const on = el.dataset.on !== '0';
    el.disabled = true;
    try { const r = await SI.api.assign(sid, mid, on); s.assignments = r.assignments; LU.toast((on ? 'Đã giao ' : 'Đã bỏ giao ') + SI.title(mid) + ' cho ' + s.name + '.'); }
    catch (e) { LU.toast(LU.errText(e, 'save'), true); }
    delete TS.assignSel[sid]; LU.keepScroll(TS.redraw);
  };

  /* ---------------------------------------------------------------- overview: queue + students */
  async function overviewView(navId) { if (!(await loadOv(navId))) return; TS.redraw = renderOverview; renderOverview(); }
  const qRow = q => h`<li><a class="si-qrow" href="#/t/intensive/review/${q.id}"><span class="nm"><b>${q.name}</b><small>${q.studentId}</small></span>
    <span>${SI.title(q.moduleId)}</span><small>Nộp ${LU.fmtDate(q.submittedAt)}</small>${q.draft ? h`<span class="si-badge in_progress">Feedback nháp</span>` : ''}<span class="btn primary sm">Chấm bài</span></a></li>`;
  function renderOverview() {
    if (TS.err) { LU.render(errView()); return; }
    const ov = TS.ov;
    const rows = ov.students.map(s => {
      const st = stOf(s), cur = s.assignments.filter(a => SI.learnStatus(st, a.moduleId) !== 'reviewed');
      const fb = s.latestFeedback;
      return h`<tr><th scope="row"><a href="#/t/intensive/student/${s.id}"><b>${s.name || '(chưa có tên)'}</b></a><small class="mono">${s.id}</small></th>
        <td>${cur.length ? cur.map(a => h`<div class="si-cell-mod"><span>${SI.title(a.moduleId)}</span>${SI.learnBadge(SI.learnStatus(st, a.moduleId))}</div>`) : h`<span class="si-muted small">Chưa có module đang giao</span>`}</td>
        <td>${fb ? h`<span>${SI.title(fb.moduleId)}</span><small class="si-muted"> · ${SI.fmtDate(fb.completedAt)}</small>` : h`<span class="si-muted small">—</span>`}</td>
        <td>${focusChips(fb)}</td><td>${assignControl(s)}</td></tr>`;
    });
    LU.render(shell(h`<div class="si si-teacher">
      <div class="si-hero"><div><p class="eyebrow">Giáo viên · Speaking Intensive</p><h1>Speaking Coach</h1>
        <p class="si-muted">Diagnose · Intervene · Monitor — giao module, nghe bài nộp, gửi feedback và Personal Focus.</p></div>
        </div>
      <details class="tp-prev"><summary>Xem trước nội dung ${available().length} module</summary>
        <div class="tp-grid">${available().map(e => h`<a class="tp-mod" href="#/t/intensive/module/${e.id}"><span class="tp-sq">${e.no}</span><span>${e.topic}</span></a>`)}</div></details>
      <section class="si-sec"><div class="si-sec-h"><h2>Bài chờ chấm <span class="si-count-pill">${ov.queue.length}</span></h2><small>Bài nộp của module thầy đã giao · cũ nhất ở trên</small></div>
        ${ov.queue.length ? h`<ul class="si-queue">${ov.queue.map(qRow)}</ul>` : h`<div class="si-empty">Không có bài nào đang chờ chấm.</div>`}
        ${ov.optionalQueue.length ? h`<details class="si-opt"><summary>Bài học viên tự nộp (không bắt buộc chấm) · ${ov.optionalQueue.length}</summary><ul class="si-queue">${ov.optionalQueue.map(qRow)}</ul></details>` : ''}</section>
      <section class="si-sec"><div class="si-sec-h"><h2>Học viên</h2><small>${ov.students.length} học viên đang hoạt động · bấm tên để xem 18 module</small></div>
        <div class="si-table-wrap"><table class="si-table si-stu"><thead><tr><th>Học viên</th><th>Module đang giao</th><th>Feedback gần nhất</th><th>Personal Focus hiện tại</th><th>Giao module</th></tr></thead>
        <tbody>${rows}</tbody></table></div></section></div>`));
  }

  /* ---------------------------------------------------------------- one student: 18 modules */
  async function studentView(sid, navId) {
    if (!(await loadOv(navId))) return;
    TS.redraw = () => renderStudent(sid); renderStudent(sid);
  }
  function renderStudent(sid) {
    if (TS.err) { LU.render(errView()); return; }
    const s = TS.ov.students.find(x => x.id === sid);
    if (!s) { LU.render(shell(h`<div class="notice bad">Không tìm thấy học viên (hoặc học viên đang tắt).</div>`)); return; }
    const st = stOf(s);
    const row = e => {
      const avail = e.status === 'available', asg = SI.isAssigned(st, e.id), ls = SI.learnStatus(st, e.id), sub = SI.subOf(st, e.id), pct = s.progress[e.id] ? s.progress[e.id].pct : 0;
      return h`<tr class="${avail || asg ? '' : 'off'}"><th scope="row"><span class="tp-sq${SI.isCore(e.id) ? '' : ' ext'}">${e.no}</span></th><td>${e.topic}${avail ? '' : h` <span class="si-badge soon">${SI.isCore(e.id) ? 'Coming Soon' : 'In Development'}</span>`}</td>
        <td>${asg ? h`<span class="si-badge assigned">Thầy giao</span>` : (ls !== 'not_started' ? h`<span class="si-badge self">Tự luyện</span>` : '')}</td>
        <td>${avail || sub ? SI.learnBadge(ls) : ''}${pct ? h` <small class="si-muted">${pct}%</small>` : ''}</td>
        <td>${sub && sub.status !== 'draft' ? h`<a href="#/t/intensive/review/${sub.id}">${sub.status === 'reviewed' ? 'Xem feedback' : 'Chấm bài'}</a>` : (sub ? h`<small class="si-muted">${sub.slotsDone.length}/5 bản ghi</small>` : '')}</td>
        <td>${asg ? h`<button class="linkbtn" data-action="si-assign" data-sid="${s.id}" data-mid="${e.id}" data-on="0">Bỏ giao</button>`
          : (avail && SI.isCore(e.id) ? h`<button class="btn ghost sm" data-action="si-assign" data-sid="${s.id}" data-mid="${e.id}">Giao</button>` : '')}</td></tr>`;
    };
    LU.render(shell(h`<div class="si si-teacher"><a class="si-back" href="#/t/intensive">← Speaking Intensive</a>
      <div class="si-hero"><div><p class="eyebrow">Học viên · <span class="mono">${s.id}</span></p><h1>${s.name}</h1></div>
        <div class="si-hero-act"><a class="btn ghost sm" href="#/t/preview/${encodeURIComponent(s.id)}/intensive">Xem như học viên</a></div></div>
      ${s.latestFeedback && s.latestFeedback.focus.length ? SI.focusPanel(s.latestFeedback) : h`<p class="si-muted">Chưa có Personal Focus.</p>`}
      <section class="si-sec"><h2>18 Core Modules</h2><p class="si-muted small">Giao bài (trạng thái giao) và tiến độ học (trạng thái học tập) là hai thông tin riêng. Học viên tự luyện trước không làm thay đổi việc giao bài.</p>
        <div class="si-table-wrap"><table class="si-table si-mods"><thead><tr><th>#</th><th>Chủ đề</th><th>Giao bài</th><th>Trạng thái học</th><th>Bài nộp</th><th></th></tr></thead><tbody>${P.core.map(row)}</tbody></table></div></section>
      <section class="si-sec"><h2>7 Extension Modules</h2><p class="si-muted small">Tự chọn: không giao, không chấm bắt buộc.</p>
        <div class="si-table-wrap"><table class="si-table si-mods"><tbody>${P.extension.map(row)}</tbody></table></div></section></div>`));
  }

  /* ---------------------------------------------------------------- review: recordings + feedback form */
  const draftKey = id => 'lu.si.fb.' + id;
  function blankForm() {
    const criteria = {}; LU.CRITERIA.forEach(c => { criteria[c.id] = { positive: '', improvement: '', issues: [], band: null }; });
    return { criteria: criteria, competencies: {}, focus: [], general: '' };
  }
  async function reviewView(subId, navId) {
    LU.render(shell(h`<div class="loading" role="status">Đang mở bài nộp…</div>`));
    let r; try { r = await SI.api.review(subId); } catch (e) { if (navId === LU.navId) { TS.err = e; LU.render(errView()); } return; }
    if (navId !== LU.navId) return;
    TS.rv = r; TS.audio = {}; TS.done = false;
    const base = blankForm(), server = r.feedback;
    if (server) { Object.assign(base, { competencies: server.competencies || {}, focus: server.focus || [], general: server.general || '' });
      LU.CRITERIA.forEach(c => { Object.assign(base.criteria[c.id], server.criteria[c.id] || {}); }); }
    TS.form = base; TS.localNewer = false;
    try {
      const d = JSON.parse(LU.local.get(draftKey(subId)) || 'null');
      if (d && d.form && (!server || String(d.at) > String(server.updatedAt))) { TS.form = d.form; TS.localNewer = true; }
    } catch (e) { /* ignore a broken local draft */ }
    renderReview();
  }
  function keepLocal() { LU.local.set(draftKey(TS.rv.submission.id), JSON.stringify({ at: new Date().toISOString(), form: TS.form })); }
  function recPanel() {
    const sub = TS.rv.submission;
    return h`<ol class="si-slots teacher">${P.parts.slots.map(sl => {
      const q = sub.questions[sl.id] || {}, rec = sub.recordings[sl.id], a = TS.audio[sl.id] || {};
      return h`<li class="si-slot ${rec ? 'has' : ''}" data-tslot="${sl.id}"><div class="si-slot-h"><span class="eyebrow">${sl.label}</span>${rec && rec.seconds ? h`<small class="si-muted">${SI.fmtSec(rec.seconds)}</small>` : ''}</div>
        ${sl.id === 'p2' ? h`<div class="si-cue small" lang="en"><p class="si-cue-t"><b>${q.text}</b> You should say:</p><ul>${(q.bullets || []).map(b => h`<li>${b}</li>`)}</ul></div>` : h`<p class="si-slot-q" lang="en">${q.text}</p>`}
        ${!rec ? h`<span class="err small">Không có bản ghi</span>` : a.url ? h`<audio controls src="${a.url}"></audio>`
          : h`<button class="btn ghost sm" data-action="si-t-play" data-slot="${sl.id}" ${a.loading ? 'disabled' : ''}>${a.loading ? 'Đang tải…' : '▶ Nghe'}</button>${a.error ? h`<span class="err small">${a.error}</span>` : ''}`}</li>`;
    })}</ol>`;
  }
  LU.actions['si-t-play'] = async el => {
    const slot = el.dataset.slot, id = TS.rv.submission.id; TS.audio[slot] = { loading: true }; LU.keepScroll(renderReview);
    try { TS.audio[slot] = { url: await SI.recordingUrl(id, slot) }; } catch (e) { TS.audio[slot] = { error: LU.errText(e, 'load') }; }
    LU.keepScroll(renderReview); const a = document.querySelector('[data-tslot="' + slot + '"] audio'); if (a) a.play().catch(() => {});
  };
  function critCard(c) {
    const x = TS.form.criteria[c.id], isFC = c.id === 'fluency';
    return h`<section class="si-crit edit"><div class="si-crit-h"><h3>${c.en}</h3>
      <label class="si-band-pick"><span>Band tham khảo</span><select data-change="si-fb-band" data-c="${c.id}"><option value="">Không chấm</option>${LU.BANDS.map(b => h`<option value="${b}" ${x.band === b ? 'selected' : ''}>${b}</option>`)}</select></label></div>
      ${isFC ? h`<div class="si-diag"><div class="si-diag-h"><span class="lbl">Chẩn đoán theo 6 Core Speaking Competencies</span><small>Chỉ đánh dấu những gì nghe thấy rõ · không chấm điểm từng năng lực</small></div>
        <ul>${P.competencies.map(k => { const v = TS.form.competencies[k.id] || ''; return h`<li><span class="si-diag-n"><b>${k.name}</b><small>${k.goal}</small></span>
          <span class="seg si-seg mini" role="group" aria-label="${k.name}"><button type="button" data-action="si-comp" data-id="${k.id}" data-v="strength" aria-pressed="${v === 'strength'}">Làm tốt</button><button type="button" data-action="si-comp" data-id="${k.id}" data-v="improve" aria-pressed="${v === 'improve'}">Cần cải thiện</button></span></li>`; })}</ul></div>` : ''}
      <div class="si-two"><label class="field"><span class="lbl">Điểm làm tốt</span><textarea rows="3" maxlength="4000" data-input="si-fb" data-path="criteria.${c.id}.positive">${x.positive}</textarea></label>
      <label class="field"><span class="lbl">Vấn đề cần cải thiện</span><textarea rows="3" maxlength="4000" data-input="si-fb" data-path="criteria.${c.id}.improvement">${x.improvement}</textarea></label></div>
      <div class="si-chips" role="group" aria-label="Lỗi quan sát được">${c.issues.map(i => h`<button type="button" class="si-chip btn-chip" data-action="si-issue" data-c="${c.id}" data-i="${i.id}" aria-pressed="${x.issues.indexOf(i.id) !== -1}">${i.label}</button>`)}</div></section>`;
  }
  function focusCard() {
    const f = TS.form.focus, picked = id => f.some(x => x.competency === id);
    const sugg = P.competencies.filter(k => TS.form.competencies[k.id] === 'improve').map(k => k.id);
    return h`<section class="si-crit edit si-focus-edit"><div class="si-crit-h"><h3>Personal Focus <small>cho module tiếp theo</small></h3><span class="si-muted small">${f.length}/2</span></div>
      <p class="si-muted small">Chọn tối đa 2 năng lực ưu tiên và viết hướng dẫn cụ thể. Nội dung này tự động hiện cho học viên khi bắt đầu module được giao tiếp theo — không cần nhập lại ở nơi khác.</p>
      <div class="si-chips">${P.competencies.map(k => h`<button type="button" class="si-chip btn-chip ${sugg.indexOf(k.id) !== -1 ? 'hint' : ''}" data-action="si-focus" data-id="${k.id}" aria-pressed="${picked(k.id)}" ${!picked(k.id) && f.length >= 2 ? 'disabled' : ''}>${k.name}</button>`)}</div>
      ${sugg.length && !f.length ? h`<p class="si-muted small">Gợi ý: các năng lực được đánh dấu “Cần cải thiện” được viền đậm.</p>` : ''}
      ${f.map((x, i) => h`<label class="field si-focus-note"><span class="lbl">${SI.comp(x.competency).name}</span><textarea rows="2" maxlength="600" data-input="si-fb" data-path="focus.${i}.note">${x.note}</textarea></label>`)}</section>`;
  }
  function renderReview() {
    const r = TS.rv, sub = r.submission, done = sub.status === 'reviewed';
    const st = TS.ov && TS.ov.students.find(s => s.id === r.student.id);
    const nextOpts = st ? available().filter(e => !SI.isAssigned(stOf(st), e.id)) : available();
    LU.render(shell(h`<div class="si si-teacher si-review"><a class="si-back" href="#/t/intensive">← Speaking Intensive</a>
      <div class="si-hero"><div><p class="eyebrow">Teacher Feedback · ${sub.assigned ? 'Module được giao' : 'Bài tự nộp (không bắt buộc)'}</p><h1>${r.student.name} · ${SI.title(sub.moduleId)}</h1>
        <p class="si-muted">Nộp ${LU.fmtDate(sub.submittedAt)}${done ? ' · Đã gửi feedback ' + LU.fmtDate(sub.reviewedAt) : ''}</p></div>
        <div class="si-hero-act">${done ? h`<span class="si-badge reviewed">✓ Reviewed</span>` : h`<span class="si-badge submitted">↑ Chờ feedback</span>`}</div></div>
      ${TS.localNewer ? h`<div class="notice info">Đang hiển thị bản nháp chưa lưu trên máy này.</div>` : ''}
      ${r.previous && r.previous.focus.length ? h`<section class="si-monitor"><span class="eyebrow">Monitor · Personal Focus đã giao trước đó (${SI.title(r.previous.moduleId)})</span>
        <ul>${r.previous.focus.map(f => h`<li><b>${SI.comp(f.competency).name}:</b> ${f.note}</li>`)}</ul><small>Khi nghe bài này, hãy kiểm tra học viên đã cải thiện những điểm trên chưa.</small></section>` : ''}
      <div class="si-rv-grid"><aside class="si-rv-rec"><h2>5 bài ghi âm</h2><p class="si-muted small">Bài ghi âm là sản phẩm luyện tập sau khi học module, không mặc định là một bài mock IELTS hoàn chỉnh.</p>${recPanel()}</aside>
      <div class="si-rv-form">${LU.CRITERIA.map(critCard)}${focusCard()}
        <label class="field si-card"><span class="lbl">Nhận xét chung (không bắt buộc)</span><textarea rows="3" maxlength="4000" data-input="si-fb" data-path="general">${TS.form.general}</textarea></label>
        ${TS.done ? h`<div class="notice ok si-done"><b>Đã gửi feedback.</b> Học viên sẽ thấy thông báo khi đăng nhập.
          ${nextOpts.length && st ? h`<div class="si-row">Giao module tiếp theo cho ${st.name}: ${assignControl(st)}</div>` : ''}<div class="si-row"><a class="btn ghost sm" href="#/t/intensive">Về danh sách</a></div></div>` : ''}
        <div class="si-rv-act"><button class="btn ghost" data-action="si-fb-save" ${TS.saving ? 'disabled' : ''}>${done ? 'Lưu chỉnh sửa' : 'Lưu nháp'}</button>
          ${done ? '' : h`<button class="btn primary" data-action="si-fb-complete" ${TS.saving ? 'disabled' : ''}>${TS.saving ? 'Đang lưu…' : 'Hoàn thành feedback & gửi học viên'}</button>`}</div></div></div></div>`));
  }
  TS.redrawReview = () => LU.keepScroll(renderReview);
  LU.inputs['si-fb'] = el => {
    const path = el.dataset.path.split('.'); let o = TS.form;
    for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
    o[path[path.length - 1]] = el.value; keepLocal();
  };
  LU.changes['si-fb-band'] = el => { TS.form.criteria[el.dataset.c].band = el.value ? Number(el.value) : null; keepLocal(); };
  LU.actions['si-issue'] = el => {
    const list = TS.form.criteria[el.dataset.c].issues, i = list.indexOf(el.dataset.i);
    if (i === -1) list.push(el.dataset.i); else list.splice(i, 1); keepLocal(); TS.redrawReview();
  };
  LU.actions['si-comp'] = el => {
    const c = TS.form.competencies; c[el.dataset.id] = c[el.dataset.id] === el.dataset.v ? '' : el.dataset.v; if (!c[el.dataset.id]) delete c[el.dataset.id];
    keepLocal(); TS.redrawReview();
  };
  LU.actions['si-focus'] = el => {
    const f = TS.form.focus, i = f.findIndex(x => x.competency === el.dataset.id);
    if (i !== -1) f.splice(i, 1); else if (f.length < 2) f.push({ competency: el.dataset.id, note: P.focusSuggestions[el.dataset.id] || '' });
    keepLocal(); TS.redrawReview();
  };
  async function save(complete) {
    if (TS.saving) return;
    const sub = TS.rv.submission;
    if (complete) {
      if (TS.form.focus.some(f => !String(f.note || '').trim())) { LU.toast('Hãy viết hướng dẫn cho mỗi Personal Focus.', true); return; }
      const nf = TS.form.focus.length;
      if (!(await LU.confirm({ title: 'Gửi feedback cho học viên?', body: nf ? 'Personal Focus (' + nf + ') sẽ hiện cho học viên khi bắt đầu module được giao tiếp theo.' : 'Feedback này không có Personal Focus, nên học viên sẽ không thấy pop-up Personal Focus ở module sau.', ok: 'Gửi feedback', cancel: 'Xem lại' }))) return;
    }
    TS.saving = true; TS.redrawReview();
    try {
      const r = await SI.api.saveFeedback(sub.id, TS.form, complete);
      TS.rv.submission = r.submission; TS.rv.feedback = r.feedback; LU.local.remove(draftKey(sub.id)); TS.localNewer = false;
      if (complete) { TS.done = true; try { TS.ov = await SI.api.overview(); } catch (e) { /* the assign shortcut is optional */ } }
      LU.toast(complete ? 'Đã gửi feedback cho học viên.' : 'Đã lưu.');
    } catch (e) { LU.toast(e.code === 'VALIDATION' ? LU.errText(e) : LU.errText(e, 'save'), true); }
    TS.saving = false; TS.redraw = TS.redrawReview; TS.redrawReview();
  }
  LU.actions['si-fb-save'] = () => save(false);
  LU.actions['si-fb-complete'] = () => save(true);
})();
