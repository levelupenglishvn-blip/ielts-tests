# v2.6 — Giao diện mới + "View sample answer" (Module 01 & 02)

Backend `backend/Code.gs` (v2.3.0) **không đổi, không cần deploy lại**. Không đổi Google Sheet, API, auth, localStorage, điểm số, timer, logic mở khóa step.

## File runtime đã thay đổi (upload vào `speaking-tracker/` trên GitHub)
| File | Nội dung |
|---|---|
| `css/styles.css` | khối v2.6 thêm cuối file (màu, thanh Step, Teacher Mock, Student Feedback, module, thư viện) |
| `js/guided.js` | thanh `Step n` (badge) + nhãn "Hoàn thành Step n", nút "Đã thực hành", nút View/Hide sample answer |
| `js/mock.js` | Part 1/2/3, Marking & Decision, Practice: markup mới, stepper dạng badge, nút timer |
| `js/student.js` | Feedback: Overall / Strengths / Improvements / Practice Plan, Practice Plan rows |
| `data/lexical-modules.js` | thêm `useSamples` / `reuseSamples` cho Module 01 & 02 (3 + 3 mỗi module) |

Không đổi: `index.html`, `js/core.js`, `js/app.js`, `js/teacher.js`, `js/practice.js`.

## View sample answer
* Dữ liệu: trong mỗi module, `useSamples[i]` / `reuseSamples[i]` là câu trả lời mẫu của câu `use[i]` / `reuse[i]`. `**từ**` = từ mục tiêu (hiển thị đậm, chữ #81364E trên nền #F5E6EA). Module không có trường này thì không có nút.
* Mặc định ẩn (nội dung không nằm trong DOM). Bấm "View sample answer" → hiện; nút đổi thành "Hide sample answer"; bấm lại → ẩn; lặp lại không giới hạn.
* Chỉ là trạng thái hiển thị (không lưu, không gửi server, tải lại trang → ẩn lại). Không chặn nút nào, không tính vào tiến độ/hoàn thành. Nút "Đã thực hành" (khóa nhịp chỉ ở UI) vẫn cần bấm; mở mẫu không mở khóa.
* Không có bảng từ vựng thêm trong phần mẫu.

## Test
```
node tests/backend.test.js                     # 157 checks
node tools/dev-server.js 8765
python3 -I tests/e2e_student_ux.py             # 83  (giao diện học viên, module end-to-end)
python3 -I tests/e2e_sample_answers.py         # 22  (12 câu mẫu đúng-câu-đúng-đáp-án; nguồn: tests/spec_samples.json)
python3 -I tests/e2e.py                        # 125 (Teacher + Student toàn luồng)
python3 -I tests/e2e_guided.py                 # 83
python3 -I tests/e2e_lexical_modules.py        # 83
LU_MOCKS=private/mock-tests.json node tools/dev-server.js 8766 ; python3 tests/e2e_mocks.py   # 45
```
Bộ test cũ `e2e_practice.py` (thư viện v2 cũ, cần `p1-hometown-*`) và `e2e_guided_ov.py` (v2.3, selector `.gp`) đã lỗi từ trước thay đổi này (dữ liệu/selector không còn trong dự án) — không thuộc phạm vi.
