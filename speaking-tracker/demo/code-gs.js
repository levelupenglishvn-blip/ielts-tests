/* generated from backend/Code.gs by tools/build-demo.js */
window.__LU_CODE_GS = function (S) {
  const SpreadsheetApp = S.SpreadsheetApp, PropertiesService = S.PropertiesService, CacheService = S.CacheService, LockService = S.LockService,
    Utilities = S.Utilities, ContentService = S.ContentService, Logger = S.Logger, DriveApp = S.DriveApp;
/**
 * Level Up IELTS Speaking Mock Tracker — Apps Script backend (Web App)
 * ---------------------------------------------------------------------
 * Frontend (GitHub Pages)  ->  this Web App (doPost)  ->  Google Sheet.
 *
 * Nothing sensitive lives in the frontend repo. Configure in
 * Project Settings -> Script properties:
 *   SHEET_ID          id of the "Level Up Speaking Tracker" Google Sheet
 *   TEACHER_PASSCODE  the teacher's password (choose a long one)
 *   TOKEN_SECRET      (optional) created automatically on first login
 *   BACKUP_FOLDER_ID  (optional) Drive folder for backupNow()
 *
 * Request  : POST text/plain  body = JSON {action, token?, ...params}
 * Response : {ok:true,data:{...}}  or  {ok:false,error:{code,message}}
 *
 * Security notes
 *  - Tokens are HMAC-signed, expire after 12h, and stop working if the teacher
 *    passcode / the student's access code changes or the student is deactivated.
 *  - Students can only ever read their OWN completed weeks.
 *  - Practice: the MASTER library is static content in the frontend. This server only stores the RELATIONSHIP
 *    (Practice Assignments) and the HISTORY (Practice History) by moduleId - never module content.
 *  - Week locking is decided HERE, never trusted from the browser.
 *  - An access code is a basic authentication layer, not strong security.
 */

/* =====================================================================
   1. CONFIGURATION & SCHEMA
   ===================================================================== */
const VERSION = '3.1.0';
const TOTAL_WEEKS = 15;
const MAX_STUDENTS = 60;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const TEACHER_FAIL_LIMIT = 8;     // wrong passcodes per 10 minutes
const STUDENT_FAIL_LIMIT = 60;    // wrong codes per 10 minutes (all students together)
const LIMITS = { feedback: 4000, note: 1000, practiceItems: 10, practiceText: 500, name: 40, modulesPerWeek: 20, extraModules: 300 };
const MODULE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/;     // moduleId = key into the frontend Practice Library
const ASSIGN_TYPES = ['recommended', 'extra'];
const PRACTICE_STATUS = ['not_started', 'in_progress', 'completed'];
const PRACTICE_STEPS = ['learn', 'use', 'reuse', 'retrieve'];       // guided flow, strictly sequential; finishing 'retrieve' completes the module
const OPEN_LOG_GAP_MS = 10 * 60 * 1000;                     // do not log "opened" again within 10 minutes

const SHEETS = {
  STUDENTS: 'Students', SESSIONS: 'Mock Sessions', FEEDBACK: 'Part Feedback',
  MARKING: 'Marking', PRACTICE: 'Practice', MOCKS: 'Mock Tests', CODES: 'Issue Codes',
  ASSIGN: 'Practice Assignments', HISTORY: 'Practice History'
};
const HEADERS = {};
HEADERS[SHEETS.STUDENTS] = ['Student ID', 'Student Name', 'Access Code', 'Active', 'Created At', 'Updated At'];
HEADERS[SHEETS.SESSIONS] = ['Student ID', 'Week', 'Status', 'Eligibility', 'Eligibility Note', 'Started At', 'Completed At',
  'Updated At', 'Overall Band', 'Unlock Override', 'Unlock Override At', 'Teacher Note'];   // v2.1: Teacher Note appended (never moves a column)
// v2: the four old "<Criterion> Feedback" columns keep their position and now hold the IMPROVEMENT text (so v1 data is
// migrated for free); the four POSITIVE columns are appended at the end so no existing column ever moves.
HEADERS[SHEETS.FEEDBACK] = ['Student ID', 'Week', 'Part', 'Fluency Improvement', 'Vocabulary Improvement', 'Grammar Improvement',
  'Pronunciation Improvement', 'General Notes', 'Updated At', 'Fluency Positive', 'Vocabulary Positive', 'Grammar Positive', 'Pronunciation Positive',
  'Fluency Note', 'Vocabulary Note', 'Grammar Note', 'Pronunciation Note'];   // v2.2: live quick notes per criterion (appended, never moves a column)
HEADERS[SHEETS.MARKING] = ['Student ID', 'Week', 'Criterion', 'Issues', 'Band', 'Updated At', 'Positive', 'Improvement'];   // v2.2: week-level strengths / improvements per criterion
HEADERS[SHEETS.PRACTICE] = ['Student ID', 'Week', 'Instruction Order', 'Instruction', 'Updated At'];
HEADERS[SHEETS.MOCKS] = ['Week', 'Part', 'Topic', 'Examiner Script', 'Question / Cue Card', 'Bullet Points'];
HEADERS[SHEETS.CODES] = ['Criterion', 'Issue ID', 'Vietnamese Label'];   // reference only, never read by the API
HEADERS[SHEETS.ASSIGN] = ['Student ID', 'Week', 'Module ID', 'Assignment Type', 'Status', 'Assigned At', 'Started At', 'Completed At',
  'Updated At', 'Sort Order', 'Steps Done'];                             // Week is blank for "extra" practice; Steps Done = guided-flow progress, e.g. "learn,use"
HEADERS[SHEETS.HISTORY] = ['Student ID', 'Module ID', 'Week', 'Action', 'Status', 'Timestamp'];
const NUMBER_FORMATS = { 'Week': '0', 'Instruction Order': '0', 'Band': '0.0', 'Sort Order': '0' };  // every other column is stored as TEXT

/** Internal IDs are stable. Vietnamese display text lives only in the frontend. */
const CRITERIA = [
  { id: 'fluency', column: 'Fluency', improvement: 'Fluency Improvement', positive: 'Fluency Positive', note: 'Fluency Note',
    issues: ['hesitation', 'slow_speech', 'short_answers', 'unclear_ideas', 'disconnected_ideas', 'repetition'] },
  { id: 'vocabulary', column: 'Vocabulary', improvement: 'Vocabulary Improvement', positive: 'Vocabulary Positive', note: 'Vocabulary Note',
    issues: ['word_retrieval', 'limited_range', 'word_repetition', 'wrong_word', 'paraphrasing'] },
  { id: 'grammar', column: 'Grammar', improvement: 'Grammar Improvement', positive: 'Grammar Positive', note: 'Grammar Note',
    issues: ['basic_errors', 'tenses', 'prepositions', 'verb_forms', 'sentence_structure', 'word_forms'] },
  { id: 'pronunciation', column: 'Pronunciation', improvement: 'Pronunciation Improvement', positive: 'Pronunciation Positive', note: 'Pronunciation Note',
    issues: ['unclear_sounds', 'final_sounds', 'word_stress', 'sentence_stress', 'linking', 'intonation'] }
];
const PART_KEYS = ['part1', 'part2', 'part3'];
const PART_LABEL = { part1: 'Part 1', part2: 'Part 2', part3: 'Part 3' };

/* =====================================================================
   2. ERRORS & SMALL HELPERS
   ===================================================================== */
class ApiError extends Error {
  constructor(code, message, extra) { super(message); this.code = code; this.extra = extra || null; }
}
const nowIso_ = () => new Date().toISOString();
const truthy_ = v => v === true || String(v).trim().toUpperCase() === 'TRUE';
const codeKey_ = s => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');

function norm_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'string') return v;
  return v;
}
function str_(v, max, field) {
  const s = (v === null || v === undefined) ? '' : String(v).replace(/\r\n/g, '\n').trim();
  if (s.length > max) throw new ApiError('VALIDATION', (field || 'Text') + ' is too long (max ' + max + ' characters).');
  return s;
}
function toWeek_(v) {
  const w = Number(v);
  if (!Number.isInteger(w) || w < 1 || w > TOTAL_WEEKS) throw new ApiError('VALIDATION', 'Week must be a whole number from 1 to ' + TOTAL_WEEKS + '.');
  return w;
}
function safeEq_(a, b) {            // constant-time string compare
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
function hex_(bytes) {
  return bytes.map(b => ((b < 0 ? b + 256 : b)).toString(16).padStart(2, '0')).join('');
}
function sha256Short_(s) {
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))).slice(0, 10);
}

/* =====================================================================
   3. BAND LOGIC (pure functions)
   Each criterion band is a WHOLE number 1..9 (no .5). Overall is derived, never typed in:
   mean of the four bands, rounded DOWN to the nearest half band (Level Up rule):
     6665 -> 5.5   6666 -> 6.0   6655 -> 5.5   6656 -> 5.5   6777 -> 6.5   6776 -> 6.5   7777 -> 7.0
   Integer "half-band" units are used so floating point can never bite.
   isStoredBand_ also accepts x.5 so that data written by v1 (half bands) can still be displayed.
   ===================================================================== */
function isValidBand_(b) { return typeof b === 'number' && Number.isInteger(b) && b >= 1 && b <= 9; }       // what the teacher may SAVE
function isStoredBand_(b) { return typeof b === 'number' && isFinite(b) && b >= 1 && b <= 9 && Math.round(b * 2) === b * 2; }   // what may be READ
function calculateOverallBand_(bands) {
  if (!Array.isArray(bands) || bands.length !== 4 || !bands.every(isStoredBand_)) return null;
  const sumHalf = bands.reduce((t, b) => t + Math.round(b * 2), 0);   // sum in half-band units
  return Math.floor(sumHalf / 4) / 2;                                 // mean in half-band units, rounded down, back to bands
}
function calcOverall_(bands) { return calculateOverallBand_(bands); }

/* =====================================================================
   4. SHEET ACCESS LAYER (the only code that touches SpreadsheetApp)
   ===================================================================== */
let SS_ = null;
function props_() { return PropertiesService.getScriptProperties(); }
function ss_() {
  if (!SS_) {
    const id = props_().getProperty('SHEET_ID');
    if (!id) throw new ApiError('SERVER_NOT_CONFIGURED', 'The server is not configured yet (missing SHEET_ID).');
    SS_ = SpreadsheetApp.openById(id);
  }
  return SS_;
}
function sheet_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new ApiError('SERVER_NOT_CONFIGURED', 'Sheet "' + name + '" is missing. Run setup() once from the Apps Script editor.');
  return sh;
}
function readTable_(name) {
  const headers = HEADERS[name];
  const sh = sheet_(name);
  const last = sh.getLastRow();
  const rows = [];
  if (last < 2) return rows;
  const vals = sh.getRange(2, 1, last - 1, headers.length).getValues();
  vals.forEach((v, i) => {
    const o = { _row: i + 2 };
    headers.forEach((h, c) => { o[h] = norm_(v[c]); });
    if (String(o[headers[0]]).trim() !== '') rows.push(o);   // skip blank rows
  });
  return rows;
}
function writeRow_(name, rowIndex, obj) {
  const headers = HEADERS[name];
  const rng = sheet_(name).getRange(rowIndex, 1, 1, headers.length);
  // Format first, so a note that starts with "=" is stored as text and never evaluated as a formula.
  rng.setNumberFormats([headers.map(h => NUMBER_FORMATS[h] || '@')]);
  rng.setValues([headers.map(h => (obj[h] === undefined || obj[h] === null) ? '' : obj[h])]);
}
function appendRow_(name, obj) {
  writeRow_(name, sheet_(name).getLastRow() + 1, obj);
}

/** Creates missing sheets/headers. Safe to run any time (never deletes data). */
function setup() {
  const ss = ss_();
  Object.keys(HEADERS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = HEADERS[name];
    if (typeof sh.getMaxColumns === 'function' && sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    headers.forEach((h, i) => { sh.getRange(2, i + 1, 998, 1).setNumberFormat(NUMBER_FORMATS[h] || '@'); });
  });
  Logger.log('Setup complete. Sheets: ' + Object.keys(HEADERS).join(', '));
}

/** Copies the whole spreadsheet into Drive. Put it on a weekly time-driven trigger. */
function backupNow() {
  const file = DriveApp.getFileById(props_().getProperty('SHEET_ID'));
  const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm');
  const folderId = props_().getProperty('BACKUP_FOLDER_ID');
  const copy = folderId ? file.makeCopy('Level Up Speaking Tracker - backup ' + stamp, DriveApp.getFolderById(folderId))
                        : file.makeCopy('Level Up Speaking Tracker - backup ' + stamp);
  Logger.log('Backup created: ' + copy.getUrl());
  return copy.getId();
}

/* =====================================================================
   5. AUTHENTICATION
   token = role . studentId . expiresAtMs . version . signature
   ===================================================================== */
function secret_() {
  let s = props_().getProperty('TOKEN_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props_().setProperty('TOKEN_SECRET', s); }
  return s;
}
function sign_(msg) { return hex_(Utilities.computeHmacSha256Signature(msg, secret_())); }
function makeToken_(role, sid, version) {
  const exp = Date.now() + TOKEN_TTL_MS;
  const body = [role, sid || '-', exp, version].join('.');
  return { token: body + '.' + sign_(body), expiresAt: new Date(exp).toISOString() };
}
function unauthorized_() { return new ApiError('UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'); }

function requireTeacher_(token) {
  const p = String(token || '').split('.');
  if (p.length !== 5 || p[0] !== 't') throw unauthorized_();
  const body = p.slice(0, 4).join('.');
  if (!safeEq_(sign_(body), p[4]) || Number(p[2]) < Date.now()) throw unauthorized_();
  const pass = props_().getProperty('TEACHER_PASSCODE');
  if (!pass || !safeEq_(p[3], sha256Short_(pass))) throw unauthorized_();   // passcode changed -> old tokens die
  return true;
}
function requireStudent_(token) {
  const p = String(token || '').split('.');
  if (p.length !== 5 || p[0] !== 's') throw unauthorized_();
  const body = p.slice(0, 4).join('.');
  if (!safeEq_(sign_(body), p[4]) || Number(p[2]) < Date.now()) throw unauthorized_();
  const st = readTable_(SHEETS.STUDENTS).find(r => r['Student ID'] === p[1]);
  if (!st || !truthy_(st.Active) || !safeEq_(p[3], sha256Short_(codeKey_(st['Access Code'])))) throw unauthorized_();
  return mapStudent_(st);
}
/** Teacher token -> {role:'teacher'}; student token -> {role:'student', student}. */
function whoIs_(token) {
  const role = String(token || '').split('.')[0];
  if (role === 't') { requireTeacher_(token); return { role: 'teacher' }; }
  if (role === 's') return { role: 'student', student: requireStudent_(token) };
  throw unauthorized_();
}
function failCount_(bucket) { const c = CacheService.getScriptCache().get('fail:' + bucket); return c ? parseInt(c, 10) : 0; }
function bumpFail_(bucket) { const n = failCount_(bucket) + 1; CacheService.getScriptCache().put('fail:' + bucket, String(n), 600); return n; }
function clearFail_(bucket) { CacheService.getScriptCache().remove('fail:' + bucket); }

/* =====================================================================
   6. DOMAIN: students, week states, mock content
   ===================================================================== */
function mapStudent_(r) {
  return { id: r['Student ID'], name: String(r['Student Name'] || ''), accessCode: String(r['Access Code'] || ''),
    active: truthy_(r.Active), createdAt: r['Created At'], updatedAt: r['Updated At'] };
}
function findStudent_(id) {
  const r = readTable_(SHEETS.STUDENTS).find(x => x['Student ID'] === id);
  if (!r) throw new ApiError('NOT_FOUND', 'Unknown student ID.');
  return mapStudent_(r);
}

/**
 * Week state machine for ONE student. `byWeek[w]` = Mock Sessions row or undefined.
 * Week N is unlocked when: N = 1, OR week N-1 is completed AND the teacher chose "eligible",
 * OR the teacher overrode the lock, OR week N already has a started session (never hide data).
 * Eligibility is ONLY what the teacher chose; bands are never consulted.
 */
function weekStates_(byWeek, overallOf) {
  const out = [];
  for (let w = 1; w <= TOTAL_WEEKS; w++) {
    const s = byWeek[w];
    const status = (s && s.Status) ? s.Status : 'not_started';
    const prev = byWeek[w - 1];
    const prevOk = w === 1 || (!!prev && prev.Status === 'completed' && prev.Eligibility === 'eligible');
    const override = !!s && truthy_(s['Unlock Override']);
    const started = status === 'in_progress' || status === 'completed';
    const unlocked = prevOk || override || started;
    let lockReason = '';
    if (!unlocked) lockReason = (prev && prev.Status === 'completed') ? 'prev_not_eligible' : 'prev_incomplete';
    out.push({
      week: w,
      state: unlocked ? status : 'locked',               // locked | not_started | in_progress | completed
      unlocked: unlocked, lockReason: lockReason, override: override,
      eligibility: status === 'completed' ? (s.Eligibility || '') : (s && s.Eligibility ? s.Eligibility : ''),
      overall: status === 'completed' && overallOf ? overallOf(w) : null,
      updatedAt: s ? s['Updated At'] : '', completedAt: s ? s['Completed At'] : ''
    });
  }
  return out;
}
function indexSessions_(rows) {                    // -> { studentId: { week: row } }
  const m = {};
  rows.forEach(r => { const w = Number(r.Week); if (!w) return; (m[r['Student ID']] = m[r['Student ID']] || {})[w] = r; });
  return m;
}
function indexBands_(rows) {                       // -> { 'sid|week': { fluency: 6.5, ... } }
  const colToId = {}; CRITERIA.forEach(c => { colToId[c.column] = c.id; });
  const m = {};
  rows.forEach(r => {
    const id = colToId[r.Criterion]; if (!id) return;
    const k = r['Student ID'] + '|' + Number(r.Week);
    (m[k] = m[k] || {})[id] = (r.Band === '' ? null : Number(r.Band));
  });
  return m;
}
function overallFromBands_(b) {
  return b ? calcOverall_(CRITERIA.map(c => b[c.id])) : null;
}

function getMockContent_(week) {
  const rows = readTable_(SHEETS.MOCKS).filter(r => Number(r.Week) === week);
  if (!rows.length) return null;
  const lines = v => String(v || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const out = {};
  rows.forEach(r => {
    const m = String(r.Part).match(/([123])/); if (!m) return;
    const key = 'part' + m[1];
    out[key] = { topic: String(r.Topic || ''), examinerScript: String(r['Examiner Script'] || '') };
    if (key === 'part2') { out[key].cueCard = String(r['Question / Cue Card'] || ''); out[key].bulletPoints = lines(r['Bullet Points']); }
    else out[key].questions = lines(r['Question / Cue Card']);
  });
  PART_KEYS.forEach(k => {
    if (!out[k]) out[k] = { topic: '', examinerScript: '' };
    if (k === 'part2') { out[k].cueCard = out[k].cueCard || ''; out[k].bulletPoints = out[k].bulletPoints || []; }
    else out[k].questions = out[k].questions || [];
  });
  return out;
}

/** Done steps of a guided module, always a prefix of PRACTICE_STEPS (so a tampered cell can never skip a step).
 *  The cell may also carry the marker "guided" (set when the student opens a guided module: it can then only be completed through its steps). */
function stepsOf_(r) {
  const have = String(r['Steps Done'] || '').split(',').map(x => x.trim());
  const out = []; for (let i = 0; i < PRACTICE_STEPS.length && have.indexOf(PRACTICE_STEPS[i]) !== -1; i++) out.push(PRACTICE_STEPS[i]);
  return out;
}
function mapAssignment_(r) {
  return { moduleId: String(r['Module ID']), type: String(r['Assignment Type']), week: r.Week === '' ? null : Number(r.Week),
    status: PRACTICE_STATUS.indexOf(r.Status) !== -1 ? r.Status : 'not_started',
    assignedAt: r['Assigned At'], startedAt: r['Started At'], completedAt: r['Completed At'], order: Number(r['Sort Order']) || 0,
    steps: stepsOf_(r) };
}
/** Everything saved for one student + week, in the shape the frontend edits. */
function sessionDetail_(sid, week, tables) {
  const T = tables || {};
  const sess = (T.sessions || readTable_(SHEETS.SESSIONS)).find(r => r['Student ID'] === sid && Number(r.Week) === week);
  const fb = (T.feedback || readTable_(SHEETS.FEEDBACK)).filter(r => r['Student ID'] === sid && Number(r.Week) === week);
  const mk = (T.marking || readTable_(SHEETS.MARKING)).filter(r => r['Student ID'] === sid && Number(r.Week) === week);
  const pr = (T.practice || readTable_(SHEETS.PRACTICE)).filter(r => r['Student ID'] === sid && Number(r.Week) === week)
    .sort((a, b) => Number(a['Instruction Order']) - Number(b['Instruction Order']));
  const asg = (T.assign || readTable_(SHEETS.ASSIGN)).filter(r => r['Student ID'] === sid && r['Assignment Type'] === 'recommended' && Number(r.Week) === week)
    .sort((a, b) => (Number(a['Sort Order']) || 0) - (Number(b['Sort Order']) || 0)).map(mapAssignment_);
  const parts = {};
  PART_KEYS.forEach(k => {
    const r = fb.find(x => x.Part === PART_LABEL[k]);
    parts[k] = { notes: r ? String(r['General Notes']) : '' };
    CRITERIA.forEach(c => { parts[k][c.id] = { positive: r ? String(r[c.positive]) : '', improvement: r ? String(r[c.improvement]) : '', note: r ? String(r[c.note] || '') : '' }; });
  });
  const marking = {};
  CRITERIA.forEach(c => {
    const r = mk.find(x => x.Criterion === c.column);
    marking[c.id] = { issues: r && r.Issues ? String(r.Issues).split(',').map(s => s.trim()).filter(Boolean) : [],
      band: r && r.Band !== '' ? Number(r.Band) : null,
      positive: r ? String(r.Positive || '') : '', improvement: r ? String(r.Improvement || '') : '' };
  });
  return {
    studentId: sid, week: week,
    status: sess && sess.Status ? sess.Status : 'not_started',
    eligibility: sess ? String(sess.Eligibility || '') : '', eligibilityNote: sess ? String(sess['Eligibility Note'] || '') : '', teacherNote: sess ? String(sess['Teacher Note'] || '') : '',
    startedAt: sess ? sess['Started At'] : '', completedAt: sess ? sess['Completed At'] : '', updatedAt: sess ? sess['Updated At'] : '',
    parts: parts, marking: marking, practice: pr.map(r => String(r.Instruction)), recommendedPractice: asg,
    overall: calculateOverallBand_(CRITERIA.map(c => marking[c.id].band))
  };
}
function statesFor_(sid) {
  const sessions = readTable_(SHEETS.SESSIONS).filter(r => r['Student ID'] === sid);
  const bands = indexBands_(readTable_(SHEETS.MARKING).filter(r => r['Student ID'] === sid));
  return weekStates_((indexSessions_(sessions)[sid]) || {}, w => overallFromBands_(bands[sid + '|' + w]));
}

/* =====================================================================
   7. INPUT VALIDATION for a mock payload
   strict=false  -> draft: anything partial is accepted (but IDs/lengths still checked)
   strict=true   -> complete/save: needs 4 bands, an eligibility choice, and a reason if not eligible
   ===================================================================== */
function parseMock_(data, strict) {
  data = data || {};
  const out = { parts: {}, marking: {}, practice: [], recommendedPractice: null };
  PART_KEYS.forEach(k => {
    const p = (data.parts && data.parts[k]) || {};
    out.parts[k] = { notes: str_(p.notes, LIMITS.feedback, 'General notes') };
    CRITERIA.forEach(c => {
      let f = p[c.id];
      if (typeof f === 'string') f = { positive: '', improvement: f };          // v1 clients sent one string -> improvement
      f = f || {};
      out.parts[k][c.id] = { positive: str_(f.positive, LIMITS.feedback, 'Feedback'), improvement: str_(f.improvement, LIMITS.feedback, 'Feedback'), note: str_(f.note, LIMITS.feedback, 'Quick note') };
    });
  });
  CRITERIA.forEach(c => {
    const m = (data.marking && data.marking[c.id]) || {};
    const issues = Array.isArray(m.issues) ? m.issues : [];
    issues.forEach(id => { if (c.issues.indexOf(id) === -1) throw new ApiError('VALIDATION', 'Unknown issue "' + id + '" for ' + c.id + '.'); });
    const band = (m.band === null || m.band === undefined || m.band === '') ? null : m.band;
    if (band !== null && !isValidBand_(band)) throw new ApiError('VALIDATION', 'Band for ' + c.id + ' must be a whole number from 1 to 9.');
    if (strict && band === null) throw new ApiError('VALIDATION', 'Please choose a band for every criterion.');
    out.marking[c.id] = { issues: c.issues.filter(id => issues.indexOf(id) !== -1), band: band,
      positive: str_(m.positive, LIMITS.feedback, 'Strengths'), improvement: str_(m.improvement, LIMITS.feedback, 'Improvements') };   // canonical order, no duplicates
  });
  const elig = data.eligibility || '';
  if (elig !== '' && elig !== 'eligible' && elig !== 'not_eligible') throw new ApiError('VALIDATION', 'Eligibility must be "eligible" or "not_eligible".');
  out.eligibility = elig;
  out.eligibilityNote = str_(data.eligibilityNote, LIMITS.note, 'Eligibility note');
  if (data.teacherNote !== undefined && data.teacherNote !== null) out.teacherNote = str_(data.teacherNote, LIMITS.feedback, 'Teacher note');   // absent = leave the stored note alone
  if (strict && !elig) throw new ApiError('VALIDATION', 'Please choose eligibility.');
  if (strict && elig === 'not_eligible' && !out.eligibilityNote) throw new ApiError('VALIDATION', 'A reason is required when the student is not eligible.');
  const list = Array.isArray(data.practice) ? data.practice : [];
  list.forEach(t => { const s = str_(t, LIMITS.practiceText, 'Practice instruction'); if (s) out.practice.push(s); });
  if (out.practice.length > LIMITS.practiceItems) throw new ApiError('VALIDATION', 'At most ' + LIMITS.practiceItems + ' practice instructions.');
  if (data.recommendedPractice !== undefined && data.recommendedPractice !== null) {       // absent = "leave the assignments alone"
    if (!Array.isArray(data.recommendedPractice)) throw new ApiError('VALIDATION', 'recommendedPractice must be a list of module IDs.');
    const ids = [];
    data.recommendedPractice.forEach(id => {
      id = String(id == null ? '' : id).trim();
      if (!MODULE_ID_RE.test(id)) throw new ApiError('VALIDATION', 'Invalid module ID.');
      if (ids.indexOf(id) === -1) ids.push(id);
    });
    if (ids.length > LIMITS.modulesPerWeek) throw new ApiError('VALIDATION', 'At most ' + LIMITS.modulesPerWeek + ' recommended modules per week.');
    out.recommendedPractice = ids;
  }
  return out;
}

/* =====================================================================
   8. WRITE HELPERS (call inside the script lock)
   ===================================================================== */
function upsertSession_(sid, week, patch) {
  const rows = readTable_(SHEETS.SESSIONS);
  const cur = rows.find(r => r['Student ID'] === sid && Number(r.Week) === week);
  const obj = Object.assign({ 'Student ID': sid, Week: week, Status: 'not_started' }, cur || {}, patch);
  if (cur) writeRow_(SHEETS.SESSIONS, cur._row, obj); else appendRow_(SHEETS.SESSIONS, obj);
  return obj;
}
function writeMockData_(sid, week, v, status, now) {
  const prev = readTable_(SHEETS.SESSIONS).find(r => r['Student ID'] === sid && Number(r.Week) === week);
  const patch = {
    Status: status, Eligibility: v.eligibility, 'Eligibility Note': v.eligibilityNote, 'Updated At': now,
    'Started At': (prev && prev['Started At']) || now,
    'Overall Band': calcOverall_(CRITERIA.map(c => v.marking[c.id].band))      // derived, for readers of the sheet only
  };
  if (v.teacherNote !== undefined) patch['Teacher Note'] = v.teacherNote;
  if (status === 'completed') patch['Completed At'] = (prev && prev.Status === 'completed' && prev['Completed At']) || now;
  upsertSession_(sid, week, patch);

  const fbRows = readTable_(SHEETS.FEEDBACK).filter(r => r['Student ID'] === sid && Number(r.Week) === week);
  PART_KEYS.forEach(k => {
    const p = v.parts[k];
    const obj = { 'Student ID': sid, Week: week, Part: PART_LABEL[k], 'General Notes': p.notes, 'Updated At': now };
    CRITERIA.forEach(c => { obj[c.positive] = p[c.id].positive; obj[c.improvement] = p[c.id].improvement; obj[c.note] = p[c.id].note; });
    const cur = fbRows.find(r => r.Part === PART_LABEL[k]);
    if (cur) writeRow_(SHEETS.FEEDBACK, cur._row, obj); else appendRow_(SHEETS.FEEDBACK, obj);
  });

  const mkRows = readTable_(SHEETS.MARKING).filter(r => r['Student ID'] === sid && Number(r.Week) === week);
  CRITERIA.forEach(c => {
    const m = v.marking[c.id];
    const obj = { 'Student ID': sid, Week: week, Criterion: c.column, Issues: m.issues.join(', '), Band: m.band === null ? '' : m.band, 'Updated At': now, Positive: m.positive, Improvement: m.improvement };
    const cur = mkRows.find(r => r.Criterion === c.column);
    if (cur) writeRow_(SHEETS.MARKING, cur._row, obj); else appendRow_(SHEETS.MARKING, obj);
  });

  const prRows = readTable_(SHEETS.PRACTICE).filter(r => r['Student ID'] === sid && Number(r.Week) === week)
    .sort((a, b) => Number(a['Instruction Order']) - Number(b['Instruction Order']));
  v.practice.forEach((text, i) => {
    const obj = { 'Student ID': sid, Week: week, 'Instruction Order': i + 1, Instruction: text, 'Updated At': now };
    if (prRows[i]) writeRow_(SHEETS.PRACTICE, prRows[i]._row, obj); else appendRow_(SHEETS.PRACTICE, obj);
  });
  prRows.slice(v.practice.length).map(r => r._row).sort((a, b) => b - a).forEach(r => sheet_(SHEETS.PRACTICE).deleteRow(r));

  if (v.recommendedPractice !== null) syncAssignments_(sid, week, v.recommendedPractice, now);
}

/* ---- practice: relationship (assignment) + history. Module CONTENT is never stored here. ---- */
function logHistory_(sid, moduleId, week, action, status, now) {
  appendRow_(SHEETS.HISTORY, { 'Student ID': sid, 'Module ID': moduleId, Week: week === null || week === undefined ? '' : week, Action: action, Status: status, Timestamp: now });
}
/**
 * Make this week's recommended modules equal `ids` (teacher decision). New ids are added as not_started.
 * A module the student has already started or finished is never removed - that would erase their progress.
 */
function syncAssignments_(sid, week, ids, now) {
  const rows = readTable_(SHEETS.ASSIGN).filter(r => r['Student ID'] === sid && r['Assignment Type'] === 'recommended' && Number(r.Week) === week);
  const have = {}; rows.forEach(r => { have[r['Module ID']] = r; });
  const keep = ids.slice();
  rows.forEach(r => { if (keep.indexOf(r['Module ID']) === -1 && r.Status !== 'not_started') keep.push(r['Module ID']); });   // started/finished stay
  keep.forEach((id, i) => {                                               // 1) renumber rows that stay (row numbers are still valid here)
    const cur = have[id];
    if (cur && Number(cur['Sort Order']) !== i + 1) writeRow_(SHEETS.ASSIGN, cur._row, Object.assign({}, cur, { 'Sort Order': i + 1 }));
  });
  const drop = rows.filter(r => keep.indexOf(r['Module ID']) === -1);    // 2) delete, bottom row first so the others do not move
  drop.map(r => r._row).sort((a, b) => b - a).forEach(row => sheet_(SHEETS.ASSIGN).deleteRow(row));
  drop.forEach(r => logHistory_(sid, r['Module ID'], week, 'unassigned', r.Status, now));
  keep.forEach((id, i) => {                                               // 3) append the new ones
    if (have[id]) return;
    appendRow_(SHEETS.ASSIGN, { 'Student ID': sid, Week: week, 'Module ID': id, 'Assignment Type': 'recommended', Status: 'not_started',
      'Assigned At': now, 'Started At': '', 'Completed At': '', 'Updated At': now, 'Sort Order': i + 1 });
    logHistory_(sid, id, week, 'assigned', 'not_started', now);
  });
}
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { throw new ApiError('BUSY', 'Server is busy. Please try again in a moment.'); }
  try { return fn(); } finally { lock.releaseLock(); }
}

/** Common checks before a mock is written. Returns the current week-state row. */
function guardMockWrite_(sid, week) {
  const st = findStudent_(sid);
  if (!st.active) throw new ApiError('FORBIDDEN', 'This student is inactive. Activate them first.');
  const s = statesFor_(sid)[week - 1];
  if (!s.unlocked) throw new ApiError('LOCKED', 'Week ' + week + ' is not unlocked for this student yet.', { lockReason: s.lockReason });
  return s;
}
function saveResult_(sid, week, wasUnlockedNext) {
  const states = statesFor_(sid);
  const next = week < TOTAL_WEEKS ? states[week] : null;
  return { session: sessionDetail_(sid, week), weeks: states, nextWeekUnlocked: !!(next && next.unlocked), nextWeekNewlyUnlocked: !!(next && next.unlocked && !wasUnlockedNext) };
}
function nextUnlocked_(sid, week) { const st = statesFor_(sid); return week < TOTAL_WEEKS ? st[week].unlocked : false; }

/* =====================================================================
   9. ACTIONS  (each takes the parsed request body)
   ===================================================================== */
const ACTIONS = {

  /* ---- public ---- */
  teacherLogin(req) {
    const pass = props_().getProperty('TEACHER_PASSCODE');
    if (!pass) throw new ApiError('SERVER_NOT_CONFIGURED', 'TEACHER_PASSCODE is not set in Script properties.');
    if (failCount_('teacher') >= TEACHER_FAIL_LIMIT) throw new ApiError('RATE_LIMITED', 'Too many attempts. Please wait a few minutes.');
    if (!safeEq_(String(req.passcode || '').trim(), pass)) {
      bumpFail_('teacher'); Utilities.sleep(700);
      throw new ApiError('BAD_CREDENTIALS', 'Incorrect passcode.');
    }
    clearFail_('teacher');
    return makeToken_('t', '', sha256Short_(pass));
  },

  studentLogin(req) {
    if (failCount_('student') >= STUDENT_FAIL_LIMIT) throw new ApiError('RATE_LIMITED', 'Too many attempts. Please wait a few minutes.');
    const key = codeKey_(req.code);
    const st = key.length >= 8 ? readTable_(SHEETS.STUDENTS).find(r => truthy_(r.Active) && codeKey_(r['Access Code']) === key) : null;
    if (!st) { bumpFail_('student'); Utilities.sleep(700); throw new ApiError('NOT_FOUND', 'Access code not found. Please check your code.'); }
    const t = makeToken_('s', st['Student ID'], sha256Short_(key));
    return { token: t.token, expiresAt: t.expiresAt, name: String(st['Student Name'] || '') };
  },

  /* ---- teacher ---- */
  getTeacherDashboard(req) {
    requireTeacher_(req.token);
    const students = readTable_(SHEETS.STUDENTS);
    const byStudent = indexSessions_(readTable_(SHEETS.SESSIONS));
    const bands = indexBands_(readTable_(SHEETS.MARKING));
    const assigns = readTable_(SHEETS.ASSIGN).filter(r => r['Assignment Type'] === 'recommended');
    const list = students.map(mapStudent_).sort((a, b) => a.id.localeCompare(b.id)).map(s => {
      s.weeks = weekStates_(byStudent[s.id] || {}, w => overallFromBands_(bands[s.id + '|' + w]));
      s.practice = {};                                                       // { week: {total, started, completed} } for the teacher's list
      assigns.filter(r => r['Student ID'] === s.id).forEach(r => {
        const w = Number(r.Week), o = s.practice[w] = s.practice[w] || { total: 0, started: 0, completed: 0 };
        o.total++; if (r.Status === 'in_progress') o.started++; if (r.Status === 'completed') o.completed++;
      });
      return s;
    });
    return { totalWeeks: TOTAL_WEEKS, students: list, serverTime: nowIso_() };
  },

  getMock(req) {
    requireTeacher_(req.token);
    const sid = String(req.studentId || ''), week = toWeek_(req.week);
    const st = findStudent_(sid);
    const states = statesFor_(sid);
    if (!states[week - 1].unlocked) throw new ApiError('LOCKED', 'Week ' + week + ' is not unlocked for this student yet.', { lockReason: states[week - 1].lockReason });
    const content = getMockContent_(week);
    // Previous week's observed issues (never its bands/feedback), so the teacher can reuse the checklist as a starting point.
    let previous = null;
    if (week > 1 && states[week - 2].state === 'completed') {
      const pd = sessionDetail_(sid, week - 1);
      previous = { week: week - 1, marking: {} };
      CRITERIA.forEach(c => { previous.marking[c.id] = { issues: pd.marking[c.id].issues }; });
    }
    return { student: { id: st.id, name: st.name }, week: week, content: content, session: sessionDetail_(sid, week), weeks: states, previous: previous };
  },

  /** Lenient save: keeps the mock "in progress". Used by "Lưu tạm", step changes and retries. */
  saveDraft(req) {
    requireTeacher_(req.token);
    const sid = String(req.studentId || ''), week = toWeek_(req.week);
    return withLock_(() => {
      const state = guardMockWrite_(sid, week);
      if (state.state === 'completed') throw new ApiError('CONFLICT', 'This mock is already completed. Use saveMock to edit it.');
      const before = nextUnlocked_(sid, week);
      writeMockData_(sid, week, parseMock_(req.data, false), 'in_progress', nowIso_());
      return saveResult_(sid, week, before);
    });
  },

  /** Strict save of an already-completed mock (editing afterwards). Status stays "completed". */
  saveMock(req) {
    requireTeacher_(req.token);
    const sid = String(req.studentId || ''), week = toWeek_(req.week);
    return withLock_(() => {
      const state = guardMockWrite_(sid, week);
      if (state.state !== 'completed') throw new ApiError('CONFLICT', 'This mock is not completed yet. Use completeMock to finish it.');
      const before = nextUnlocked_(sid, week);
      writeMockData_(sid, week, parseMock_(req.data, true), 'completed', nowIso_());
      return saveResult_(sid, week, before);
    });
  },

  /** Finish: validates everything, marks the mock completed. Eligibility is the teacher's explicit choice. */
  completeMock(req) {
    requireTeacher_(req.token);
    const sid = String(req.studentId || ''), week = toWeek_(req.week);
    return withLock_(() => {
      guardMockWrite_(sid, week);
      const before = nextUnlocked_(sid, week);
      writeMockData_(sid, week, parseMock_(req.data, true), 'completed', nowIso_());
      return saveResult_(sid, week, before);
    });
  },

  /** Manual override: unlock the first locked week. Requires confirmed:true (UI shows a confirmation). */
  unlockNextWeek(req) {
    requireTeacher_(req.token);
    const sid = String(req.studentId || ''), week = toWeek_(req.week);
    if (req.confirmed !== true) throw new ApiError('VALIDATION', 'Unlocking needs confirmation.');
    return withLock_(() => {
      const st = findStudent_(sid);
      if (!st.active) throw new ApiError('FORBIDDEN', 'This student is inactive.');
      const states = statesFor_(sid);
      const first = states.find(s => !s.unlocked);
      if (!first) throw new ApiError('CONFLICT', 'All weeks are already unlocked.');
      if (week !== first.week) throw new ApiError('CONFLICT', 'Only the next locked week (Week ' + first.week + ') can be unlocked.');
      const now = nowIso_();
      upsertSession_(sid, week, { 'Unlock Override': true, 'Unlock Override At': now, 'Updated At': now });
      return { weeks: statesFor_(sid) };
    });
  },

  /** Create (no id) or update a student. Student ID is the real identity; names may repeat. */
  saveStudent(req) {
    requireTeacher_(req.token);
    return withLock_(() => {
      const rows = readTable_(SHEETS.STUDENTS);
      const name = str_(req.name, LIMITS.name, 'Name');
      const active = req.active === undefined ? true : !!req.active;
      let code = String(req.accessCode == null ? '' : req.accessCode).trim().toUpperCase();
      const cur = req.id ? rows.find(r => r['Student ID'] === req.id) : null;
      if (req.id && !cur) throw new ApiError('NOT_FOUND', 'Unknown student ID.');
      if (!cur && rows.length >= MAX_STUDENTS) throw new ApiError('VALIDATION', 'Student limit reached (' + MAX_STUDENTS + ').');
      if (active && !name) throw new ApiError('VALIDATION', 'Please enter a name before activating this student.');
      if (!code && cur) code = String(cur['Access Code']);
      if (codeKey_(code).length < 8) throw new ApiError('VALIDATION', 'Access code needs at least 8 letters/numbers.');
      if (rows.some(r => r !== cur && codeKey_(r['Access Code']) === codeKey_(code))) throw new ApiError('CONFLICT', 'That access code is already used by another student.');
      const now = nowIso_();
      let id = cur ? cur['Student ID'] : null;
      if (!id) {
        const max = rows.reduce((m, r) => Math.max(m, parseInt(String(r['Student ID']).replace(/\D/g, ''), 10) || 0), 0);
        id = 'LU' + String(max + 1).padStart(3, '0');
      }
      const obj = { 'Student ID': id, 'Student Name': name, 'Access Code': code, Active: active,
        'Created At': cur ? cur['Created At'] : now, 'Updated At': now };
      if (cur) writeRow_(SHEETS.STUDENTS, cur._row, obj); else appendRow_(SHEETS.STUDENTS, obj);
      return { student: mapStudent_(obj) };
    });
  },

  /**
   * Teacher: delete ONE student and every row that belongs to them (mock weeks, feedback, marking, practice, pronunciation,
   * Speaking Intensive assignments / progress / submissions / feedback). Recording files of that student go to Drive trash
   * (recoverable for 30 days). The request must repeat the Student ID in `confirmId`, so a stray click can never delete.
   * Other students and the mock bank (Mock Tests, Issue Codes) are never touched.
   */
  deleteStudent(req) {
    requireTeacher_(req.token);
    const id = String(req.id || '').trim();
    if (!id || String(req.confirmId || '').trim() !== id) throw new ApiError('VALIDATION', 'Please type the Student ID to confirm deletion.');
    return withLock_(() => {
      if (!readTable_(SHEETS.STUDENTS).some(r => r['Student ID'] === id)) throw new ApiError('NOT_FOUND', 'Unknown student ID.');
      const removed = {}, book = ss_();
      /** Deletes (bottom-up) every data row of sheet `name` whose column `col` matches `test`. Missing sheet = nothing to do. */
      const purge = (name, col, test) => {
        const sh = book.getSheetByName(name); if (!sh) return [];
        const last = sh.getLastRow(); if (last < 2) return [];
        const width = sh.getLastColumn ? Math.max(sh.getLastColumn(), 1) : 30;
        const head = sh.getRange(1, 1, 1, width).getValues()[0].map(String), c = head.indexOf(col);
        if (c < 0) return [];
        const rows = sh.getRange(2, 1, last - 1, width).getValues(), hit = [];
        rows.forEach((r, i) => { if (test(String(norm_(r[c])).trim())) hit.push({ row: i + 2, values: r, head: head }); });
        hit.map(x => x.row).sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
        if (hit.length) removed[name] = hit.length;
        return hit;
      };
      const isId = v => v === id;
      // Speaking Intensive: submissions first (their IDs lead to the recordings), then everything keyed by Student ID.
      const subs = purge(IN.SUBS, 'Student ID', isId).map(x => String(x.values[x.head.indexOf('Submission ID')]));
      let trashed = 0;
      if (subs.length) {
        purge(IN.RECS, 'Submission ID', v => subs.indexOf(v) >= 0).forEach(x => {
          const fid = String(x.values[x.head.indexOf('File ID')] || '');
          if (fid) { try { DriveApp.getFileById(fid).setTrashed(true); trashed++; } catch (e) { /* already gone */ } }
        });
      }
      [IN.ASSIGN, IN.STATE, IN.FB, 'Pronunciation Sessions', 'Pronunciation Retests',
        SHEETS.SESSIONS, SHEETS.FEEDBACK, SHEETS.MARKING, SHEETS.PRACTICE, SHEETS.ASSIGN, SHEETS.HISTORY, SHEETS.STUDENTS]
        .forEach(n => purge(n, 'Student ID', isId));
      return { id: id, removed: removed, recordingsTrashed: trashed };
    });
  },

  /** Teacher: full record of any student. Student: only their own display name. */
  getStudent(req) {
    const who = whoIs_(req.token);
    if (who.role === 'student') return { student: { name: who.student.name } };
    return { student: findStudent_(String(req.studentId || '')) };
  },

  /**
   * Student: own progress (completed weeks only carry details). Teacher + studentId: same view (preview).
   * Never returns another student's data, the student ID or the access code to a student.
   */
  getStudentProgress(req) {
    const who = whoIs_(req.token);
    const st = who.role === 'student' ? who.student : findStudent_(String(req.studentId || ''));
    const sid = st.id;
    const sessions = readTable_(SHEETS.SESSIONS).filter(r => r['Student ID'] === sid);
    const tables = { sessions: sessions, feedback: readTable_(SHEETS.FEEDBACK).filter(r => r['Student ID'] === sid),
      marking: readTable_(SHEETS.MARKING).filter(r => r['Student ID'] === sid),
      practice: readTable_(SHEETS.PRACTICE).filter(r => r['Student ID'] === sid),
      assign: readTable_(SHEETS.ASSIGN).filter(r => r['Student ID'] === sid) };
    const bands = indexBands_(tables.marking);
    const states = weekStates_(indexSessions_(sessions)[sid] || {}, w => overallFromBands_(bands[sid + '|' + w]));
    const weeks = [], details = {};
    states.forEach(s => {
      weeks.push({ week: s.week, state: s.state, eligibility: s.state === 'completed' ? s.eligibility : '', overall: s.overall });
      if (s.state === 'completed') {
        const d = sessionDetail_(sid, s.week, tables);
        details[s.week] = { week: s.week, completedAt: d.completedAt, updatedAt: d.updatedAt, overall: d.overall, eligibility: d.eligibility,
          eligibilityNote: d.eligibilityNote, teacherNote: d.teacherNote, parts: d.parts, marking: d.marking, practice: d.practice, recommendedPractice: d.recommendedPractice };
      }
    });
    const done = weeks.filter(w => w.state === 'completed');
    // Practice visible to the student: recommended modules of COMPLETED weeks + their own extra practice. Never the student ID.
    const doneWeeks = {}; done.forEach(w => { doneWeeks[w.week] = true; });
    const visible = r => r['Assignment Type'] === 'extra' || !!doneWeeks[Number(r.Week)];
    const practice = {
      assignments: tables.assign.filter(visible).map(mapAssignment_),
      history: readTable_(SHEETS.HISTORY).filter(r => r['Student ID'] === sid && (r.Week === '' || !!doneWeeks[Number(r.Week)]))
        .map(r => ({ moduleId: String(r['Module ID']), week: r.Week === '' ? null : Number(r.Week), action: String(r.Action), status: String(r.Status), at: r.Timestamp }))
    };
    const current = weeks.find(w => w.state === 'in_progress' || w.state === 'not_started');
    return { name: st.name, totalWeeks: TOTAL_WEEKS, completedCount: done.length,
      latestOverall: done.length ? done[done.length - 1].overall : null,
      currentWeek: current ? current.week : null, weeks: weeks, details: details, practice: practice };
  },

  /**
   * Student only. Opens a module: not_started -> in_progress (first time), logs "opened".
   *  type "recommended": needs a teacher assignment for that (completed) week.
   *  type "extra": created on first open, not tied to any week.
   */
  openPractice(req) {
    const st = requireStudent_(req.token), p = practiceTarget_(st.id, req);
    return withLock_(() => {
      const now = nowIso_();
      let row = findAssignment_(st.id, p);
      if (!row) {
        if (p.type === 'recommended') throw new ApiError('NOT_FOUND', 'This module has not been assigned to you.');
        if (readTable_(SHEETS.ASSIGN).filter(r => r['Student ID'] === st.id && r['Assignment Type'] === 'extra').length >= LIMITS.extraModules) throw new ApiError('VALIDATION', 'Too many extra practice modules.');
        appendRow_(SHEETS.ASSIGN, { 'Student ID': st.id, Week: '', 'Module ID': p.moduleId, 'Assignment Type': 'extra', Status: 'in_progress',
          'Assigned At': now, 'Started At': now, 'Completed At': '', 'Updated At': now, 'Sort Order': 0, 'Steps Done': req.guided === true ? 'guided' : '' });
        logHistory_(st.id, p.moduleId, null, 'started', 'in_progress', now);
        logHistory_(st.id, p.moduleId, null, 'opened', 'in_progress', now);
      } else if (row.Status === 'not_started') {
        writeRow_(SHEETS.ASSIGN, row._row, Object.assign({}, row, { Status: 'in_progress', 'Started At': now, 'Updated At': now }));
        logHistory_(st.id, p.moduleId, p.week, 'started', 'in_progress', now);
        logHistory_(st.id, p.moduleId, p.week, 'opened', 'in_progress', now);
      } else {
        const last = readTable_(SHEETS.HISTORY).filter(r => r['Student ID'] === st.id && r['Module ID'] === p.moduleId && String(r.Week) === String(p.week === null ? '' : p.week) && r.Action === 'opened').pop();
        if (!last || Date.now() - new Date(last.Timestamp).getTime() > OPEN_LOG_GAP_MS) logHistory_(st.id, p.moduleId, p.week, 'opened', row.Status, now);
      }
      row = findAssignment_(st.id, p);
      if (req.guided === true && row && !String(row['Steps Done'] || '').trim()) writeRow_(SHEETS.ASSIGN, row._row, Object.assign({}, row, { 'Steps Done': 'guided' }));   // from now on: steps only
      return { assignment: mapAssignment_(findAssignment_(st.id, p)) };
    });
  },

  /** Student only. in_progress -> completed. A module that was never opened cannot be completed. */
  completePractice(req) {
    const st = requireStudent_(req.token), p = practiceTarget_(st.id, req);
    return withLock_(() => {
      const row = findAssignment_(st.id, p);
      if (!row) throw new ApiError('NOT_FOUND', 'This module has not been assigned to you.');
      if (row.Status === 'not_started') throw new ApiError('NOT_OPENED', 'Open the module before marking it completed.');
      if (String(row['Steps Done'] || '').trim() && stepsOf_(row).length < PRACTICE_STEPS.length) throw new ApiError('STEPS_INCOMPLETE', 'Finish the practice steps in order.');   // guided module in progress
      if (row.Status !== 'completed') {
        const now = nowIso_();
        writeRow_(SHEETS.ASSIGN, row._row, Object.assign({}, row, { Status: 'completed', 'Completed At': now, 'Updated At': now }));
        logHistory_(st.id, p.moduleId, p.week, 'completed', 'completed', now);
      }
      return { assignment: mapAssignment_(findAssignment_(st.id, p)) };
    });
  },

  /**
   * Student only. Guided practice: marks ONE step done. Steps are strictly sequential (learn -> use -> reuse -> retrieve):
   * only the next unfinished step is accepted. Finishing 'retrieve' completes the module. Re-sending a finished step is harmless.
   */
  completePracticeStep(req) {
    const st = requireStudent_(req.token), p = practiceTarget_(st.id, req);
    const step = String(req.step || '');
    if (PRACTICE_STEPS.indexOf(step) === -1) throw new ApiError('VALIDATION', 'Unknown practice step.');
    return withLock_(() => {
      const row = findAssignment_(st.id, p);
      if (!row) throw new ApiError('NOT_FOUND', 'This module has not been assigned to you.');
      if (row.Status === 'not_started') throw new ApiError('NOT_OPENED', 'Open the module before practising it.');
      const done = stepsOf_(row);
      if (done.indexOf(step) !== -1) return { assignment: mapAssignment_(row) };
      if (PRACTICE_STEPS[done.length] !== step) throw new ApiError('STEP_ORDER', 'Finish the earlier steps first.', { next: PRACTICE_STEPS[done.length] || null });
      const now = nowIso_(), next = done.concat([step]), finished = next.length === PRACTICE_STEPS.length;
      const patch = { 'Steps Done': ['guided'].concat(next).join(','), 'Updated At': now };
      if (finished && row.Status !== 'completed') { patch.Status = 'completed'; patch['Completed At'] = now; }
      writeRow_(SHEETS.ASSIGN, row._row, Object.assign({}, row, patch));
      logHistory_(st.id, p.moduleId, p.week, 'step_' + step, finished ? 'completed' : row.Status, now);
      if (finished) logHistory_(st.id, p.moduleId, p.week, 'completed', 'completed', now);
      return { assignment: mapAssignment_(findAssignment_(st.id, p)) };
    });
  }
};

/** Validates {moduleId, type, week} of a student's practice request. Recommended practice only exists for COMPLETED weeks. */
function practiceTarget_(sid, req) {
  const moduleId = String(req.moduleId == null ? '' : req.moduleId).trim();
  if (!MODULE_ID_RE.test(moduleId)) throw new ApiError('VALIDATION', 'Invalid module ID.');
  const type = String(req.type || '');
  if (ASSIGN_TYPES.indexOf(type) === -1) throw new ApiError('VALIDATION', 'Type must be "recommended" or "extra".');
  let week = null;
  if (type === 'recommended') {
    week = toWeek_(req.week);
    const sess = readTable_(SHEETS.SESSIONS).find(r => r['Student ID'] === sid && Number(r.Week) === week);
    if (!sess || sess.Status !== 'completed') throw new ApiError('FORBIDDEN', 'This week is not available yet.');
  }
  return { moduleId: moduleId, type: type, week: week };
}
function findAssignment_(sid, p) {
  return readTable_(SHEETS.ASSIGN).find(r => r['Student ID'] === sid && r['Assignment Type'] === p.type && r['Module ID'] === p.moduleId
    && (p.type === 'extra' || Number(r.Week) === p.week)) || null;
}

/* =====================================================================
   10. HTTP ENTRY POINTS
   ===================================================================== */
function respond_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(e) {                                   // health check only; never returns data
  return respond_({ ok: true, data: { service: 'Level Up Speaking Tracker API', version: VERSION, time: nowIso_() } });
}
function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '';
    // Speaking Intensive: only a recording upload may be larger (audio as base64, up to ~10 MB). Clients put "action" first.
    const isUpload = raw.indexOf('{"action":"intensiveUploadRecording"') === 0;
    if (!raw || raw.length > (isUpload ? IN.MAX_UPLOAD_BODY : 200000)) throw new ApiError('BAD_REQUEST', 'Empty or oversized request.');
    let req;
    try { req = JSON.parse(raw); } catch (err) { throw new ApiError('BAD_REQUEST', 'Request body must be JSON.'); }
    // Pronunciation extension: keep all existing actions and error handling.
    const pn = pronunciationActions_();
    if (req && typeof req.action === 'string' && Object.prototype.hasOwnProperty.call(pn, req.action)) {
      return respond_({ ok: true, data: pn[req.action](req) });
    }
    // Speaking Intensive extension (v3.0): additive actions, same error handling.
    const si = intensiveActions_();
    if (req && typeof req.action === 'string' && Object.prototype.hasOwnProperty.call(si, req.action)) {
      return respond_({ ok: true, data: si[req.action](req) });
    }
    const fn = req && typeof req.action === 'string' && Object.prototype.hasOwnProperty.call(ACTIONS, req.action) ? ACTIONS[req.action] : null;
    if (!fn) throw new ApiError('BAD_REQUEST', 'Unknown action.');
    return respond_({ ok: true, data: fn(req) });
  } catch (err) {
    if (err instanceof ApiError) return respond_({ ok: false, error: { code: err.code, message: err.message, extra: err.extra } });
    console.error(err && err.stack ? err.stack : err);        // details stay in Apps Script logs, not in the response
    return respond_({ ok: false, error: { code: 'SERVER', message: 'Server error. Please try again.' } });
  }
}


// ===== Integrated PronunciationData.gs =====
/* Generated by tools/build-pronunciation.cjs; do not edit. */
const PN_DATA = {
  "schemaVersion": 1,
  "ipa": "en-GB",
  "catalog": [
    {
      "id": "consonant_p",
      "label": "Sai /p/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_b",
      "label": "Sai /b/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_t",
      "label": "Sai /t/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_d",
      "label": "Sai /d/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_k",
      "label": "Sai /k/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_g",
      "label": "Sai /ɡ/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_f",
      "label": "Sai /f/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_v",
      "label": "Sai /v/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_theta",
      "label": "Sai /θ/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_eth",
      "label": "Sai /ð/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_s",
      "label": "Sai /s/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_z",
      "label": "Sai /z/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_sh",
      "label": "Sai /ʃ/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_zh",
      "label": "Sai /ʒ/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_h",
      "label": "Sai /h/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_ch",
      "label": "Sai /tʃ/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_dzh",
      "label": "Sai /dʒ/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_m",
      "label": "Sai /m/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_n",
      "label": "Sai /n/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_ng",
      "label": "Sai /ŋ/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_l",
      "label": "Sai /l/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_r",
      "label": "Sai /r/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_y",
      "label": "Sai /j/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "consonant_w",
      "label": "Sai /w/",
      "group": "A",
      "enabled": true
    },
    {
      "id": "final_p",
      "label": "Âm cuối /p/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_b",
      "label": "Âm cuối /b/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_t",
      "label": "Âm cuối /t/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_d",
      "label": "Âm cuối /d/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_k",
      "label": "Âm cuối /k/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_g",
      "label": "Âm cuối /ɡ/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_f",
      "label": "Âm cuối /f/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_v",
      "label": "Âm cuối /v/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_theta",
      "label": "Âm cuối /θ/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_eth",
      "label": "Âm cuối /ð/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_s",
      "label": "Âm cuối /s/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_z",
      "label": "Âm cuối /z/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_sh",
      "label": "Âm cuối /ʃ/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_ch",
      "label": "Âm cuối /tʃ/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_dzh",
      "label": "Âm cuối /dʒ/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_m",
      "label": "Âm cuối /m/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_n",
      "label": "Âm cuối /n/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_ng",
      "label": "Âm cuối /ŋ/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_l",
      "label": "Âm cuối /l/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "final_r",
      "label": "Âm cuối /r/",
      "group": "B",
      "enabled": true
    },
    {
      "id": "cluster_sk",
      "label": "Sai cụm /sk/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_sp",
      "label": "Sai cụm /sp/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_st",
      "label": "Sai cụm /st/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_pl",
      "label": "Sai cụm /pl/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_bl",
      "label": "Sai cụm /bl/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_kl",
      "label": "Sai cụm /kl/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_gl",
      "label": "Sai cụm /ɡl/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_pr",
      "label": "Sai cụm /pr/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_br",
      "label": "Sai cụm /br/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_tr",
      "label": "Sai cụm /tr/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_dr",
      "label": "Sai cụm /dr/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_thr",
      "label": "Sai cụm /θr/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_str",
      "label": "Sai cụm /str/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_spr",
      "label": "Sai cụm /spr/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_skr",
      "label": "Sai cụm /skr/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_ks",
      "label": "Sai cụm /ks/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_ts",
      "label": "Sai cụm /ts/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_dz",
      "label": "Sai cụm /dz/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_ngk",
      "label": "Sai cụm /ŋk/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_kst",
      "label": "Sai cụm /kst/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_sks",
      "label": "Sai cụm /sks/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "cluster_ngz",
      "label": "Sai cụm /ŋz/",
      "group": "C",
      "enabled": true
    },
    {
      "id": "vowel_ɪ",
      "label": "Sai nguyên âm /ɪ/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_iː",
      "label": "Sai nguyên âm /iː/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_e",
      "label": "Sai nguyên âm /e/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_æ",
      "label": "Sai nguyên âm /æ/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_ʊ",
      "label": "Sai nguyên âm /ʊ/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_uː",
      "label": "Sai nguyên âm /uː/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_ʌ",
      "label": "Sai nguyên âm /ʌ/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_ɑː",
      "label": "Sai nguyên âm /ɑː/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_ɒ",
      "label": "Sai nguyên âm /ɒ/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_ɔː",
      "label": "Sai nguyên âm /ɔː/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_ə",
      "label": "Sai nguyên âm /ə/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "vowel_ɜː",
      "label": "Sai nguyên âm /ɜː/",
      "group": "D",
      "enabled": true
    },
    {
      "id": "diphthong_eɪ",
      "label": "Sai nguyên âm đôi /eɪ/",
      "group": "E",
      "enabled": true
    },
    {
      "id": "diphthong_aɪ",
      "label": "Sai nguyên âm đôi /aɪ/",
      "group": "E",
      "enabled": true
    },
    {
      "id": "diphthong_ɔɪ",
      "label": "Sai nguyên âm đôi /ɔɪ/",
      "group": "E",
      "enabled": true
    },
    {
      "id": "diphthong_aʊ",
      "label": "Sai nguyên âm đôi /aʊ/",
      "group": "E",
      "enabled": true
    },
    {
      "id": "diphthong_əʊ",
      "label": "Sai nguyên âm đôi /əʊ/",
      "group": "E",
      "enabled": true
    },
    {
      "id": "diphthong_ɪə",
      "label": "Sai nguyên âm đôi /ɪə/",
      "group": "E",
      "enabled": true
    },
    {
      "id": "diphthong_eə",
      "label": "Sai nguyên âm đôi /eə/",
      "group": "E",
      "enabled": true
    },
    {
      "id": "diphthong_ʊə",
      "label": "Sai nguyên âm đôi /ʊə/",
      "group": "E",
      "enabled": true
    },
    {
      "id": "connected_speech",
      "label": "Sai nối âm",
      "group": "F",
      "enabled": true
    },
    {
      "id": "voicing",
      "label": "Sai hữu thanh/vô thanh",
      "group": "G",
      "enabled": true
    },
    {
      "id": "sound_length",
      "label": "Sai độ dài âm",
      "group": "G",
      "enabled": true
    },
    {
      "id": "nasality",
      "label": "Sai âm mũi",
      "group": "G",
      "enabled": true
    },
    {
      "id": "aspiration",
      "label": "Sai bật âm",
      "group": "G",
      "enabled": true
    },
    {
      "id": "word_stress",
      "label": "Sai word stress",
      "group": "H",
      "enabled": true
    },
    {
      "id": "sentence_stress",
      "label": "Sai sentence stress",
      "group": "H",
      "enabled": true
    },
    {
      "id": "rhythm",
      "label": "Sai rhythm",
      "group": "H",
      "enabled": true
    },
    {
      "id": "chunking",
      "label": "Sai chunking",
      "group": "H",
      "enabled": true
    },
    {
      "id": "intonation",
      "label": "Sai intonation",
      "group": "H",
      "enabled": true
    },
    {
      "id": "pausing",
      "label": "Sai pausing",
      "group": "H",
      "enabled": true
    }
  ],
  "mappings": [
    {
      "term": "think",
      "aliases": [],
      "issueIds": [
        "consonant_theta"
      ],
      "ruleIds": {
        "consonant_theta": [
          "consonant_theta"
        ]
      },
      "sentence": "I think we should discuss this together."
    },
    {
      "term": "this",
      "aliases": [],
      "issueIds": [
        "consonant_eth"
      ],
      "ruleIds": {
        "consonant_eth": [
          "consonant_eth"
        ]
      },
      "sentence": "This is a useful way to learn."
    },
    {
      "term": "very",
      "aliases": [],
      "issueIds": [
        "consonant_v"
      ],
      "ruleIds": {
        "consonant_v": [
          "consonant_v"
        ]
      },
      "sentence": "The lesson was very interesting."
    },
    {
      "term": "west",
      "aliases": [],
      "issueIds": [
        "consonant_w"
      ],
      "ruleIds": {
        "consonant_w": [
          "consonant_w"
        ]
      },
      "sentence": "Our town is west of the city."
    },
    {
      "term": "light",
      "aliases": [],
      "issueIds": [
        "consonant_l"
      ],
      "ruleIds": {
        "consonant_l": [
          "consonant_l"
        ]
      },
      "sentence": "The room has plenty of natural light."
    },
    {
      "term": "right",
      "aliases": [],
      "issueIds": [
        "consonant_r"
      ],
      "ruleIds": {
        "consonant_r": [
          "consonant_r"
        ]
      },
      "sentence": "I think this is the right choice."
    },
    {
      "term": "she",
      "aliases": [],
      "issueIds": [
        "consonant_sh"
      ],
      "ruleIds": {
        "consonant_sh": [
          "consonant_sh"
        ]
      },
      "sentence": "She enjoys learning new languages."
    },
    {
      "term": "measure",
      "aliases": [],
      "issueIds": [
        "consonant_zh"
      ],
      "ruleIds": {
        "consonant_zh": [
          "consonant_zh"
        ]
      },
      "sentence": "We need to measure the space carefully."
    },
    {
      "term": "chair",
      "aliases": [],
      "issueIds": [
        "consonant_ch"
      ],
      "ruleIds": {
        "consonant_ch": [
          "consonant_ch"
        ]
      },
      "sentence": "Please take a chair near the window."
    },
    {
      "term": "job",
      "aliases": [],
      "issueIds": [
        "consonant_dzh"
      ],
      "ruleIds": {
        "consonant_dzh": [
          "consonant_dzh"
        ]
      },
      "sentence": "My first job taught me a lot."
    },
    {
      "term": "ship",
      "aliases": [],
      "issueIds": [
        "vowel_ɪ"
      ],
      "ruleIds": {
        "vowel_ɪ": [
          "vowel_ɪ"
        ]
      },
      "sentence": "We watched a ship leave the harbour."
    },
    {
      "term": "sheep",
      "aliases": [],
      "issueIds": [
        "vowel_iː"
      ],
      "ruleIds": {
        "vowel_iː": [
          "vowel_iː"
        ]
      },
      "sentence": "There were several sheep in the field."
    },
    {
      "term": "cat",
      "aliases": [],
      "issueIds": [
        "vowel_æ",
        "final_t"
      ],
      "ruleIds": {
        "vowel_æ": [
          "vowel_æ"
        ],
        "final_t": [
          "final_t"
        ]
      },
      "sentence": "The cat was sleeping by the door."
    },
    {
      "term": "cut",
      "aliases": [],
      "issueIds": [
        "vowel_ʌ",
        "final_t"
      ],
      "ruleIds": {
        "vowel_ʌ": [
          "vowel_ʌ"
        ],
        "final_t": [
          "final_t"
        ]
      },
      "sentence": "We need to cut the paper into small pieces."
    },
    {
      "term": "about",
      "aliases": [],
      "issueIds": [
        "vowel_ə"
      ],
      "ruleIds": {
        "vowel_ə": [
          "vowel_ə"
        ]
      },
      "sentence": "Tell me about your hometown."
    },
    {
      "term": "face",
      "aliases": [],
      "issueIds": [
        "diphthong_eɪ"
      ],
      "ruleIds": {
        "diphthong_eɪ": [
          "diphthong_eɪ"
        ]
      },
      "sentence": "I recognised her face immediately."
    },
    {
      "term": "time",
      "aliases": [],
      "issueIds": [
        "diphthong_aɪ"
      ],
      "ruleIds": {
        "diphthong_aɪ": [
          "diphthong_aɪ"
        ]
      },
      "sentence": "I try to make time for exercise."
    },
    {
      "term": "go",
      "aliases": [],
      "issueIds": [
        "diphthong_əʊ"
      ],
      "ruleIds": {
        "diphthong_əʊ": [
          "diphthong_əʊ"
        ]
      },
      "sentence": "I usually go to the library after class."
    },
    {
      "term": "asks",
      "aliases": [],
      "issueIds": [
        "final_s",
        "cluster_sks"
      ],
      "ruleIds": {
        "final_s": [
          "final_s"
        ],
        "cluster_sks": [
          "cluster_sks"
        ]
      },
      "sentence": "She asks a question at the end of every lesson."
    },
    {
      "term": "worked",
      "aliases": [],
      "issueIds": [
        "final_t"
      ],
      "ruleIds": {
        "final_t": [
          "final_t"
        ]
      },
      "sentence": "I worked on this project last week."
    },
    {
      "term": "places",
      "aliases": [],
      "issueIds": [
        "final_z"
      ],
      "ruleIds": {
        "final_z": [
          "final_z",
          "plural_iz"
        ]
      },
      "sentence": "There are many interesting places to visit."
    },
    {
      "term": "play",
      "aliases": [],
      "issueIds": [
        "cluster_pl"
      ],
      "ruleIds": {
        "cluster_pl": [
          "cluster_pl"
        ]
      },
      "sentence": "We often play sports at the weekend."
    },
    {
      "term": "school",
      "aliases": [],
      "issueIds": [
        "cluster_sk"
      ],
      "ruleIds": {
        "cluster_sk": [
          "cluster_sk"
        ]
      },
      "sentence": "My school is close to my house."
    },
    {
      "term": "street",
      "aliases": [],
      "issueIds": [
        "cluster_str"
      ],
      "ruleIds": {
        "cluster_str": [
          "cluster_str"
        ]
      },
      "sentence": "The street is usually quiet in the evening."
    },
    {
      "term": "next",
      "aliases": [],
      "issueIds": [
        "cluster_kst"
      ],
      "ruleIds": {
        "cluster_kst": [
          "cluster_kst"
        ]
      },
      "sentence": "Our next lesson starts at nine."
    },
    {
      "term": "such as",
      "aliases": [],
      "issueIds": [
        "connected_speech"
      ],
      "ruleIds": {
        "connected_speech": [
          "connected_speech"
        ]
      },
      "sentence": "I enjoy outdoor activities such as cycling."
    },
    {
      "term": "pick it up",
      "aliases": [],
      "issueIds": [
        "connected_speech"
      ],
      "ruleIds": {
        "connected_speech": [
          "connected_speech"
        ]
      },
      "sentence": "Could you pick it up for me?"
    },
    {
      "term": "go out",
      "aliases": [],
      "issueIds": [
        "connected_speech"
      ],
      "ruleIds": {
        "connected_speech": [
          "connected_speech"
        ]
      },
      "sentence": "We sometimes go out after work."
    },
    {
      "term": "an apple",
      "aliases": [],
      "issueIds": [
        "connected_speech"
      ],
      "ruleIds": {
        "connected_speech": [
          "connected_speech"
        ]
      },
      "sentence": "I usually have an apple for breakfast."
    },
    {
      "term": "stress",
      "aliases": [],
      "issueIds": [
        "word_stress",
        "sentence_stress"
      ],
      "ruleIds": {
        "word_stress": [
          "word_stress"
        ],
        "sentence_stress": [
          "sentence_stress"
        ]
      },
      "sentence": ""
    },
    {
      "term": "rhythm",
      "aliases": [
        "rythm"
      ],
      "issueIds": [
        "rhythm",
        "chunking"
      ],
      "ruleIds": {
        "rhythm": [
          "rhythm"
        ],
        "chunking": [
          "chunking"
        ]
      },
      "sentence": ""
    },
    {
      "term": "intonation",
      "aliases": [],
      "issueIds": [
        "intonation"
      ],
      "ruleIds": {
        "intonation": [
          "intonation"
        ]
      },
      "sentence": ""
    },
    {
      "term": "pausing",
      "aliases": [],
      "issueIds": [
        "pausing"
      ],
      "ruleIds": {
        "pausing": [
          "pausing"
        ]
      },
      "sentence": ""
    },
    {
      "term": "culture",
      "aliases": [],
      "issueIds": [
        "vowel_ʌ",
        "vowel_ə",
        "consonant_ch"
      ],
      "ruleIds": {
        "vowel_ʌ": [
          "vowel_ʌ"
        ],
        "vowel_ə": [
          "vowel_ə"
        ],
        "consonant_ch": [
          "consonant_ch"
        ]
      },
      "sentence": "Learning a language helps us understand another culture."
    },
    {
      "term": "advantages",
      "aliases": [],
      "issueIds": [
        "final_z"
      ],
      "ruleIds": {
        "final_z": [
          "final_z",
          "plural_iz"
        ]
      },
      "sentence": "There are several advantages to learning a foreign language."
    }
  ]
};


// ===== Integrated Pronunciation.gs =====
/* Additive extension for the EXISTING Apps Script project; not a replacement doPost.
 * Host contracts: whoIs_, requireTeacher_, findStudent_, statesFor_, ss_, toWeek_, ApiError.
 * Dispatch hook is documented in docs/pronunciation-backend.md. No existing Sheet is modified.
 * The token is always checked by the original backend. Client-provided roles/IDs are never trusted. */
function pronunciationActions_() {
  return {
    getPronunciationState: pnGetState_, savePronunciationState: pnSaveState_,
    getPronunciationPractice: pnGetPractice_, recordPronunciationRetest: pnRetest_
  };
}
const PN_HEADERS = {
  'Pronunciation Sessions': ['Student ID', 'Week', 'Revision', 'Confirmed JSON', 'Request ID', 'Updated At'],
  'Pronunciation Retests': ['Attempt ID', 'Student ID', 'Source Week', 'Test Week', 'Term', 'Issue ID', 'Result', 'Tested At']
};
function pnSheet_(name, create) {
  const book = ss_(); let sh = book.getSheetByName(name);
  if (!sh && create) {
    sh = book.insertSheet(name);
    sh.getRange(1, 1, 1, PN_HEADERS[name].length).setValues([PN_HEADERS[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  if (sh) {
    const actual = sh.getRange(1, 1, 1, PN_HEADERS[name].length).getValues()[0];
    if (actual.some((h, i) => h !== PN_HEADERS[name][i])) throw new ApiError('PN_SCHEMA', 'Pronunciation sheet headers do not match. No data was changed.');
  }
  return sh;
}
function pnRows_(name) {
  const sh = pnSheet_(name, false); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, PN_HEADERS[name].length).getValues().map((row, i) => {
    const out = { _row: i + 2 }; PN_HEADERS[name].forEach((h, j) => out[h] = row[j]); return out;
  });
}
function pnWrite_(name, row, data) {
  const sh = pnSheet_(name, true), headers = PN_HEADERS[name];
  const range = sh.getRange(row || sh.getLastRow() + 1, 1, 1, headers.length);
  range.setNumberFormats([headers.map(() => '@')]);
  range.setValues([headers.map(h => data[h] === undefined ? '' : data[h])]);
}
function pnLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new ApiError('BUSY', 'Please retry. Another change is being saved.');
  try { return fn(); } finally { lock.releaseLock(); }
}
function pnStudent_(req, teacherOnly) {
  if (teacherOnly) { requireTeacher_(req.token); return findStudent_(String(req.studentId || '')).id; }
  const who = whoIs_(req.token);
  return who.role === 'student' ? who.student.id : findStudent_(String(req.studentId || '')).id;
}
function pnWeek_(sid, value) {
  const week = toWeek_(value), state = statesFor_(sid)[week - 1];
  if (!state || !state.unlocked) throw new ApiError('LOCKED', 'Mock test is not unlocked.');
  return week;
}
function pnRecord_(sid, week) {
  const rows = pnRows_('Pronunciation Sessions').filter(r => r['Student ID'] === sid && Number(r.Week) === week);
  if (rows.length > 1) throw new ApiError('PN_SCHEMA', 'Duplicate pronunciation session. No data was changed.');
  return rows[0] || null;
}
function pnConfirmed_(row) {
  if (!row) return [];
  try { return pnValidate_(JSON.parse(String(row['Confirmed JSON'] || '[]'))); }
  catch (e) { throw new ApiError('PN_SCHEMA', 'Stored pronunciation data cannot be read. No data was changed.'); }
}
function pnValidate_(list) {
  if (!Array.isArray(list) || list.length > 150) throw new ApiError('VALIDATION', 'Invalid pronunciation evidence.');
  const out = [], seen = {};
  list.forEach(e => {
    if (!e || typeof e.term !== 'string' || typeof e.issueId !== 'string') throw new ApiError('VALIDATION', 'Invalid pronunciation evidence.');
    const term = e.term.toLowerCase().trim(), m = PN_DATA.mappings.find(x => x.term === term), issue = PN_DATA.catalog.find(x => x.id === e.issueId && x.enabled);
    if (!m || !issue || m.issueIds.indexOf(e.issueId) === -1) throw new ApiError('VALIDATION', 'Unknown term/issue mapping.');
    const key = term + '::' + e.issueId;
    if (!seen[key]) { seen[key] = true; out.push({ term: term, issueId: e.issueId }); }
  });
  return out;
}
function pnGetState_(req) {
  const sid = pnStudent_(req, true), week = pnWeek_(sid, req.week), row = pnRecord_(sid, week);
  const prior = pnEvidence_(sid, w => w < week), history = pnHistory_(sid);
  const retest = prior.map(e => {
    const attempts = history.filter(x => x.sourceWeek === e.sourceWeek && x.term === e.term && x.issueId === e.issueId);
    const last = attempts.length ? attempts[attempts.length - 1] : null;
    return Object.assign({}, e, { lastResult: last ? last.result : null });
  }).filter(e => e.lastResult !== 'passed').sort((a, b) => Number(b.lastResult === 'not_yet') - Number(a.lastResult === 'not_yet') || b.sourceWeek - a.sourceWeek).slice(0, 10);
  return { protocolVersion: 1, revision: row ? Number(row.Revision) : 0, confirmed: pnConfirmed_(row), retest: retest, history: history };
}
function pnRequestId_(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{8,90}$/.test(id)) throw new ApiError('VALIDATION', 'Invalid request ID.');
  return id;
}
function pnSaveState_(req) {
  const sid = pnStudent_(req, true), week = pnWeek_(sid, req.week), requestId = pnRequestId_(req.requestId), confirmed = pnValidate_(req.confirmed);
  if (!Number.isInteger(req.expectedRevision) || req.expectedRevision < 0) throw new ApiError('VALIDATION', 'Expected revision is required.');
  return pnLock_(() => {
    const row = pnRecord_(sid, week), rev = row ? Number(row.Revision) : 0, json = JSON.stringify(confirmed);
    if (row && row['Request ID'] === requestId) {
      if (String(row['Confirmed JSON']) !== json) throw new ApiError('CONFLICT', 'Request ID was reused with different evidence.');
      return { protocolVersion: 1, revision: rev, confirmed: confirmed };
    }
    if (req.expectedRevision !== rev) throw new ApiError('CONFLICT', 'Pronunciation data changed in another tab. Reload before saving; the local draft is still available.');
    pnWrite_('Pronunciation Sessions', row && row._row, { 'Student ID': sid, Week: week, Revision: rev + 1, 'Confirmed JSON': json, 'Request ID': requestId, 'Updated At': new Date().toISOString() });
    return { protocolVersion: 1, revision: rev + 1, confirmed: confirmed };
  });
}
function pnEvidence_(sid, predicate) {
  return pnRows_('Pronunciation Sessions').filter(r => r['Student ID'] === sid && predicate(Number(r.Week))).flatMap(r => pnConfirmed_(r).map(e => {
    const m = PN_DATA.mappings.find(x => x.term === e.term);
    return { term: e.term, issueId: e.issueId, sourceWeek: Number(r.Week), sentence: m.sentence || '', ruleIds: m.ruleIds[e.issueId] || [] };
  }));
}
function pnHistory_(sid) {
  return pnRows_('Pronunciation Retests').filter(r => r['Student ID'] === sid).map(r => ({ attemptId: String(r['Attempt ID']), sourceWeek: Number(r['Source Week']), testWeek: Number(r['Test Week']), term: String(r.Term), issueId: String(r['Issue ID']), result: String(r.Result), testedAt: String(r['Tested At']) }));
}
function pnGetPractice_(req) {
  const sid = pnStudent_(req, false), completed = statesFor_(sid).filter(w => w.state === 'completed').map(w => w.week);
  return { protocolVersion: 1, evidence: pnEvidence_(sid, w => completed.indexOf(w) !== -1), history: pnHistory_(sid).filter(x => completed.indexOf(x.sourceWeek) !== -1) };
}
function pnRetest_(req) {
  const sid = pnStudent_(req, true), testWeek = pnWeek_(sid, req.testWeek), sourceWeek = toWeek_(req.sourceWeek), attemptId = pnRequestId_(req.attemptId);
  if (sourceWeek >= testWeek || ['passed', 'not_yet'].indexOf(req.result) === -1) throw new ApiError('VALIDATION', 'Retests require a later mock week and a teacher result.');
  const entry = pnValidate_([{ term: req.term, issueId: req.issueId }])[0];
  if (!pnConfirmed_(pnRecord_(sid, sourceWeek)).some(e => e.term === entry.term && e.issueId === entry.issueId)) throw new ApiError('VALIDATION', 'Only confirmed previous errors can be retested.');
  return pnLock_(() => {
    const old = pnRows_('Pronunciation Retests').find(r => r['Attempt ID'] === attemptId);
    if (old) {
      if (old['Student ID'] !== sid || Number(old['Source Week']) !== sourceWeek || Number(old['Test Week']) !== testWeek || old.Term !== entry.term || old['Issue ID'] !== entry.issueId || old.Result !== req.result) throw new ApiError('CONFLICT', 'Retest request ID was reused.');
      return { attemptId: attemptId, result: req.result };
    }
    pnWrite_('Pronunciation Retests', null, { 'Attempt ID': attemptId, 'Student ID': sid, 'Source Week': sourceWeek, 'Test Week': testWeek, Term: entry.term, 'Issue ID': entry.issueId, Result: req.result, 'Tested At': new Date().toISOString() });
    return { attemptId: attemptId, result: req.result };
  });
}


// ===== Speaking Intensive (v3.0) =====
/* Additive extension, same pattern as Pronunciation: own sheets (created on first write), own actions, no existing sheet or
 * action is changed. Module CONTENT lives in the frontend (data/intensive/*.js); this server stores only who was assigned what,
 * learning progress, the 5 recordings of each submission (as private files in the owner's Google Drive) and the teacher's feedback.
 *  Sheets : Intensive Assignments · Intensive State · Intensive Submissions · Intensive Recordings · Intensive Feedback
 *  Drive  : folder "Level Up Speaking Intensive - Recordings" (id kept in Script property INTENSIVE_FOLDER_ID)
 *  Run intensiveSetup() once from the editor after pasting this code (creates the sheets + folder and asks for Drive permission). */
const IN_HEADERS = {
  'Intensive Assignments': ['Student ID', 'Module ID', 'Active', 'Assigned At', 'Updated At'],
  'Intensive State': ['Student ID', 'Key', 'Value', 'Updated At'],
  'Intensive Submissions': ['Submission ID', 'Student ID', 'Module ID', 'Teacher Assigned', 'Status', 'Questions JSON', 'Created At', 'Submitted At',
    'Reviewed At', 'Student Seen At', 'Updated At'],
  'Intensive Recordings': ['Submission ID', 'Slot', 'File ID', 'Mime', 'Bytes', 'Seconds', 'Uploaded At'],
  'Intensive Feedback': ['Submission ID', 'Student ID', 'Module ID', 'Status', 'Feedback JSON', 'Focus 1', 'Focus 1 Note', 'Focus 2', 'Focus 2 Note',
    'Updated At', 'Completed At']
};
const IN = {
  ASSIGN: 'Intensive Assignments', STATE: 'Intensive State', SUBS: 'Intensive Submissions', RECS: 'Intensive Recordings', FB: 'Intensive Feedback',
  MODULE_RE: /^[A-Z][A-Z0-9]{1,7}$/, SLOTS: ['p1a', 'p1b', 'p2', 'p3a', 'p3b'],
  COMPETENCIES: ['direct_responding', 'idea_selection', 'idea_development', 'logical_sequencing', 'response_control', 'spontaneous_retrieval'],
  STATE_KEY_RE: /^(orientation|progress:[A-Z][A-Z0-9]{1,7}|focus:[A-Z][A-Z0-9]{1,7})$/,
  MAX_STATE: 30000, MAX_AUDIO_B64: 14000000, MAX_UPLOAD_BODY: 14100000, MAX_TEXT: 4000, MAX_FOCUS_NOTE: 600, MAX_Q: 400, MAX_SECONDS: 400
};
function intensiveActions_() {
  return {
    intensiveState: inState_, intensiveSaveState: inSaveState_, intensiveStartSubmission: inStartSubmission_,
    intensiveUploadRecording: inUpload_, intensiveGetRecording: inGetRecording_, intensiveSubmit: inSubmit_, intensiveGetFeedback: inGetFeedback_,
    intensiveTeacherOverview: inTeacherOverview_, intensiveAssign: inAssign_, intensiveGetReview: inGetReview_, intensiveSaveFeedback: inSaveFeedback_
  };
}

/* ---- sheet + drive helpers ---- */
function inSheet_(name, create) {
  const book = ss_(); let sh = book.getSheetByName(name);
  if (!sh && create) {
    sh = book.insertSheet(name);
    sh.getRange(1, 1, 1, IN_HEADERS[name].length).setValues([IN_HEADERS[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  if (sh) {
    const actual = sh.getRange(1, 1, 1, IN_HEADERS[name].length).getValues()[0];
    if (actual.some((h, i) => h !== IN_HEADERS[name][i])) throw new ApiError('IN_SCHEMA', 'Speaking Intensive sheet headers do not match. No data was changed.');
  }
  return sh;
}
function inRows_(name) {
  const sh = inSheet_(name, false); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, IN_HEADERS[name].length).getValues().map((row, i) => {
    const o = { _row: i + 2 }; IN_HEADERS[name].forEach((h, j) => { o[h] = norm_(row[j]); }); return o;
  }).filter(o => String(o[IN_HEADERS[name][0]]).trim() !== '');
}
function inWrite_(name, row, data) {
  const sh = inSheet_(name, true), headers = IN_HEADERS[name];
  const range = sh.getRange(row || sh.getLastRow() + 1, 1, 1, headers.length);
  range.setNumberFormats([headers.map(() => '@')]);                     // text only: a note starting with "=" is never a formula
  range.setValues([headers.map(h => (data[h] === undefined || data[h] === null) ? '' : String(data[h]))]);
}
function inFolder_() {
  const p = props_(); let id = p.getProperty('INTENSIVE_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* folder deleted: make a new one */ } }
  const f = DriveApp.createFolder('Level Up Speaking Intensive - Recordings');
  p.setProperty('INTENSIVE_FOLDER_ID', f.getId());
  return f;
}
/** Run once from the Apps Script editor: creates the 5 sheets and the Drive folder (grants Drive permission). Never deletes data. */
function intensiveSetup() {
  Object.keys(IN_HEADERS).forEach(n => inSheet_(n, true));
  const f = inFolder_();
  Logger.log('Speaking Intensive ready. Recordings folder: ' + f.getUrl());
}
function inJson_(s, fallback) { try { return s ? JSON.parse(String(s)) : fallback; } catch (e) { return fallback; } }
function inModule_(v) {
  const id = String(v || '').trim().toUpperCase();
  if (!IN.MODULE_RE.test(id)) throw new ApiError('VALIDATION', 'Invalid module ID.');
  return id;
}
/** Student token -> own id. Teacher token + studentId -> that student (read-only preview). */
function inWho_(req) {
  const who = whoIs_(req.token);
  if (who.role === 'student') return { role: 'student', sid: who.student.id, name: who.student.name };
  const st = findStudent_(String(req.studentId || ''));
  return { role: 'teacher', sid: st.id, name: st.name };
}
function inActiveAssign_(sid) {
  return inRows_(IN.ASSIGN).filter(r => r['Student ID'] === sid && truthy_(r.Active))
    .map(r => ({ moduleId: String(r['Module ID']), assignedAt: r['Assigned At'] }))
    .sort((a, b) => String(a.assignedAt).localeCompare(String(b.assignedAt)));
}
function inRecMap_(subId, recs) {
  const out = {}; (recs || inRows_(IN.RECS)).filter(r => r['Submission ID'] === subId).forEach(r => {
    out[r.Slot] = { slot: String(r.Slot), mime: String(r.Mime), bytes: Number(r.Bytes) || 0, seconds: r.Seconds === '' ? null : Number(r.Seconds), uploadedAt: r['Uploaded At'] };
  });
  return out;
}
function inSubOut_(r, recs) {
  const rec = inRecMap_(r['Submission ID'], recs);
  return { id: String(r['Submission ID']), studentId: String(r['Student ID']), moduleId: String(r['Module ID']), assigned: truthy_(r['Teacher Assigned']),
    status: String(r.Status), questions: inJson_(r['Questions JSON'], {}), recordings: rec, slotsDone: IN.SLOTS.filter(s => !!rec[s]),
    createdAt: r['Created At'], submittedAt: r['Submitted At'], reviewedAt: r['Reviewed At'], seenAt: r['Student Seen At'] };
}
function inFbOut_(r) {
  if (!r) return null;
  const d = inJson_(r['Feedback JSON'], {});
  return { status: String(r.Status), criteria: d.criteria || {}, competencies: d.competencies || {}, focus: Array.isArray(d.focus) ? d.focus : [],
    general: String(d.general || ''), updatedAt: r['Updated At'], completedAt: r['Completed At'] };
}
/** Most recent COMPLETED feedback of a student (the source of the Personal Focus), optionally before a given submission. */
function inLatestFeedback_(sid, subs, fbs, exceptId) {
  const done = fbs.filter(f => f['Student ID'] === sid && f.Status === 'completed' && f['Submission ID'] !== exceptId)
    .sort((a, b) => String(b['Completed At']).localeCompare(String(a['Completed At'])));
  if (!done.length) return null;
  const f = done[0], s = subs.find(x => x['Submission ID'] === f['Submission ID']), o = inFbOut_(f);
  return { submissionId: String(f['Submission ID']), moduleId: String(f['Module ID']), completedAt: f['Completed At'], focus: o.focus,
    reviewedAt: s ? s['Reviewed At'] : f['Completed At'] };
}
function inOwnSub_(sid, subId) {
  const r = inRows_(IN.SUBS).find(x => x['Submission ID'] === String(subId || ''));
  if (!r || r['Student ID'] !== sid) throw new ApiError('NOT_FOUND', 'Submission not found.');
  return r;
}
function inText_(v, max, field) { return str_(v, max, field); }

/* ---- student (or teacher preview) ---- */
function inState_(req) {
  const w = inWho_(req), sid = w.sid;
  const subs = inRows_(IN.SUBS), fbs = inRows_(IN.FB), recs = inRows_(IN.RECS);
  const state = {}; inRows_(IN.STATE).filter(r => r['Student ID'] === sid).forEach(r => { state[r.Key] = String(r.Value); });
  const mine = subs.filter(r => r['Student ID'] === sid).map(r => inSubOut_(r, recs));
  return { name: w.name, role: w.role, assignments: inActiveAssign_(sid), state: state, submissions: mine,
    latestFeedback: inLatestFeedback_(sid, subs, fbs, null), unseen: mine.filter(s => s.status === 'reviewed' && !s.seenAt).length, serverTime: nowIso_() };
}
function inSaveState_(req) {
  const st = requireStudent_(req.token);                                  // the teacher preview never writes
  const key = String(req.key || '');
  if (!IN.STATE_KEY_RE.test(key)) throw new ApiError('VALIDATION', 'Invalid state key.');
  const value = typeof req.value === 'string' ? req.value : JSON.stringify(req.value === undefined ? null : req.value);
  if (value.length > IN.MAX_STATE) throw new ApiError('VALIDATION', 'Saved progress is too large.');
  return withLock_(() => {
    const cur = inRows_(IN.STATE).find(r => r['Student ID'] === st.id && r.Key === key), now = nowIso_();
    inWrite_(IN.STATE, cur && cur._row, { 'Student ID': st.id, Key: key, Value: value, 'Updated At': now });
    return { key: key, updatedAt: now };
  });
}
function inPick_(list, n) {
  const idx = list.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
  return idx.slice(0, n).sort((a, b) => a - b);
}
function inQList_(v, field) {
  if (!Array.isArray(v) || v.length < 2 || v.length > 12) throw new ApiError('VALIDATION', field + ' needs 2 to 12 questions.');
  return v.map(q => { const s = inText_(q, IN.MAX_Q, field); if (!s) throw new ApiError('VALIDATION', 'Empty question.'); return s; });
}
/** Opens the student's submission for a module. The random questions are chosen ONCE, here, and stored - a refresh never changes them. */
function inStartSubmission_(req) {
  const st = requireStudent_(req.token), moduleId = inModule_(req.moduleId), q = req.questions || {};
  const p1 = inQList_(q.part1, 'Part 1'), p3 = inQList_(q.part3, 'Part 3');
  const p2 = q.part2 || {};
  const cue = inText_(p2.cue, IN.MAX_Q, 'Part 2'); if (!cue) throw new ApiError('VALIDATION', 'Part 2 cue card is required.');
  const bullets = (Array.isArray(p2.bullets) ? p2.bullets : []).slice(0, 6).map(b => inText_(b, IN.MAX_Q, 'Part 2'));
  return withLock_(() => {
    const cur = inRows_(IN.SUBS).find(r => r['Student ID'] === st.id && r['Module ID'] === moduleId);
    if (cur) return { submission: inSubOut_(cur) };
    const a = inPick_(p1, 2), b = inPick_(p3, 2), now = nowIso_();
    const questions = { p1a: { part: 'part1', index: a[0], text: p1[a[0]] }, p1b: { part: 'part1', index: a[1], text: p1[a[1]] },
      p2: { part: 'part2', index: 0, text: cue, bullets: bullets },
      p3a: { part: 'part3', index: b[0], text: p3[b[0]] }, p3b: { part: 'part3', index: b[1], text: p3[b[1]] } };
    const assigned = inActiveAssign_(st.id).some(x => x.moduleId === moduleId);
    const row = { 'Submission ID': 'IS-' + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toUpperCase(), 'Student ID': st.id, 'Module ID': moduleId,
      'Teacher Assigned': assigned, Status: 'draft', 'Questions JSON': JSON.stringify(questions), 'Created At': now, 'Updated At': now };
    inWrite_(IN.SUBS, null, row);
    return { submission: inSubOut_(row, []) };
  });
}
function inUpload_(req) {
  const st = requireStudent_(req.token), slot = String(req.slot || '');
  if (IN.SLOTS.indexOf(slot) === -1) throw new ApiError('VALIDATION', 'Unknown recording slot.');
  const mime = String(req.mime || '').toLowerCase().split(';')[0].trim();
  if (!/^audio\/[a-z0-9.+-]{1,40}$/.test(mime) && mime !== 'video/webm' && mime !== 'video/mp4') throw new ApiError('VALIDATION', 'Please upload an audio file.');
  const b64 = String(req.data || '');
  if (!b64 || b64.length > IN.MAX_AUDIO_B64 || !/^[A-Za-z0-9+/=]+$/.test(b64)) throw new ApiError('VALIDATION', 'The recording is empty or larger than 10 MB.');
  const secs = req.seconds === undefined || req.seconds === null || req.seconds === '' ? '' : Math.max(0, Math.min(IN.MAX_SECONDS, Math.round(Number(req.seconds) || 0)));
  const sub = inOwnSub_(st.id, req.submissionId);
  if (sub.Status !== 'draft') throw new ApiError('CONFLICT', 'This submission has already been sent to the teacher.');
  const bytes = Utilities.base64Decode(b64);
  const ext = (mime.split('/')[1] || 'audio').replace('mpeg', 'mp3').replace('x-m4a', 'm4a').replace(/[^a-z0-9]/g, '');
  const name = [st.id, sub['Module ID'], slot, Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd-HHmmss')].join('_') + '.' + ext;
  const file = inFolder_().createFile(Utilities.newBlob(bytes, mime, name));
  return withLock_(() => {
    const cur = inRows_(IN.RECS).find(r => r['Submission ID'] === sub['Submission ID'] && r.Slot === slot), now = nowIso_();
    if (cur && cur['File ID']) { try { DriveApp.getFileById(String(cur['File ID'])).setTrashed(true); } catch (e) { /* already gone */ } }   // re-record: old file goes to Drive trash
    inWrite_(IN.RECS, cur && cur._row, { 'Submission ID': sub['Submission ID'], Slot: slot, 'File ID': file.getId(), Mime: mime, Bytes: bytes.length, Seconds: secs, 'Uploaded At': now });
    inWrite_(IN.SUBS, sub._row, Object.assign({}, sub, { 'Updated At': now }));
    return { submission: inSubOut_(inOwnSub_(st.id, sub['Submission ID'])) };
  });
}
function inGetRecording_(req) {
  const who = whoIs_(req.token), slot = String(req.slot || '');
  const sub = inRows_(IN.SUBS).find(x => x['Submission ID'] === String(req.submissionId || ''));
  if (!sub || (who.role === 'student' && sub['Student ID'] !== who.student.id)) throw new ApiError('NOT_FOUND', 'Recording not found.');
  const rec = inRows_(IN.RECS).find(r => r['Submission ID'] === sub['Submission ID'] && r.Slot === slot);
  if (!rec) throw new ApiError('NOT_FOUND', 'Recording not found.');
  const blob = DriveApp.getFileById(String(rec['File ID'])).getBlob();
  return { slot: slot, mime: String(rec.Mime), data: Utilities.base64Encode(blob.getBytes()) };
}
function inSubmit_(req) {
  const st = requireStudent_(req.token);
  return withLock_(() => {
    const sub = inOwnSub_(st.id, req.submissionId);
    if (sub.Status !== 'draft') throw new ApiError('CONFLICT', 'This submission has already been sent.');
    const rec = inRecMap_(sub['Submission ID']), missing = IN.SLOTS.filter(s => !rec[s]);
    if (missing.length) throw new ApiError('VALIDATION', 'Please record all 5 answers before submitting.', { missing: missing });
    const now = nowIso_();
    const assigned = truthy_(sub['Teacher Assigned']) || inActiveAssign_(st.id).some(x => x.moduleId === sub['Module ID']);
    inWrite_(IN.SUBS, sub._row, Object.assign({}, sub, { Status: 'submitted', 'Teacher Assigned': assigned, 'Submitted At': now, 'Updated At': now }));
    return { submission: inSubOut_(inOwnSub_(st.id, sub['Submission ID'])) };
  });
}
/** Student: own REVIEWED submission only (first read marks it seen). Teacher: any submission. */
function inGetFeedback_(req) {
  const who = whoIs_(req.token);
  const sub = inRows_(IN.SUBS).find(x => x['Submission ID'] === String(req.submissionId || ''));
  if (!sub || (who.role === 'student' && (sub['Student ID'] !== who.student.id || sub.Status !== 'reviewed'))) throw new ApiError('NOT_FOUND', 'Feedback not found.');
  const fb = inRows_(IN.FB).find(f => f['Submission ID'] === sub['Submission ID']);
  if (who.role === 'student' && !sub['Student Seen At']) {
    withLock_(() => { const cur = inOwnSub_(who.student.id, sub['Submission ID']); if (!cur['Student Seen At']) inWrite_(IN.SUBS, cur._row, Object.assign({}, cur, { 'Student Seen At': nowIso_() })); });
  }
  const out = inFbOut_(fb);
  return { submission: inSubOut_(sub), feedback: who.role === 'student' && (!out || out.status !== 'completed') ? null : out };
}

/* ---- teacher ---- */
function inTeacherOverview_(req) {
  requireTeacher_(req.token);
  const students = readTable_(SHEETS.STUDENTS).map(mapStudent_).filter(s => s.active).sort((a, b) => a.id.localeCompare(b.id));
  const assigns = inRows_(IN.ASSIGN), subs = inRows_(IN.SUBS), fbs = inRows_(IN.FB), recs = inRows_(IN.RECS);
  const stateRows = inRows_(IN.STATE).filter(r => r.Key.indexOf('progress:') === 0);
  const list = students.map(s => {
    const prog = {}; stateRows.filter(r => r['Student ID'] === s.id).forEach(r => { prog[r.Key.slice(9)] = { updatedAt: r['Updated At'], pct: Number((inJson_(r.Value, {}) || {}).pct) || 0 }; });
    return { id: s.id, name: s.name,
      assignments: assigns.filter(r => r['Student ID'] === s.id && truthy_(r.Active)).map(r => ({ moduleId: String(r['Module ID']), assignedAt: r['Assigned At'] }))
        .sort((a, b) => String(a.assignedAt).localeCompare(String(b.assignedAt))),
      submissions: subs.filter(r => r['Student ID'] === s.id).map(r => { const o = inSubOut_(r, recs); delete o.questions; return o; }),
      progress: prog, latestFeedback: inLatestFeedback_(s.id, subs, fbs, null) };
  });
  const names = {}; students.forEach(s => { names[s.id] = s.name; });
  const queue = subs.filter(r => r.Status === 'submitted' && names[r['Student ID']] !== undefined)
    .sort((a, b) => String(a['Submitted At']).localeCompare(String(b['Submitted At'])))
    .map(r => ({ id: String(r['Submission ID']), studentId: String(r['Student ID']), name: names[r['Student ID']], moduleId: String(r['Module ID']),
      assigned: truthy_(r['Teacher Assigned']), submittedAt: r['Submitted At'], draft: fbs.some(f => f['Submission ID'] === r['Submission ID']) }));
  return { students: list, queue: queue.filter(q => q.assigned), optionalQueue: queue.filter(q => !q.assigned), serverTime: nowIso_() };
}
function inAssign_(req) {
  requireTeacher_(req.token);
  const st = findStudent_(String(req.studentId || '')), moduleId = inModule_(req.moduleId), on = req.on !== false;
  if (!st.active) throw new ApiError('FORBIDDEN', 'This student is inactive.');
  return withLock_(() => {
    const cur = inRows_(IN.ASSIGN).find(r => r['Student ID'] === st.id && r['Module ID'] === moduleId), now = nowIso_();
    if (on && !(cur && truthy_(cur.Active))) inWrite_(IN.ASSIGN, cur && cur._row, { 'Student ID': st.id, 'Module ID': moduleId, Active: true, 'Assigned At': now, 'Updated At': now });
    if (!on && cur && truthy_(cur.Active)) inWrite_(IN.ASSIGN, cur._row, Object.assign({}, cur, { Active: false, 'Updated At': now }));
    // A draft started as self-practice becomes part of the assigned task.
    const sub = inRows_(IN.SUBS).find(r => r['Student ID'] === st.id && r['Module ID'] === moduleId);
    if (on && sub && sub.Status === 'draft' && !truthy_(sub['Teacher Assigned'])) inWrite_(IN.SUBS, sub._row, Object.assign({}, sub, { 'Teacher Assigned': true, 'Updated At': now }));
    return { assignments: inActiveAssign_(st.id) };
  });
}
function inGetReview_(req) {
  requireTeacher_(req.token);
  const subs = inRows_(IN.SUBS), sub = subs.find(x => x['Submission ID'] === String(req.submissionId || ''));
  if (!sub) throw new ApiError('NOT_FOUND', 'Submission not found.');
  const st = findStudent_(sub['Student ID']), fbs = inRows_(IN.FB);
  const own = fbs.find(f => f['Submission ID'] === sub['Submission ID']);
  const cutoff = own && own.Status === 'completed' ? String(own['Completed At']) : null;          // Monitor: the focus given BEFORE this one
  const prev = inLatestFeedback_(st.id, subs, cutoff ? fbs.filter(f => String(f['Completed At']) < cutoff) : fbs, sub['Submission ID']);
  return { student: { id: st.id, name: st.name }, submission: inSubOut_(sub), feedback: inFbOut_(own), previous: prev };
}
function inParseFeedback_(data) {
  data = data || {};
  const out = { criteria: {}, competencies: {}, focus: [], general: inText_(data.general, IN.MAX_TEXT, 'General note') };
  CRITERIA.forEach(c => {
    const x = (data.criteria && data.criteria[c.id]) || {};
    const issues = Array.isArray(x.issues) ? x.issues : [];
    issues.forEach(id => { if (c.issues.indexOf(id) === -1) throw new ApiError('VALIDATION', 'Unknown issue "' + id + '".'); });
    const band = x.band === undefined || x.band === null || x.band === '' ? null : x.band;
    if (band !== null && !isValidBand_(band)) throw new ApiError('VALIDATION', 'Band must be a whole number from 1 to 9.');
    out.criteria[c.id] = { positive: inText_(x.positive, IN.MAX_TEXT, 'Strengths'), improvement: inText_(x.improvement, IN.MAX_TEXT, 'Improvements'),
      issues: c.issues.filter(id => issues.indexOf(id) !== -1), band: band };
  });
  const comp = data.competencies || {};
  Object.keys(comp).forEach(k => {
    if (IN.COMPETENCIES.indexOf(k) === -1) throw new ApiError('VALIDATION', 'Unknown competency.');
    if (['strength', 'improve', ''].indexOf(comp[k]) === -1) throw new ApiError('VALIDATION', 'Invalid competency mark.');
    if (comp[k]) out.competencies[k] = comp[k];
  });
  const focus = Array.isArray(data.focus) ? data.focus : [];
  if (focus.length > 2) throw new ApiError('VALIDATION', 'Choose at most 2 Personal Focus competencies.');
  focus.forEach(f => {
    const id = String((f && f.competency) || '');
    if (IN.COMPETENCIES.indexOf(id) === -1) throw new ApiError('VALIDATION', 'Unknown competency.');
    if (out.focus.some(x => x.competency === id)) throw new ApiError('VALIDATION', 'The same competency was chosen twice.');
    out.focus.push({ competency: id, note: inText_(f.note, IN.MAX_FOCUS_NOTE, 'Personal Focus') });
  });
  return out;
}
function inSaveFeedback_(req) {
  requireTeacher_(req.token);
  const v = inParseFeedback_(req.data), complete = req.complete === true;
  if (complete && v.focus.some(f => !f.note)) throw new ApiError('VALIDATION', 'Please write a short instruction for each Personal Focus.');
  return withLock_(() => {
    const sub = inRows_(IN.SUBS).find(x => x['Submission ID'] === String(req.submissionId || ''));
    if (!sub) throw new ApiError('NOT_FOUND', 'Submission not found.');
    if (sub.Status === 'draft') throw new ApiError('CONFLICT', 'The student has not submitted this module yet.');
    const cur = inRows_(IN.FB).find(f => f['Submission ID'] === sub['Submission ID']), now = nowIso_();
    const wasDone = !!cur && cur.Status === 'completed', done = complete || wasDone;
    inWrite_(IN.FB, cur && cur._row, { 'Submission ID': sub['Submission ID'], 'Student ID': sub['Student ID'], 'Module ID': sub['Module ID'],
      Status: done ? 'completed' : 'draft', 'Feedback JSON': JSON.stringify(v),
      'Focus 1': v.focus[0] ? v.focus[0].competency : '', 'Focus 1 Note': v.focus[0] ? v.focus[0].note : '',
      'Focus 2': v.focus[1] ? v.focus[1].competency : '', 'Focus 2 Note': v.focus[1] ? v.focus[1].note : '',
      'Updated At': now, 'Completed At': wasDone ? cur['Completed At'] : (complete ? now : '') });
    if (complete && sub.Status !== 'reviewed') inWrite_(IN.SUBS, sub._row, Object.assign({}, sub, { Status: 'reviewed', 'Reviewed At': now, 'Updated At': now }));
    const fresh = inRows_(IN.SUBS).find(x => x['Submission ID'] === sub['Submission ID']);
    return { submission: inSubOut_(fresh), feedback: inFbOut_(inRows_(IN.FB).find(f => f['Submission ID'] === sub['Submission ID'])) };
  });
}

  return { doPost: doPost, HEADERS: HEADERS, NUMBER_FORMATS: NUMBER_FORMATS };
};
