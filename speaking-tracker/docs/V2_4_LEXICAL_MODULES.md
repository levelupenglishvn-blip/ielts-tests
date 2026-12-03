# v2.4 — Lexical Resource: Describing Atmosphere + Describing People

Frontend only. No backend change, no Apps Script redeploy, no new sheet columns.

## What changed
| File | Change |
|---|---|
| `data/lexical-modules.js` | Module 01 `lex_atmosphere_01` ("Describing Atmosphere", 13 words, 12-question quiz) and Module 02 `lex_personality_01` ("Describing People", 22 words, 15-question quiz) with the full content of the brief. 13 other modules remain `status: 'draft'` (metadata only). |
| `js/guided.js` | Same generic renderer, three additions: grouped Learn, multiple-choice Retrieve, optional Extra Practice. Older shapes (`learn` table, `retrieve` matching) still render. Reuse button now reads "Complete Reuse →". |
| `js/practice.js` | `normalize` keeps `learnGroups`, `quiz`, `extra`; `isGuided` accepts either shape. |
| `css/styles.css` | One block appended at the end (new `g-*` classes). Existing rules are untouched. |

## Flow (unchanged)
Learn → Use → Reuse → Retrieve → Finished. Extra Practice is optional and appears on the Finished screen; it is not a step.
Progress is still saved by the existing `completePracticeStep` (steps in order). Quiz answers and scores are **not** saved: the score only describes the current attempt.
Retrieve has no pass mark: after the last question the student sees the score, can retry, or complete the step.

## Adding a module
Add one object to `data/lexical-modules.js` (field list in the comment at the top of that file). No other code changes. Ids never change.

## Tests
`python3 -I tests/e2e_lexical_modules.py` (dev server on 8765). Content is compared with `tests/spec_lexical.json`, parsed from the brief.
