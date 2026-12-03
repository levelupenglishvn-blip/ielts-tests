# v2.9 — Marking & Feedback screen redesign + Pronunciation (teacher-confirmed) — 2026-10-22

## What changed for the teacher
Step 4 "Marking & Decision" is now one block, **Marking & Feedback**:
- **Overall** bar on top (calculated from the four bands, never typed).
- One card per criterion (Fluency & Coherence, Lexical Resource, Grammar, Pronunciation): band picker (whole numbers 1–9),
  **Điểm mạnh | Điểm cần cải thiện** side by side (stacked on phones ≤ 680 px), quick suggestions, diagnostic issue tags.
- The **Pronunciation** card adds **"Kiểm tra từ đã ghi"** (words noted during the mock are matched to a fixed list of 97 pronunciation issue types;
  the teacher confirms each one — nothing is confirmed automatically) and **"Kiểm tra lại Pronunciation"** (retest of items confirmed in earlier weeks:
  "Đã sửa được" / "Cần luyện tiếp").
- Students get a **Pronunciation Practice** button in their header. Module content is intentionally empty for now (see "Still to do").
- The practice page only uses errors the teacher confirmed in completed mocks.

## Files
| File | Role |
|---|---|
| `js/mock.js` | new Marking & Feedback layout; Pronunciation state, confirm/retest actions |
| `js/student.js` | header button + `#/pronunciation` page |
| `js/pronunciation.js`, `js/pronunciation-ui.js` | Pronunciation logic and UI |
| `data/pronunciation-taxonomy.js` / `.json` | the 97 issue types and word mappings |
| `data/pronunciation-modules.js` | registry of Pronunciation lessons — **empty on purpose** |
| `css/pronunciation.css` | styles (includes the 375 px header fix, see below) |
| `index.html` | loads the new files (CSP `script-src 'self'` → every new script needs its own tag) |
| `backend/Code.gs` | adds `getPronunciationPractice`, `recordPronunciationRetest`, save/load of Pronunciation state. Sheets **"Pronunciation Sessions"** and **"Pronunciation Retests"** are created automatically on the first write. Existing actions are unchanged. |

## Fixes added while integrating
1. **375 px header overflow** — the new header button pushed "Đăng xuất" off small phones; the header now wraps (`css/pronunciation.css`, end of file).
2. **Slow open (v2.9.1)** — opening a mock waited for the Pronunciation request (~2.5 s on Apps Script), so the screen stayed on "Đang mở mock test…".
   The mock now opens immediately and Pronunciation loads in the background (its buttons stay disabled until it arrives). Change is in `js/mock.js`.
3. Tests `tests/e2e.py` was updated to the new marking DOM. (`tests/e2e_practice.py` is an old v2.3 test — it counts 19 modules, the library has 38 — and was already failing; ignore it or retire it.)

## Where the live backend is (Apps Script)
The deployed project is the **"Untitled project" last modified Oct 8** in script.google.com/home/my (the one that has Script properties
`SHEET_ID`, `TEACHER_PASSCODE`, `TOKEN_SECRET`). Other "Untitled project" entries are empty — never paste code there. The `/exec` URL is the one in `js/config.js`.
After any `Code.gs` change: Deploy → Manage deployments → ✎ → Version: **New version** → Deploy (URL unchanged). Never run `setup()` again.

## Deployed on 2026-10-22
1. `Code.gs` replaced in the Oct 8 project and redeployed (New version).
2. Frontend (9 files above) uploaded to GitHub `ielts-tests/speaking-tracker`, then `js/mock.js` re-uploaded with fix 2.
3. Verified: all files served by GitHub Pages are byte-identical to the local copies; Week 1 result of a real student opens and Step 4 is clickable, no console errors.

## Tests (run on the merged tree before delivery)
backend 157/157 · e2e 125/125 · e2e_student_ux 83/83 · e2e_guided 83/83 · e2e_sample_answers 22/22 · e2e_practice_library 30/30 · e2e_mocks 45/45.

## Still to do
- Pronunciation lesson content (`data/pronunciation-modules.js` is empty): until it is added, students see a notice instead of lessons.
- Order rule for future updates: **backend first, then frontend**. Frontend without the new backend shows "Chưa thể tải Pronunciation Practice…".
- Backup of the pre-update files: `private/backup-2026-10-22-before-pronunciation/` (old `Code.gs` saved as `Code.gs.txt`; note v2.9.1 `mock.js` fix is not in the backup).
