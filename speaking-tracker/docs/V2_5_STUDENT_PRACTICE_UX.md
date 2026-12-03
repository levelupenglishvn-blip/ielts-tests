# v2.5 — Student Practice UX

Frontend only. No backend change, no Apps Script redeploy, no new sheet columns. Auth, API, module IDs, assignments, completion rules and all module content are unchanged.

## What changed
| File | Change |
|---|---|
| `js/student.js` | Practice Plan is a list of rows (module · criterion · state/step · action). Action is derived from `assignment.steps`: "Bắt đầu", "Tiếp tục Use/Reuse/Retrieve", "Ôn lại". Drafts show "Đang chờ nội dung" and are not openable. Extra Practice and Recommended are visually quieter. "Luyện X" in Improvements opens the plan and highlights matching assigned modules (nothing is opened or created). New route `#/s/plan/<week>` and optional "from" segment on module routes so Back returns to the right tab/week ("Về Practice Plan" / "Về thư viện"). |
| `js/guided.js` | Rewritten view layer: compact header, 4-step progress + Finished end marker, Learn one group at a time, Use/Reuse one question at a time with 3–5 hints, quiz "Câu n/N" with "Bạn chọn / Đáp án đúng", folded missed-question list, new Finished order. Saves UI position to sessionStorage (see below). |
| `js/app.js` | Logout clears every `lu.s.*` sessionStorage key. |
| `data/lexical-modules.js` | Optional metadata `useHints` / `reuseHints` (arrays of word arrays, one per question). Shortened instruction lines. Words, questions, answers, explanations unchanged. |
| `css/styles.css` | New v2.5 block with new class names only; A3 base rules untouched. |

## Hints
`useHints[i]` / `reuseHints[i]` = 3–5 words for question `i`. A module without them falls back to ~4 words taken from `useWords`/`reuseWords` or the Learn list. The renderer has no module-ID conditions.

## Saved position (reload)
Key: `lu.s.view.<hash(session token)>.<moduleId>.<w<week>|x>`. Value: `{v, sig, view, gi, ui, qi, ans}`.
- Separate per login, module and assignment week (extra practice uses `x`).
- No token or password is stored; only a hash of the session token is used in the key.
- `sig` fingerprints the module content; if content changed, or any index/option id is invalid, the saved state is dropped.
- It only restores *where the student was*. Locks and completion come from the server (`assignment.steps`). A restored view of a locked step is ignored.
- "Làm lại" resets only the current quiz attempt.
- Not persisted: teacher preview, Reuse hint toggles.
- Limit: the backend never gives students their student ID, so the key is tied to the login session. A reload resumes; a new login or closed tab starts from the beginning.

## Tests
`python3 -I tests/e2e_student_ux.py` (dev server `node tools/dev-server.js 8765`). 83 checks; `e2e_lexical_modules.py` now delegates to it. `e2e.py`, `e2e_practice.py` have failures that predate this change (same on the previous live files).
