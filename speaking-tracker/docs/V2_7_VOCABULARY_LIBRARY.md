# v2.7 — Vocabulary library (26 topic modules + 8 Language Functions)

## Where the content lives
`data/vocabulary-library.js` (loaded after `data/lexical-modules.js`). Edit this one file to change any entry; no backend change, no redeploy of Code.gs.

| Kind | Id pattern | Registry fields |
|---|---|---|
| Topic module 03–26 | `voc_NN_slug` | `moduleNo, topic, title, status, vocabulary:[{term, vi, note?}]` |
| Module 01, 02 | `lex_atmosphere_01`, `lex_personality_01` | existing guided modules (reused, not overwritten) |
| Language Function 1–8 | `fn_NN_slug` | `kind:"function", purpose, purposeVi, expressions:[{text}], spokenExamples:[…]` |

`libraryOnly:true` = teacher-browsable reference. Students cannot open it (no lesson yet); the module shows "Thư viện của thầy — chưa có bài luyện".
Module 19 (Communication & Language) is `status:"draft"` with `draftNote`; change it to `"ready"` once confirmed.

## Links to Mock 1–9
`LU.practice.links[n] = { title, topics:[ids], functions:[ids] }` — ids only, no content copied. Helpers: `P.mocksFor(id)`, `P.linksFor(n)`.
On the teacher's Practice step each mock shows "Gợi ý theo đề Mock n" with "+ Thêm" buttons; nothing is assigned automatically.

## Future post-mock assignment
Teacher ticks topic modules + 1–2 functions → saved in the existing **Practice Assignments** tab as `studentId + week + moduleId + type`. The shared module text is never copied into a student's record, so editing the library changes it for everyone, and student/mock history is untouched.

## Tests
`node tests/verify_vocabulary_library.js <brief.txt>` (data vs. brief, links vs. mapping), `python3 -I tests/e2e_vocabulary_library.py` (UI + assignment + student gating + no student-record change).
