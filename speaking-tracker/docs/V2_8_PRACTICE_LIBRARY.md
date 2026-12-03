# v2.8 — Complete practice library (38 modules) + Modules 19 / 27–30

## What was wrong
In v2.7 every vocabulary module and Language Function was registered as `libraryOnly: true` (a word list for the teacher). The student side
deliberately refuses such modules and shows **"Thư viện của thầy · chưa có bài luyện"**. So the message was the correct behaviour for content that
had no exercises — the real gap was the missing practice. v2.8 adds the practice itself and wires it into the **existing** guided engine, so nothing
about assignment, routing, progress or completion had to change on the server (`backend/Code.gs` is untouched — no redeploy).

## What a module contains now
`Learn → Use → Reuse → Retrieve → Finished` (the same five-step flow as Modules 01/02).

| Step | Content (per module) | Checking |
|---|---|---|
| Learn | every expression + Vietnamese meaning + a new example sentence (grouped, ≤6 per group) | – |
| Use | 4 fill-in + 2 "choose the correct fix" (A–D; key position varies) + 2 speaking questions | instant right/wrong feedback, correct answer and explanation; "Thử lại câu này" |
| Reuse | 3–4 new IELTS Speaking Part 1 / 2 / 3 tasks in new contexts, hints behind "Cần gợi ý?" | each question has its **own** "View sample answer" (hidden until clicked, target expressions highlighted) |
| Retrieve | 6–10 recall items: Vietnamese → English, situation → expression, complete the sentence, 1 short speaking prompt | the student types first (nothing shown), then **Kiểm tra** (auto-match incl. accepted alternatives, Enter key) or **Xem đáp án**, then self-marks; result screen lists the items to review |

Language Functions (Giving Reasons, Describing Change, Describing Feelings, Giving Examples, Comparing, Speculating, Reflecting, Giving Opinions)
use function-specific tasks (give two reasons + a result; past vs present; precise feelings; support an idea with an example; compare two things;
guess causes / predict results; reflect on what was learned; qualify an opinion), and their Learn examples link to topic areas of Mock 1–9.
**The example sentences, Use/Reuse prompts and sample answers were written by the assistant for the teacher to review and edit.**

## Where things live
| File | Role |
|---|---|
| `data/vocabulary-library.js` | the expression **lists** + Mock links (Module 19 = Describing News & Media; Modules 27–30 added) |
| `data/packs-1.js … packs-6.js` | one practice pack per module (03–10…, 11…, 21–26, 27–30, 8 functions), attached by `LU.practice.addPack(id, pack)` |
| `js/practice.js` | `addPack` (compact authoring form → guided shape; removes `libraryOnly`; spreads the correct option position) |
| `js/guided.js` | engine additions: fill/fix choice questions, per-question sample answers for object items, recall Retrieve |
| `js/mock.js` | teacher library cards: **Có bài luyện / Chưa có bài luyện** tag, expandable content, preview link as a student (`#/t/preview/<sid>/module/<id>/extra`) |
| `css/styles.css` | styles for the new blocks |

Authoring form of a pack (see `data/packs-1.js`):
`ex[]` (Learn example per list item) or `lg:[[expr, vi, example]]` (functions) · `use:[{t:'fill'|'fix', q, o:[4 options, key first], a:keyIndex, w:why} | {t:'speak', q, h:[hints], s:sample}]`
· `reuse:[{q, h, s}]` · `recall:[{k:'vi'|'sit'|'blank'|'speak', q, a:[accepted answers], w?, s?}]`. In samples `**bold**` marks target expressions.

## Modules 19 and 27–30
| No. | Module | Items | Mock link (27–30 are proposals) |
|---|---|---|---|
| 19 | Describing News & Media (replaces Communication & Language) | 16 | Mock 2, Mock 8 |
| 27 | Advertising & Consumer Influence | 15 | Mock 7 |
| 28 | Rules, Laws & Crime | 15 | Mock 9 |
| 29 | History & Historical Heritage (updated list; removed expressions not used anywhere) | 13 | Mock 6 |
| 30 | Arts & Creativity | 15 | Mock 8 |

## Tests
* `node tests/verify_practice_packs.js` — 38/38 packs: coverage of the list, key validity, ≥3 hints, samples with highlighted target phrases, recall prompts that never contain their own answer.
* `node tests/verify_vocabulary_library.js <v2.7-brief.txt>` — lists vs briefs (+ `tests/spec_new_modules.json` for 19 and 27–30), links.
* `python3 -I tests/e2e_practice_library.py` (fresh dev server) — teacher assigns → student completes 7 modules (feedback, samples, recall, server progress), all 38 open in the teacher preview, reload keeps position, 390 px layout, student data untouched.
* Regression: `backend.test.js` 157, `e2e.py` 125, `e2e_student_ux.py` 83, `e2e_sample_answers.py` 22, `e2e_guided.py` 83, `e2e_mocks.py` 45 (with `LU_MOCKS`).

## Upload to GitHub (manual)
`index.html`, `css/styles.css`, `js/guided.js`, `js/practice.js`, `js/mock.js`, `data/vocabulary-library.js`, `data/lexical-modules.js`, `data/packs-1.js … packs-6.js` (the six new files are required — `index.html` loads them). Wait ~10 minutes for the cache.
