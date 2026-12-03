/* intensive-student.js — Speaking Intensive for students (+ read-only teacher views of the same screens).
 * Routes  student : #/s/intensive · #/s/intensive/m/<id>[/<section>[/<question>]] · #/s/intensive/feedback/<submissionId>
 *         preview : the same under #/t/preview/<studentId>/intensive (teacher sees what that student sees; nothing is saved)
 *         teacher : #/t/intensive/module/<id>/... (content preview, no student data)  — see intensive-teacher.js
 * Principles: progressive disclosure (one question, one step at a time), active recall first, nothing hard-locked,
 * no recording required except the 5 submitted ones. All topic content comes from the module data file. */
(function () {
  'use strict';
  const LU = window.LU, h = LU.h, SI = LU.SI, P = SI.P;
  const SS = SI.S = { st: null, owner: null, at: 0, prog: null, progMod: null, saveT: null, sub: null, rec: {}, busy: {} };
  let C = null;                                     // current context: { mode, sid, base, shell }

  const isStudent = () => C && C.mode === 'student';
  const canWrite = () => isStudent();
  const SECTIONS = [
    { k: 'overview', t: 'Tổng quan' }, { k: 'p1', t: 'Part 1' }, { k: 'p2', t: 'Part 2' }, { k: 'p3', t: 'Part 3' },
    { k: 'vocab', t: 'Luyện từ & cụm' }, { k: 'extra', t: 'Luyện thêm' }, { k: 'submit', t: 'Nộp ghi âm' }, { k: 'check', t: 'Tự kiểm tra' }
  ];
  /* ---------------------------------------------------------------- data */
  async function loadState(force) {
    const tok = String((LU.session.get() || {}).token || '').slice(-24);
    const owner = (C.mode === 'teacher' ? '#teacher' : (C.sid || '#me')) + '|' + tok;     // another login in this tab -> fresh data
    if (SS.owner !== owner) { SS.prog = null; SS.progMod = null; SS.view = null; SS.rec = {}; }
    if (!force && SS.st && SS.owner === owner && Date.now() - SS.at < 60000) return SS.st;
    if (C.mode === 'teacher') { SS.st = { assignments: [], state: {}, submissions: [], latestFeedback: null, unseen: 0 }; SS.owner = owner; SS.at = Date.now(); return SS.st; }
    const st = await SI.api.state(C.mode === 'preview' ? C.sid : null);
    SS.st = st; SS.owner = owner; SS.at = Date.now();
    return st;
  }
  function errBox(e) {
    return h`<div class="notice bad">${LU.errText(e, 'load')}<div class="row"><button class="btn dark sm" data-action="si-reload">Thử lại</button></div></div>`;
  }
  LU.actions['si-reload'] = () => { SS.st = null; LU.route(); };
  function saveFlag(key, value) {
    if (!canWrite()) return;
    SS.st.state[key] = value;
    SI.api.saveState(key, value).catch(() => { /* a flag is not worth an error message; it is only re-shown */ });
  }
  /* progress: kept in memory, saved 1.5 s after the last change (and when the tab is hidden) */
  function prog() { return SS.prog; }
  function touch() {
    const p = SS.prog; if (!p) return;
    p.touched = true; p.pct = SI.computePct(P.modules[SS.progMod], p); p.updatedAt = new Date().toISOString();
    if (SS.st) SS.st.state['progress:' + SS.progMod] = JSON.stringify(p);
    if (!canWrite()) return;
    clearTimeout(SS.saveT); SS.saveT = setTimeout(flush, 1500);
  }
  function flush() {
    clearTimeout(SS.saveT); SS.saveT = null;
    const token = String((LU.session.get() || {}).token || '').slice(-24);
    if (!canWrite() || !SS.prog || SS.owner !== '#me|' + token) return;
    SI.api.saveState('progress:' + SS.progMod, JSON.stringify(SS.prog)).catch(() => LU.toast('Chưa lưu được tiến độ. Vui lòng kiểm tra kết nối.', true));
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && SS.saveT) flush(); });
  const qState = (k, i) => { const p = prog(); p[k] = p[k] || {}; if (k === 'p2') return p.p2; p[k][i] = p[k][i] || {}; return p[k][i]; };

  /* ---------------------------------------------------------------- entry points */
  /** rest = path after ".../intensive". ctx.mode: 'student' | 'preview' | 'teacher'. */
  SI.route = async function (ctx, rest, navId) {
    if (SS.saveT) flush();
    if (C && C.mode !== ctx.mode) { SS.st = null; }
    C = ctx; rest = rest || [];
    if (SI.rec.mr) SI.stopRecording();
    if (rest[0] === 'm' && rest[1]) return moduleView(decodeURIComponent(rest[1]).toUpperCase(), rest[2] || 'resume', rest[3], navId);
    if (rest[0] === 'feedback' && rest[1]) return feedbackView(decodeURIComponent(rest[1]), navId);
    return hubView(navId, rest[0], rest[1]);
  };
  LU.leaveHooks = LU.leaveHooks || [];

  LU.actions['si-orientation'] = () => SI.showOrientation();
  const goals = document.getElementById('si-goals');
  function practiceLink(path, label, className) {
    return h`<a class="${className}" href="${path}" data-action="ib-enter">${label}</a>`;
  }
  LU.actions['ib-enter'] = (el, event) => {
    if (!isStudent() || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goals.innerHTML = h`<header><h2 id="si-goals-title">Mục tiêu khi luyện nói</h2>
      <button class="btn ghost sm" data-action="ib-dismiss" aria-label="Đóng">×</button></header>
      <p>6 Core Speaking Competencies</p><ol>${P.competencies.map(c => h`<li><div><strong lang="en">${c.name}</strong><p>${c.goal}</p></div></li>`)}</ol>
      <footer><button class="btn primary" data-action="ib-start" autofocus>Vào luyện tập →</button></footer>`.s;
    goals.dataset.target = el.hash;
    goals.showModal();
  };
  LU.actions['ib-dismiss'] = () => goals.close();
  LU.actions['ib-start'] = () => {
    const target = goals.dataset.target;
    goals.close();
    LU.go(target.slice(2));
  };
  window.addEventListener('hashchange', () => { if (goals.open) goals.close(); });

  async function hubView(navId, page, id) {
    if (SS.view) SS.view.inModule = false;
    LU.render(C.shell(h`<div class="loading" role="status">Đang tải Speaking Intensive…</div>`));
    try {
      const st = await loadState(true);
      const entry = SI.entry(id);
      const mod = page === 'modules' && entry ? await SI.loadModule(entry.id) : null;
      if (navId !== LU.navId) return;
      if (page === 'modules') {
        if (mod) return renderDetail(entry, mod, st);
        if (entry) return renderPlaceholder(entry.id, entry, st);
        return renderCatalog(st);
      }
      if (page === 'reviews') return renderReviews(st);
      const e = currentEntry(st);
      if (e) await SI.loadModule(e.id);
      if (navId === LU.navId) renderHub(st,e);
    } catch (e) { if (navId === LU.navId) LU.render(C.shell(errBox(e))); }
  }

  const homeCrumb = () => h`<a class="si-back" href="${C.base}">← Buổi học của em</a>`;
  const reviewedSubs = st => (st.submissions || []).filter(s => s.status === 'reviewed')
    .sort((a,b) => String(b.reviewedAt).localeCompare(String(a.reviewedAt)));
  function renderReviews(st) {
    const reviewed = reviewedSubs(st), focus = SI.currentFocus(st);
    LU.render(C.shell(h`<div class="si ib-page">${homeCrumb()}<h1>Nhận xét của thầy</h1>
      ${focus ? SI.focusPanel(focus) : ''}
      ${reviewed.length ? h`<ul class="si-fb-list">${reviewed.map(s => h`<li><a href="${C.base}/feedback/${s.id}"><b>${SI.title(s.moduleId)}</b>
      <small>${SI.fmtDate(s.reviewedAt)}${s.seenAt ? '' : ' · Mới'}</small> →</a></li>`)}</ul>` : h`<p>Nhận xét sẽ xuất hiện tại đây sau khi thầy nghe bài nộp.</p>`}</div>`));
  }

  /* Submitted / not submitted is the key status, shown as a coloured box (red = Chưa nộp, green = Đã nộp). */
  function subBox(st, e, optional) {
    if (e.status !== 'available' && !SI.isAssigned(st, e.id)) return h`<span class="ib-box soon">Sắp mở</span>`;
    const sub = SI.subOf(st, e.id);
    if (sub && sub.status === 'reviewed') return h`<span class="ib-box done">Đã nộp · có nhận xét</span>`;
    if (sub && sub.status === 'submitted') return h`<span class="ib-box done">Đã nộp</span>`;
    if (optional) return h`<span class="ib-box soon">Tự chọn</span>`;
    return h`<span class="ib-box todo">Chưa nộp</span>`;
  }
  function renderCatalog(st) {
    const card = (e, optional) => {
      const open = e.status === 'available' || SI.isAssigned(st, e.id);
      const ls = SI.learnStatus(st, e.id);
      const learn = ls === 'not_started' || ls === 'in_progress' ? SI.LEARN[ls].label : '';   // submitted / reviewed is shown by the box
      const sub = open ? [SI.isAssigned(st, e.id) ? 'Thầy giao' : '', learn].filter(Boolean).join(' · ') : '';
      const body = h`<span class="ib-sq">${e.no}</span>${illustration(e)}<span class="ib-mod-t"><strong>${e.topic}</strong>${sub ? h`<small>${sub}</small>` : ''}</span>${subBox(st, e, optional)}`;
      return open ? h`<a class="ib-mod" href="${C.base}/modules/${e.id}">${body}</a>`
        : h`<div class="ib-mod ib-locked" aria-disabled="true">${body}</div>`;
    };
    LU.render(C.shell(h`<div class="si ib-page ib-catalog">${homeCrumb()}<h1>Các module trong khóa</h1>
      <p class="si-muted">${P.core.filter(e => { const s = SI.subOf(st, e.id); return s && s.status !== 'draft'; }).length}/${P.core.length} module bắt buộc đã nộp</p>
      <section class="ib-cat"><div class="ib-cat-h"><h2>${P.core.length} module bắt buộc</h2>
        <span class="ib-legend"><span class="ib-box todo">Chưa nộp</span><span class="ib-box done">Đã nộp</span></span></div>
        <div class="ib-grid core">${P.core.map(e => card(e, false))}</div></section>
      <section class="ib-cat"><div class="ib-cat-h"><h2>${P.extension.length} module không bắt buộc</h2><small class="si-muted">Tự chọn · không cần nộp bài</small></div>
        <div class="ib-grid ext">${P.extension.map(e => card(e, true))}</div></section></div>`));
  }

  function renderDetail(entry, mod, st) {
    const p = Object.assign(SI.blankProgress(), SI.progressOf(st,entry.id) || {});
    const last = p.lastPractice || {}, path = C.base + '/m/' + entry.id;
    LU.render(C.shell(h`<div class="si ib-page"><a class="si-back" href="${C.base}/modules">← Các module trong khóa</a>
      <div class="ib-page-head"><h1>${SI.title(entry.id)}</h1>${illustration(entry)}</div><div class="ib-list">${['p1','p2','p3'].map(k => {
        const list = questions(mod,k);
        const count = list.filter((_,i) => (k === 'p2' ? p.p2 : p[k][i])?.done).length;
        const current = k === (last.section || 'p1');
        const i = k === last.section ? Math.max(0, Math.min(Number(last.q)||0,list.length-1)) : 0;
        const label = current && p.touched ? 'Luyện tiếp câu '+(i+1) : 'Luyện Part '+k[1];
        return h`<div class="ib-row ${current ? 'ib-current' : ''}"><strong>Part ${k[1]}</strong>
          <small>${count}/${list.length} câu đã luyện</small>${practiceLink(path+'/'+k+'/'+i, label, current ? 'btn primary' : 'ib-text')}</div>`;
      })}</div><div class="ib-detail-sub"><a class="ib-footlink" href="${path}/submit">Nộp ghi âm →</a>${subBox(st, entry, false)}</div></div>`));
  }

  function currentEntry(st) {
    const assigned = (st.assignments || []).map(a => SI.entry(a.moduleId)).filter(e => e && e.status === 'available');
    const available = SI.catalog().filter(e => e.status === 'available');
    return assigned.find(e => SI.learnStatus(st,e.id) !== 'reviewed') || assigned[0] || available.find(e => SI.learnStatus(st,e.id) === 'in_progress') || available[0];
  }
  function renderHub(st,e) {
    const unseen = reviewedSubs(st).filter(s=>!s.seenAt).length;
    LU.render(C.shell(h`<div class="si ib-page"><header class="ib-page-head"><h1>Buổi học của em</h1>
      <button class="ib-text" data-action="si-orientation">Hướng dẫn luyện tập</button></header>
      ${e ? currentModule(e,st) : h`<p>Chưa có module nào được mở.</p>`}
      <nav class="ib-tiles"><a href="${C.base}/modules">Các module trong khóa <span>›</span></a>
      <a href="${C.base}/reviews">Nhận xét của thầy${unseen ? ' · '+unseen+' mới' : ''} <span>›</span></a></nav></div>`));
  }
  function illustration(mod) {
    const src = mod?.illustration || (mod && SI.entry(mod.id)?.illustration);
    return src ? h`<img class="si-fashion-art" src="${src}" alt="">` : '';
  }

  function markedText(text, phrase) {
    const at = phrase ? text.indexOf(phrase) : -1;
    if (at < 0) return text;
    return h`${text.slice(0,at)}<mark class="si-marker">${phrase}</mark>${text.slice(at+phrase.length)}`;
  }

  function currentModule(e, st) {
    const path = C.base+'/m/'+e.id, sub = SI.subOf(st,e.id), p = SI.progressOf(st,e.id) || {};
    const last = p.lastPractice, count = (sub?.slotsDone || []).length, mod = P.modules[e.id];
    let status = SI.isAssigned(st,e.id) ? 'Bài thầy giao' : 'Tự luyện';
    let action = practiceLink(path, p.touched ? 'Luyện tiếp' : 'Bắt đầu luyện', 'btn primary');
    if (last && isPart(last.section)) status = 'Đang luyện · Part '+last.section[1]+' · Câu '+(Number(last.q)+1)+(mod ? '/'+questions(mod,last.section).length : '');
    if (sub?.status === 'reviewed') {
      status = 'Thầy đã gửi nhận xét';
      action = h`<a class="btn primary" href="${C.base}/feedback/${sub.id}">Xem nhận xét</a>`;
    } else if (sub?.status === 'submitted') {
      status = 'Đã nộp '+(sub.slotsDone?.length ?? P.parts.slots.length)+' bài ghi âm · Đang chờ thầy nhận xét';
      action = h`<a class="btn ghost" href="${path}/submit">Nghe lại bài đã nộp</a>`;
    } else if (sub?.status === 'draft' || (mod && p.p2?.done &&
        ['p1','p3'].every(k=>questions(mod,k).every((_,i)=>p[k]?.[i]?.done)))) {
      status = count ? 'Đã lưu '+count+'/'+P.parts.slots.length+' bản ghi' : 'Sẵn sàng ghi âm';
      action = h`<a class="btn primary" href="${path}/submit">Nộp ghi âm</a>`;
    }
    return h`<article class="ib-assignment"><div><h2>${markedText(SI.title(e.id),e.topic)}</h2><p>${status}</p><div class="ib-hub-box">${subBox(st, e, false)}</div></div>${illustration(mod)}${action}</article>`;
  }

  /* ---------------------------------------------------------------- module page */
  async function moduleView(id, section, q, navId) {
    LU.render(C.shell(h`<div class="loading" role="status">Đang mở module…</div>`));
    let st, mod;
    const entering = !SS.view || SS.view.id !== id || !SS.view.inModule;            // switching tabs inside a module reuses the data
    const priorOwner = SS.owner;
    const localProg = SS.prog && SS.progMod === id ? SS.prog : null;               // a save may still be on its way to the server
    try { [st, mod] = await Promise.all([loadState(entering), SI.loadModule(id)]); } catch (e) { if (navId === LU.navId) LU.render(C.shell(errBox(e))); return; }
    if (navId !== LU.navId) return;
    const entry = SI.entry(id);
    if (entering) {
      const srv = SI.progressOf(st, id);
      if (priorOwner === SS.owner && localProg && (!srv || String(localProg.updatedAt || '') > String(srv.updatedAt || ''))) st.state['progress:' + id] = JSON.stringify(localProg);
      SS.progMod = null; SS.rec = {};
    }
    if (SS.progMod !== id || !SS.prog) { SS.progMod = id; SS.prog = Object.assign(SI.blankProgress(), SI.progressOf(st, id) || {}); }
    if (section === 'resume') {
      const last = SS.prog.lastPractice || {};
      section = isPart(last.section) ? last.section : 'p1';
      q = last.q || 0;
    }
    if (mod && isPart(section)) q = Math.min(Math.max(parseInt(q,10)||0,0),questions(mod,section).length-1);
    SS.view = { id: id, inModule: true, section: SECTIONS.some(s => s.k === section) ? section : 'overview', q: Math.max(0, parseInt(q, 10) || 0) };
    if (!mod) { renderPlaceholder(id, entry, st); }
    else {
      if (isStudent() && isPart(section)) {
        const last = prog().lastPractice;
        if (!last || last.section !== section || last.q !== SS.view.q) {
          prog().lastPractice = {section, q:SS.view.q};
          touch();
        }
      }
      renderModule();
    }
    if (mod && entering && isPart(section)) await maybeFocus(id);
  }
  async function maybeFocus(id) {
    if (!isStudent()) return;
    const st = SS.st, f = SI.currentFocus(st);
    if (!f || f.moduleId === id || !SI.isAssigned(st, id) || st.state['focus:' + id] === f.submissionId) return;
    saveFlag('focus:' + id, f.submissionId);
    await SI.modal(SI.focusHtml(f, 'Start Module'), { cls: 'focus' });
  }
  function renderPlaceholder(id, entry, st) {
    const f = SI.currentFocus(st);
    LU.render(C.shell(h`<div class="si"><a class="si-back" href="${C.base}">← Speaking Intensive</a>
      <div class="si-mhead"><div><p class="eyebrow">${entry && SI.isCore(id) ? 'Core Module ' + entry.no : 'Module'}</p><h1>${entry ? entry.topic : id}</h1>
      <div class="si-badges">${SI.assignBadge(st, id)}<span class="si-badge soon">${entry && !SI.isCore(id) ? 'In Development' : 'Coming Soon'}</span></div></div></div>
      <div class="si-empty">Nội dung module này đang được xây dựng và sẽ mở sau khi được duyệt.</div>
      ${f && f.moduleId !== id ? SI.focusPanel(f) : ''}</div>`));
  }
  const modHref = (sec, q) => C.base + (C.mode === 'teacher' ? '/module/' : '/m/') + SS.view.id + '/' + sec + (q !== undefined ? '/' + q : '');
  function renderModule() {
    const st = SS.st, id = SS.view.id, mod = P.modules[id], entry = SI.entry(id), p = prog();
    const pct = SI.computePct(mod, p), ls = SI.learnStatus(st, id), f = SI.currentFocus(st);
    const sec = SS.view.section;
    const body = { overview: secOverview, p1: () => practice('p1'), p2: () => practice('p2'), p3: () => practice('p3'), vocab: secVocab, extra: secExtra, submit: secSubmit, check: secCheck }[sec]();
    LU.render(C.shell(h`<div class="si si-mod">
      ${C.mode === 'teacher' ? h`<div class="notice info">Xem trước nội dung (giáo viên). Audio bài mẫu đang <b>chờ nghe duyệt</b>. Không lưu tiến độ.</div>` : ''}
      ${C.mode === 'preview' ? h`<div class="notice info">Bạn đang xem tiến độ của học viên (chỉ đọc). Thao tác trên trang này không được lưu.</div>` : ''}
      <div class="ic-frame">
      <div class="ic-layout"><aside><button class="btn ghost ic-toggle" aria-expanded="false" aria-controls="ic-nav" data-action="ic-menu">Mục lục</button>
        <div id="ic-nav">${contents(mod,p)}</div></aside><div class="ic-main">${sec === 'overview' ? h`<div class="si-mhead"><div><p class="eyebrow">Core Module ${entry.no}</p><h1>${mod.title}</h1>
        <div class="si-badges">${SI.assignBadge(st, id)}${SI.learnBadge(ls)}</div></div>
        <div class="si-mhead-r"><div class="si-prog"><span class="si-pbar big"><i style="width:${pct}%"></i></span><small>${pct}% bài luyện</small></div>
        ${f && f.moduleId !== id ? h`<button class="btn ghost sm" data-action="si-show-focus">Personal Focus</button>` : ''}</div></div>` : ''}${body}</div></div></div></div>`));
    if (sec === 'submit') afterSubmitRender();
  }
  LU.actions['ic-menu'] = el => el.setAttribute('aria-expanded', String(el.getAttribute('aria-expanded') !== 'true'));
  LU.actions['si-show-focus'] = () => { const f = SI.currentFocus(SS.st); if (f) SI.modal(SI.focusHtml(f, 'Tiếp tục luyện tập'), { cls: 'focus' }); };
  function secDone(k, mod, p) {
    if (k === 'p1' || k === 'p3') { const list = mod[k === 'p1' ? 'part1' : 'part3'].questions; return list.every((_, i) => p[k][i] && p[k][i].done); }
    if (k === 'p2') return !!(p.p2 && p.p2.done);
    if (k === 'vocab') return !!(p.ex1 && p.ex1.checked) && Array.isArray(p.ex2.done) && p.ex2.done.filter(Boolean).length >= mod.vocab.ex2.sentences.length;
    if (k === 'submit') { const s = SI.subOf(SS.st, SS.view.id); return !!s && s.status !== 'draft'; }
    return false;
  }
  function rerender() { LU.keepScroll(renderModule); }

  /* ---- overview */
  function secOverview() {
    const mod = P.modules[SS.view.id], o = mod.overview, p = prog(), f = SI.currentFocus(SS.st);
    const n = (k, list) => list.filter((_, i) => p[k][i] && p[k][i].done).length;
    const rows = [
      ['p1', 'Part 1', n('p1', mod.part1.questions) + '/' + mod.part1.questions.length + ' câu'],
      ['p2', 'Part 2', p.p2 && p.p2.done ? 'Đã luyện' : 'Chưa xong'],
      ['p3', 'Part 3', n('p3', mod.part3.questions) + '/' + mod.part3.questions.length + ' câu'],
      ['vocab', 'Luyện từ & cụm', (p.ex1 && p.ex1.checked ? 'Bài 1: ' + p.ex1.score + '/' + mod.vocab.ex1.items.length : 'Bài 1 chưa làm') + ' · Bài 2: ' + ((p.ex2.done || []).filter(Boolean).length) + '/' + mod.vocab.ex2.sentences.length],
      ['submit', 'Nộp ghi âm', subLabel()]
    ];
    return h`<div class="si-ov">
      ${f && f.moduleId !== SS.view.id ? SI.focusPanel(f) : ''}
      <div class="si-ov-grid"><section class="si-card"><h2>${o.heading}</h2><p>${SI.md(o.lead)}</p>
        <ol class="si-howto">${o.steps.map(s => h`<li><b>${s.label}</b> ${s.text}</li>`)}</ol></section>
      <section class="si-card"><h2>Tiến độ của em</h2><ul class="si-progress-list">${rows.map(r => h`<li><a href="${modHref(r[0])}"><span>${r[1]}</span><small>${r[2]}</small></a></li>`)}</ul>
        <p class="si-muted small">Không có bước nào bị khoá. Em có thể học theo thứ tự hoặc quay lại bất kỳ phần nào.</p></section></div>
      <section class="si-card"><h2>Yêu cầu ghi âm</h2>${table(o.table)}<p class="si-muted">${o.randomNote}</p></section>
      <details class="si-card si-details"><summary><h2>${o.style.heading}</h2></summary><p>${SI.md(o.style.intro)}</p>${table(o.style.fillers)}
        <p>${SI.md(o.style.shortIntro)}</p>${table(o.style.shortForms)}
        <p>${o.style.criteria.before}<a href="${o.style.criteria.href}" target="_blank" rel="noopener noreferrer">${o.style.criteria.link}</a>${o.style.criteria.after}</p></details>
      <div class="si-next"><a class="btn primary" href="${modHref('p1')}">Bắt đầu với Part 1 →</a></div></div>`;
  }
  function subLabel() {
    const s = SI.subOf(SS.st, SS.view.id);
    if (!s) return 'Chưa nộp'; if (s.status === 'draft') return s.slotsDone.length + '/5 bản ghi';
    return s.status === 'reviewed' ? 'Đã có feedback' : 'Đã nộp · chờ feedback';
  }
  const table = t => h`<div class="si-table-wrap"><table class="si-table"><thead><tr>${t.head.map(x => h`<th>${x}</th>`)}</tr></thead>
    <tbody>${t.rows.map(r => h`<tr>${r.map((c, i) => i ? h`<td>${c}</td>` : h`<th scope="row">${c}</th>`)}</tr>`)}</tbody></table></div>`;

  function questions(mod, k) {
    return k === 'p2' ? [mod.part2] : mod[k === 'p1' ? 'part1' : 'part3'].questions;
  }
  const isPart = k => ['p1', 'p2', 'p3'].includes(k);

  function contents(mod, p) {
    const active = SS.view.section;
    const link = s => h`<a class="ic-section" href="${modHref(s.k)}" aria-current="${active === s.k ? 'page' : 'false'}">${s.t}${secDone(s.k, mod, p) ? ' ✓' : ''}</a>`;
    const parts = SECTIONS.filter(s => isPart(s.k));
    const tools = SECTIONS.filter(s => !isPart(s.k) && s.k !== 'submit');
    return h`<nav class="ic-menu" aria-label="Mục lục module">
      <h1 class="ic-topic">${mod.title}</h1>
      ${parts.map(s => h`<details class="ic-part" ${active === s.k ? 'open' : ''}>
        <summary>${s.t}${secDone(s.k, mod, p) ? ' ✓' : ''}</summary>
        <div class="ic-children">${questions(mod,s.k).map((_,i) => {
          const state = s.k === 'p2' ? p.p2 : p[s.k][i];
          const done = Boolean(state && state.done);
          const current = s.k === active && i === SS.view.q;
          return h`<a href="${modHref(s.k,i)}" aria-current="${current ? 'step' : 'false'}"
            aria-label="Câu ${i+1}${done ? ', đã luyện' : ''}">
            <span class="ic-stop" data-done="${done}" aria-hidden="true"></span><span class="ic-label">Câu ${i+1}</span></a>`;
        })}</div></details>`)}
      <div class="ic-submit">${link(SECTIONS.find(s => s.k === 'submit'))}</div>
      ${SI.currentFocus(SS.st) && SI.currentFocus(SS.st).moduleId !== SS.view.id ? h`<button class="btn ghost sm" data-action="si-show-focus">Personal Focus</button>` : ''}
      <details class="ic-tools" ${tools.some(s => s.k === active) ? 'open' : ''}><summary>Tài liệu & luyện thêm</summary>
        ${tools.map(link)}</details></nav>`;
  }

  function reminder(k, used) {
    const hint = k === 'p1' ? 'Tự nói trong 20–30 giây.' : (k === 'p2' ? 'Chuẩn bị 1 phút, rồi nói 1,5–2 phút.' : 'Nêu quan điểm và giải thích lý do.');
    return used
      ? h`<span class="ic-reminder-icon" aria-hidden="true">!</span><strong>Em hãy tự nói lại bằng ý của mình!</strong><span class="ic-reminder-hint">Đừng đọc lại bài mẫu.</span>`
      : h`<span class="ic-reminder-icon" aria-hidden="true">!</span><strong>Em tự trả lời trước!</strong><span class="ic-reminder-hint">${hint}</span>`;
  }
  function practice(k) {
    const list = questions(P.modules[SS.view.id],k), i = SS.view.q, q = list[i];
    const used = qState(k,i).helpSeen;
    const next = i+1 < list.length ? 'Luyện câu '+(i+2)+' →' : {p1:'Sang Part 2 →',p2:'Sang Part 3 →',p3:'Luyện từ & cụm →'}[k];
    return h`<article class="ic-question"><div class="ic-question-top"><p class="eyebrow">Part ${k[1]} · Câu ${i+1}/${list.length}</p>${illustration(P.modules[SS.view.id])}</div>
      <h2 lang="en">${markedText(q.q || q.cue,q.highlight)}</h2>
      ${k === 'p2' ? h`<p>${q.cueSay}</p><ul lang="en">${q.bullets.map(t=>h`<li>${t}</li>`)}</ul>` : ''}
      <div class="ic-flow">
        <span class="ic-flow-n">Bước 1</span><p class="ic-reminder warn" role="note" data-practice-prompt>${reminder(k, used)}</p>
        <span class="ic-flow-n">Bước 2</span><div><button class="btn primary" data-action="ic-help">Xây lại ý tưởng &amp; nghe bài mẫu</button></div>
      </div>
      <div class="ic-next-row"><button class="btn ghost" data-action="ic-next">${next}</button></div></article>`;
  }
  LU.actions['ic-next'] = () => {
    const {section:k,q:i,id} = SS.view;
    qState(k,i).done = true;
    touch();
    const last = i+1 >= questions(P.modules[id],k).length;
    LU.go((last ? modHref({p1:'p2',p2:'p3',p3:'vocab'}[k]) : modHref(k,i+1)).slice(2));
  };

  const helper = document.getElementById('ic-help');
  function modelPanel(k,q,state,mod) {
    const models = k === 'p2' ? [q.model] : q.models;
    const wanted = state.ver || prog().pref[k === 'p1' ? 'ver' : 'p3ver'];
    const model = models.find(m=>m.key === wanted) || models[0];
    return h`${models.length > 1 ? h`<div class="ic-versions">${models.map(m=>h`<button class="btn ghost sm" aria-pressed="${m===model}" data-ver="${m.key}" data-action="ic-ver">${m.desc ? m.label + ": " + m.desc : m.label}</button>`)}</div>` : ''}
      <audio class="si-audio" aria-label="Nghe bài mẫu" controls preload="none" src="${mod.audioBase+model.audio}"></audio>
      <details class="ic-transcript"><summary>Lời bài mẫu</summary>${(model.paragraphs || [model.text]).map(t=>h`<p lang="en">${t}</p>`)}</details>`;
  }
  LU.actions['ic-ver'] = el => {
    const {section:k,q:i,id} = SS.view, mod=P.modules[id], state=qState(k,i);
    state.ver=el.dataset.ver;
    prog().pref[k==='p1'?'ver':'p3ver']=state.ver;
    touch();
    helper.querySelector('audio').pause();
    helper.querySelector('.ic-player').innerHTML=modelPanel(k,questions(mod,k)[i],state,mod).s;
    helper.querySelector('[aria-pressed="true"]').focus();
  };
  LU.actions['ic-help'] = () => {
    const {section:k,q:i,id}=SS.view, mod=P.modules[id], q=questions(mod,k)[i], state=qState(k,i);
    const story=k==='p2';
    const hints=story?q.lens.map(l=>l.part+' · '+l.guide):q.guide;
    const part = mod['part' + k[1]];
    const steps = part.methodSteps;
    const note = k === 'p3' ? 'Thêm ví dụ ở bước 2 nếu cần. ' + (q.direction || '') : q.direction;
    helper.innerHTML=h`<header><strong>${mod.title} · Part ${k[1]} · Câu ${i+1}</strong><button autofocus class="btn ghost sm" data-action="ic-close">Đóng ×</button></header>
      <h2 id="ic-title" lang="en">${q.q || q.cue}</h2>
      <div class="ic-method" aria-label="Cách phát triển ý">
        ${steps ? h`<div class="ic-method-row"><span class="ic-method-lbl">Công thức</span><ol class="ic-steps" lang="en">${steps.map(step=>h`<li>${step}</li>`)}</ol></div>` : h`<p>${SI.md(part.formula || part.storyLine || '')}</p>`}
        ${note?h`<p>${note}</p>`:''}</div>
      <div class="ic-columns">
      <section class="ic-prompts" aria-label="Lập ý">\n      ${hints.map((g,n)=>h`<label><strong>${g}</strong><input maxlength="160" data-input="si-kw" data-k="${k}" data-i="${i}" data-g="${n}" value="${(state.kw||[])[n]||''}" placeholder="only key words"></label>`)}
      </section>
      <section class="ic-vocabulary"><h3>Cụm từ gợi ý</h3>
      ${story ? q.expressions.map(([label,phrases])=>h`<div class="ic-group"><b>${label}</b><p lang="en">${phrases}</p></div>`) :
        (q.expressionGroups || [{items:q.expressions}]).map(group=>h`<div class="ic-group">${group.name?h`<b>${group.name}</b>`:''}
          <ul lang="en">${group.items.map(t=>h`<li>${t}</li>`)}</ul></div>`)}</section></div>
      <section class="ic-model"><h3>Nghe bài mẫu</h3><div class="ic-player">${modelPanel(k,q,state,mod)}</div>
      ${story?h`<details><summary>Note mẫu theo Story Lens</summary>${q.lens.map(l=>h`<p><b>${l.part}</b><br>${l.note}</p>`)}</details>`:''}
      ${k==='p3'?h`<details><summary>Chọn Safe hay Advanced?</summary>${mod.part3.versions.map(v=>h`<p><b>${v.label}</b> · ${SI.md(v.text)}</p>`)}<p>${mod.part3.versionsNote}</p></details>`:''}
      <label>1–2 cụm em muốn dùng<textarea rows="2" maxlength="300" data-input="si-notes" data-k="${k}" data-i="${i}">${state.notes||''}</textarea></label></section>`.s;
    helper.showModal();
    state.helpSeen=true;
    touch();
    const rm = document.querySelector('[data-practice-prompt]'); if (rm) rm.innerHTML = reminder(k, true).s;
  };
  helper.addEventListener('play', e=>{
    if(e.target.tagName==='AUDIO') helper.querySelector('.ic-transcript').open=true;
  },true);
  function stopModel(){const audio=helper.querySelector('audio'); if(audio) audio.pause();}
  LU.actions['ic-close']=()=>{stopModel();helper.close();};
  helper.addEventListener('close',()=>{if(!helper.open){stopModel();helper.replaceChildren();}});
  helper.addEventListener('click',e=>{if(e.target===helper) LU.actions['ic-close']();});
  window.addEventListener('hashchange',()=>{if(helper.open) LU.actions['ic-close']();});
  LU.inputs['si-kw'] = el => {
    const state=qState(el.dataset.k,Number(el.dataset.i));
    state.kw=state.kw||[];
    state.kw[Number(el.dataset.g)]=el.value.slice(0,160);
    touch();
  };
  LU.inputs['si-notes'] = el => {qState(el.dataset.k,Number(el.dataset.i)).notes=el.value.slice(0,300);touch();};

  /* ---- vocabulary & chunking */
  const normAns = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  function secVocab() {
    const v = P.modules[SS.view.id].vocab, p = prog(), e1 = p.ex1 = p.ex1 || {}, ans = e1.answers || [], checked = !!e1.checked;
    const used = {}; ans.forEach(a => { if (a) used[normAns(a)] = true; });
    const e2 = p.ex2 = p.ex2 || {}; e2.done = e2.done || []; e2.hidden = e2.hidden || [];
    return h`<div class="si-part"><p class="si-formula">${v.intro}</p>
      <section class="si-card"><div class="si-card-h"><h2>${v.ex1.title}</h2>${checked ? h`<span class="si-score">${e1.score}/${v.ex1.items.length}${e1.best !== undefined && e1.best > e1.score ? ' · cao nhất ' + e1.best : ''}</span>` : ''}</div>
        <p class="si-muted small">Bấm vào một cụm trong word bank để điền vào ô đang chọn (hoặc tự gõ).</p>
        <div class="si-bank" lang="en">${v.ex1.bank.map(w => h`<button type="button" class="si-chip btn-chip ${used[normAns(w)] ? 'used' : ''}" data-action="si-bank" data-w="${w}" ${checked ? 'disabled' : ''}>${w}</button>`)}</div>
        <ol class="si-ex1" lang="en">${v.ex1.items.map((it, i) => {
          const val = ans[i] || '', right = checked && normAns(val) === normAns(it.answer);
          return h`<li class="${checked ? (right ? 'ok' : 'bad') : ''}"><span>${it.before}</span><input type="text" data-input="si-ex1" data-i="${i}" value="${val}" ${checked ? 'readonly' : ''} aria-label="Câu ${i + 1}" autocomplete="off" autocapitalize="off" spellcheck="false"><span>${it.after}</span>
            ${checked ? h`<span class="si-ans">${right ? '✓' : h`✕ Đáp án: <b>${it.answer}</b>`}</span>` : ''}</li>`;
        })}</ol>
        <div class="si-row">${checked ? h`<button class="btn ghost" data-action="si-ex1-reset">Làm lại</button>` : h`<button class="btn primary" data-action="si-ex1-check">Kiểm tra đáp án</button>`}</div></section>
      <section class="si-card"><h2>${v.ex2.title}</h2><p>${SI.md(v.ex2.intro)}</p>
        <ol class="si-chunks" lang="en">${v.ex2.sentences.map((s, i) => h`<li><div class="si-chunk-row ${e2.hidden[i] ? 'hid' : ''}">${e2.hidden[i]
            ? s.split('/').map(() => h`<span class="si-chunk blank" aria-hidden="true"></span>`)
            : s.split('/').map((c, j, a) => h`<span class="si-chunk">${c.trim()}</span>${j < a.length - 1 ? h`<span class="si-slash" aria-label="ngắt nhẹ">/</span>` : ''}`)}</div>
          <div class="si-row"><button type="button" class="btn ghost sm" data-action="si-ex2-hide" data-i="${i}">${e2.hidden[i] ? 'Hiện câu' : 'Ẩn câu và nói lại'}</button>
          <label class="si-check-inline"><input type="checkbox" data-change="si-ex2-done" data-i="${i}" ${e2.done[i] ? 'checked' : ''}> Đã nói lại không nhìn</label></div></li>`)}</ol></section></div>`;
  }
  let lastEx1 = 0;
  document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-input="si-ex1"]'); if (el) lastEx1 = Number(el.dataset.i); });
  LU.inputs['si-ex1'] = el => { const e1 = prog().ex1; e1.answers = e1.answers || []; e1.answers[Number(el.dataset.i)] = el.value.slice(0, 60); touch(); };
  LU.actions['si-bank'] = el => {
    const e1 = prog().ex1, n = P.modules[SS.view.id].vocab.ex1.items.length; e1.answers = e1.answers || [];
    let i = lastEx1; if (e1.answers[i]) { const j = Array.from({ length: n }, (_, x) => x).find(x => !e1.answers[x]); if (j !== undefined) i = j; }
    e1.answers[i] = el.dataset.w; lastEx1 = Math.min(i + 1, n - 1); touch(); rerender();
    const nx = document.querySelector('[data-input="si-ex1"][data-i="' + lastEx1 + '"]'); if (nx && !nx.value) nx.focus({ preventScroll: true });
  };
  LU.actions['si-ex1-check'] = () => {
    const v = P.modules[SS.view.id].vocab.ex1, e1 = prog().ex1, ans = e1.answers || [];
    e1.score = v.items.filter((it, i) => normAns(ans[i]) === normAns(it.answer)).length; e1.best = Math.max(e1.best || 0, e1.score); e1.checked = true; touch(); rerender();
  };
  LU.actions['si-ex1-reset'] = () => { const e1 = prog().ex1; e1.answers = []; e1.checked = false; lastEx1 = 0; touch(); rerender(); };
  LU.actions['si-ex2-hide'] = el => { const e2 = prog().ex2, i = Number(el.dataset.i); e2.hidden[i] = !e2.hidden[i]; touch(); rerender(); };
  LU.changes['si-ex2-done'] = el => { const e2 = prog().ex2; e2.done[Number(el.dataset.i)] = el.checked; touch(); rerender(); };

  /* ---- extra practice + self-check */
  function secExtra() {
    const x = P.modules[SS.view.id].extra;
    return h`<div class="si-part"><div class="si-inst"><p><i>Em có thể luyện tập thêm với các câu hỏi dưới đây để kiểm tra khả năng vận dụng ý tưởng và ngôn ngữ đã học vào những câu hỏi mới.</i></p>
      <p class="si-muted small">Phần tự chọn: không bắt buộc nộp bài, không cần giáo viên chấm.</p></div>
      <p class="si-formula">${x.intro}</p>
      <div class="si-two"><section class="si-card"><h2>Part 1</h2><ol class="si-plain" lang="en">${x.part1.map(q => h`<li>${q}</li>`)}</ol></section>
      <section class="si-card"><h2>Part 3</h2><ol class="si-plain" lang="en">${x.part3.map(q => h`<li>${q}</li>`)}</ol></section></div>
      </div>`;
  }
  function secCheck() {
    const c = P.modules[SS.view.id].checklist, p = prog();
    return h`<div class="si-part"><section class="si-card"><h2>${c.title}</h2>
      <ul class="si-checklist">${c.items.map((t, i) => h`<li><label><input type="checkbox" data-change="si-check" data-i="${i}" ${p.check[i] ? 'checked' : ''}><span>${t}</span></label></li>`)}</ul>
      <p class="si-muted small">Checklist giúp em tự đánh giá, không phải điều kiện để mở module tiếp theo.</p></section></div>`;
  }
  LU.changes['si-check'] = el => { prog().check[Number(el.dataset.i)] = el.checked; touch(); };

  /* ---------------------------------------------------------------- submission (separate from practice) */
  const SLOTS = P.parts.slots;
  function secSubmit() {
    const s = SI.subOf(SS.st, SS.view.id), mod = P.modules[SS.view.id];
    if (!isStudent()) {
      if (s && C.mode === 'preview') return h`<div class="si-part"><div class="si-card"><h2>Bài nộp của học viên</h2><p>${subLabel()}${s.submittedAt ? ' · nộp ' + SI.fmtDate(s.submittedAt) : ''}</p>
        ${s.status !== 'draft' ? h`<a class="btn ghost sm" href="#/t/intensive/review/${s.id}">Mở trang chấm bài</a>` : ''}</div></div>`;
      return h`<div class="si-part"><div class="si-card"><h2>Nộp ghi âm</h2><p>Học viên nộp 5 bài ghi âm: 2 câu Part 1 ngẫu nhiên, đề Part 2, 2 câu Part 3 ngẫu nhiên. Câu hỏi được chọn khi học viên mở phần này và giữ nguyên nếu tải lại trang.</p></div></div>`;
    }
    const intro = h`<div class="si-inst"><b>Nộp 5 bài ghi âm cho thầy</b><p>2 câu Part 1 và 2 câu Part 3 được chọn ngẫu nhiên trong nhóm câu trọng tâm, cùng đề Part 2. Mỗi câu ghi âm một lần nói hoàn chỉnh (không cần nộp các lần luyện trước đó). Em được nghe lại và ghi lại trước khi nộp.</p></div>`;
    if (!s) return h`<div class="si-part">${intro}<div class="si-card si-start"><p>Câu hỏi sẽ hiện khi em bắt đầu. Hãy chuẩn bị chỗ yên tĩnh và micro.</p>
      <button class="btn primary lg" data-action="si-sub-start" ${SS.busy.start ? 'disabled' : ''}>${SS.busy.start ? 'Đang chọn câu hỏi…' : 'Bắt đầu phần ghi âm'}</button></div></div>`;
    if (s.status !== 'draft') return h`<div class="si-part"><div class="si-card si-sent"><h2>${s.status === 'reviewed' ? '✓ Thầy đã gửi feedback' : '✓ Em đã nộp bài'}</h2>
      <p>${s.status === 'reviewed' ? 'Feedback ' + SI.fmtDate(s.reviewedAt) : 'Nộp lúc ' + LU.fmtDate(s.submittedAt) + '. Thầy sẽ nghe và gửi feedback; hệ thống sẽ báo khi có feedback.'}</p>
      ${s.status === 'reviewed' ? h`<a class="btn primary" href="${C.base}/feedback/${s.id}">Xem feedback</a>` : ''}</div>${slotList(s, true)}</div>`;
    const n = s.slotsDone.length;
    return h`<div class="si-part">${intro}${!SI.canRecord() ? h`<div class="notice info">Trình duyệt này không ghi âm trực tiếp được. Em hãy ghi bằng điện thoại rồi chọn “Tải file lên”.</div>` : ''}
      ${slotList(s, false)}
      <div class="si-submit-bar"><span><b>${n}/5</b> bản ghi đã lưu</span><button class="btn primary lg" data-action="si-sub-send" ${n < 5 || SS.busy.send ? 'disabled' : ''}>${SS.busy.send ? 'Đang nộp…' : 'Nộp bài cho thầy'}</button></div></div>`;
  }
  function slotList(s, readOnly) {
    return h`<ol class="si-slots">${SLOTS.map(sl => {
      const q = s.questions[sl.id] || {}, rec = s.recordings[sl.id], live = SS.rec[sl.id] || {};
      const recording = SI.rec.slot === sl.id;
      return h`<li class="si-slot ${rec ? 'has' : ''}" data-slot="${sl.id}"><div class="si-slot-h"><span class="eyebrow">${sl.label}</span>${rec ? (readOnly ? (rec.seconds ? h`<small class="si-muted">${SI.fmtSec(rec.seconds)}</small>` : '') : h`<span class="si-badge reviewed">✓ Đã lưu${rec.seconds ? ' · ' + SI.fmtSec(rec.seconds) : ''}</span>`) : ''}</div>
        ${sl.id === 'p2' ? h`<div class="si-cue small" lang="en"><p class="si-cue-t"><b>${q.text}</b> You should say:</p><ul>${(q.bullets || []).map(b => h`<li>${b}</li>`)}</ul></div>` : h`<p class="si-slot-q" lang="en">${q.text}</p>`}
        ${rec || live.url ? h`<div class="si-slot-play">${live.url ? h`<audio controls src="${live.url}"></audio>` : h`<button class="btn ghost sm" data-action="si-play" data-slot="${sl.id}" ${live.loading ? 'disabled' : ''}>${live.loading ? 'Đang tải…' : '▶ Nghe lại bản đã lưu'}</button>`}</div>` : ''}
        ${readOnly ? '' : h`<div class="si-slot-act">
          ${recording ? h`<span class="si-recdot" aria-hidden="true"></span><span class="si-rec-t" data-rec-time="${sl.id}">0:00</span><button class="btn warn sm" data-action="si-rec-stop">■ Dừng</button>`
            : h`
              <button class="btn ${rec ? 'ghost' : 'primary'} sm" data-action="si-rec" data-slot="${sl.id}" ${!SI.canRecord() || SI.rec.slot || live.uploading ? 'disabled' : ''}>● ${rec ? 'Ghi lại' : 'Ghi âm'}</button>
              <label class="btn ghost sm si-file ${live.uploading ? 'dis' : ''}">Tải file lên<input type="file" accept="audio/*" data-change="si-file" data-slot="${sl.id}" ${live.uploading ? 'disabled' : ''}></label>`}
          ${live.uploading ? h`<span class="si-muted small">Đang lưu bản ghi…</span>` : ''}${live.error ? h`<span class="err small">${live.error}</span>` : ''}</div>`}</li>`;
    })}</ol>`;
  }
  function afterSubmitRender() { /* nothing to bind: event delegation + live recording timer */ }
  function setSub(sub) {
    const list = SS.st.submissions || (SS.st.submissions = []), i = list.findIndex(x => x.id === sub.id);
    if (i === -1) list.push(sub); else list[i] = sub;
  }
  LU.actions['si-sub-start'] = async () => {
    if (SS.busy.start) return; SS.busy.start = true; rerender();
    try { const r = await SI.api.start(SS.view.id, SI.submissionQuestions(P.modules[SS.view.id])); setSub(r.submission); }
    catch (e) { LU.toast(LU.errText(e, 'save'), true); }
    SS.busy.start = false; rerender();
  };
  LU.actions['si-rec'] = async el => {
    const slot = el.dataset.slot; SI.stopTimer();
    try {
      await SI.startRecording(slot, slot === 'p2' ? 180 : 120,
        (s, sec) => { const t = document.querySelector('[data-rec-time="' + s + '"]'); if (t) t.textContent = SI.fmtSec(sec) + (s === 'p2' ? ' / tối đa 3:00' : ' / tối đa 2:00'); },
        (s, blob, sec) => uploadBlob(s, blob, sec));
      rerender();
    } catch (e) {
      SS.rec[slot] = { error: 'Không mở được micro. Hãy cho phép trình duyệt dùng micro, hoặc tải file lên.' }; rerender();
    }
  };
  LU.actions['si-rec-stop'] = () => SI.stopRecording();
  LU.changes['si-file'] = el => {
    const f = el.files && el.files[0], slot = el.dataset.slot; if (!f) return;
    if (f.size > 10 * 1024 * 1024) { SS.rec[slot] = { error: 'File lớn hơn 10 MB. Hãy ghi ngắn hơn hoặc nén lại.' }; rerender(); return; }
    if (f.type && !/^audio\/|^video\/(webm|mp4)$/.test(f.type)) { SS.rec[slot] = { error: 'Hãy chọn một file âm thanh.' }; rerender(); return; }
    const a = new Audio(); const url = URL.createObjectURL(f);
    a.onloadedmetadata = () => uploadBlob(slot, f, isFinite(a.duration) ? a.duration : null, url);
    a.onerror = () => uploadBlob(slot, f, null, url);
    a.src = url;
  };
  async function uploadBlob(slot, blob, secs, existingUrl) {
    const s = SI.subOf(SS.st, SS.view.id); if (!s) return;
    const url = existingUrl || URL.createObjectURL(blob);
    if (secs !== null && secs < 1.5) { SS.rec[slot] = { error: 'Bản ghi quá ngắn. Em hãy ghi lại.' }; rerender(); return; }
    SS.rec[slot] = { url: url, uploading: true }; rerender();
    try {
      const data = await SI.blobToBase64(blob);
      const mime = (blob.type || 'audio/webm').split(';')[0] || 'audio/webm';
      const r = await SI.api.upload(s.id, slot, mime, data, secs);
      setSub(r.submission); SI.setRecordingUrl(s.id, slot, url); SS.rec[slot] = { url: url };
    } catch (e) { SS.rec[slot] = { url: url, error: e.code === 'VALIDATION' ? LU.errText(e) : 'Chưa lưu được bản ghi. Kiểm tra kết nối rồi thử lại.' }; }
    if (SS.view && SS.view.section === 'submit') rerender();
  }
  LU.actions['si-play'] = async el => {
    const slot = el.dataset.slot, s = SI.subOf(SS.st, SS.view.id); SS.rec[slot] = { loading: true }; rerender();
    try { SS.rec[slot] = { url: await SI.recordingUrl(s.id, slot) }; } catch (e) { SS.rec[slot] = { error: LU.errText(e, 'load') }; }
    rerender(); const a = document.querySelector('[data-slot="' + slot + '"] audio'); if (a) a.play().catch(() => {});
  };
  LU.actions['si-sub-send'] = async () => {
    const s = SI.subOf(SS.st, SS.view.id); if (!s || SS.busy.send) return;
    if (!(await LU.confirm({ title: 'Nộp 5 bài ghi âm cho thầy?', body: 'Sau khi nộp, em không thay đổi được bản ghi của module này nữa.', ok: 'Nộp bài', cancel: 'Nghe lại trước' }))) return;
    SS.busy.send = true; rerender();
    try { const r = await SI.api.submit(s.id); setSub(r.submission); LU.toast('Đã nộp bài. Thầy sẽ gửi feedback khi nghe xong.'); }
    catch (e) { LU.toast(e.code === 'VALIDATION' ? 'Còn thiếu bản ghi. Em hãy ghi đủ 5 câu.' : LU.errText(e, 'save'), true); }
    SS.busy.send = false; rerender();
  };

  /* ---------------------------------------------------------------- feedback page */
  async function feedbackView(subId, navId) {
    LU.render(C.shell(h`<div class="loading" role="status">Đang tải feedback…</div>`));
    let r; try { [r] = await Promise.all([SI.api.feedback(subId), loadState(false)]); } catch (e) { if (navId === LU.navId) LU.render(C.shell(errBox(e))); return; }
    if (navId !== LU.navId) return;
    const mine = (SS.st.submissions || []).find(x => x.id === subId); if (mine && isStudent() && !mine.seenAt) { mine.seenAt = new Date().toISOString(); SS.st.unseen = Math.max(0, (SS.st.unseen || 0) - 1); const l = document.querySelector('[data-si-nav]'); if (l && !SS.st.unseen) l.classList.remove('has-new'); }
    SS.fbView = r; renderFeedback(r);
  }
  SI.renderFeedbackBody = function (r, opts) {
    opts = opts || {};
    const fb = r.feedback, sub = r.submission;
    if (!fb) return h`<div class="si-empty">Thầy chưa hoàn thành feedback cho bài này.</div>`;
    const marks = k => P.competencies.filter(c => fb.competencies[c.id] === k);
    const crit = LU.CRITERIA.map(c => {
      const x = fb.criteria[c.id] || {}; const issues = (x.issues || []).map(i => LU.ISSUE_LABEL[c.id + '.' + i]).filter(Boolean);
      const isFC = c.id === 'fluency';
      if (!x.positive && !x.improvement && !issues.length && !x.band && !(isFC && (marks('strength').length || marks('improve').length))) return '';
      return h`<section class="si-crit"><div class="si-crit-h"><h3>${c.en}</h3>${x.band ? h`<span class="si-band">Band tham khảo ${x.band}</span>` : ''}</div>
        ${isFC && (marks('strength').length || marks('improve').length) ? h`<div class="si-comp-diag"><span class="lbl">6 Core Speaking Competencies</span>
          ${marks('strength').length ? h`<p><span class="si-badge reviewed">Làm tốt</span> ${marks('strength').map(c => c.name).join(' · ')}</p>` : ''}
          ${marks('improve').length ? h`<p><span class="si-badge improve">Cần cải thiện</span> ${marks('improve').map(c => c.name).join(' · ')}</p>` : ''}</div>` : ''}
        <div class="si-two">${x.positive ? h`<div class="si-pos"><span class="lbl">Điểm mạnh</span><p>${x.positive}</p></div>` : ''}${x.improvement ? h`<div class="si-imp"><span class="lbl">Cần cải thiện</span><p>${x.improvement}</p></div>` : ''}</div>
        ${issues.length ? h`<div class="si-chips">${issues.map(t => h`<span class="si-chip">${t}</span>`)}</div>` : ''}</section>`;
    });
    return h`${fb.focus.length ? h`<section class="si-focus-panel big"><div class="si-fp-h"><span class="eyebrow">Your Personal Focus · cho module tiếp theo</span></div>
      <div class="si-fp-list">${fb.focus.map(f => h`<div><b>${SI.comp(f.competency).name}</b><p>${f.note}</p></div>`)}</div></section>` : ''}
      ${fb.general ? h`<section class="si-card"><span class="lbl">Nhận xét chung</span><p class="si-general">${fb.general}</p></section>` : ''}
      <div class="si-crits">${crit}</div>
      ${opts.recordings === false ? '' : h`<section class="si-card"><h2>Bài ghi âm đã nộp</h2>${slotList(sub, true)}</section>`}
      <p class="si-muted small">Bài ghi âm là sản phẩm luyện tập sau khi học module, không phải một bài mock IELTS hoàn chỉnh.</p>`;
  };
  function renderFeedback(r) {
    const sub = r.submission, nextA = (SS.st.assignments || []).find(a => a.moduleId !== sub.moduleId && SI.learnStatus(SS.st, a.moduleId) !== 'reviewed');
    SS.view = { id: sub.moduleId, section: 'submit', q: 0, inModule: false };
    LU.render(C.shell(h`<div class="si si-fbpage"><a class="si-back" href="${C.base}">← Speaking Intensive</a>
      <div class="si-mhead"><div><p class="eyebrow">Teacher Feedback</p><h1>${SI.title(sub.moduleId)}</h1>
      <p class="si-muted">Nộp ${SI.fmtDate(sub.submittedAt)} · Feedback ${SI.fmtDate(sub.reviewedAt)}</p></div></div>
      ${SI.renderFeedbackBody(r)}
      ${nextA ? h`<div class="si-next"><a class="btn primary lg" data-action="ib-enter" href="${C.base}/m/${nextA.moduleId}">Bắt đầu ${SI.title(nextA.moduleId)} →</a></div>` : ''}</div>`));
  }

  /* ---------------------------------------------------------------- header link + notification on the student dashboard */
  SI.decorate = async function (preview) {
    const link = document.querySelector('[data-si-nav]'); if (!link || preview) return;
    try {
      const onDash = /^#\/s\/?$/.test(location.hash);           // the dashboard always asks the server (new feedback may have arrived)
      // Read-only: never replaces the page's own state (a pop-up flag saved meanwhile must not be lost).
      const cached = !onDash && SS.st && String(SS.owner).indexOf('#me|') === 0 ? SS.st : null;
      const st = cached || await SI.api.state(null);
      const n = st.unseen || 0, l = document.querySelector('[data-si-nav]');
      if (l && n) { l.classList.add('has-new'); l.setAttribute('aria-label', 'Speaking Intensive · ' + n + ' feedback mới'); }
      const wrap = document.querySelector('.s-wrap');
      if (n && wrap && !wrap.querySelector('.si-notify') && onDash) {
        const sub = st.submissions.find(s => s.status === 'reviewed' && !s.seenAt);
        const div = document.createElement('div'); div.className = 'si-notify'; div.setAttribute('role', 'status');
        div.innerHTML = h`<b>Speaking Intensive:</b> thầy đã gửi feedback ${SI.title(sub.moduleId)}. <a href="#/s/intensive/feedback/${sub.id}">Xem feedback →</a>`.s;
        wrap.insertBefore(div, wrap.firstChild);
      }
    } catch (e) { /* the dashboard must never fail because of this */ }
  };
})();
