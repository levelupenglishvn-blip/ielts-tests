# v2.3 — Recommended Practice: Lexical Resource (guided flow)

Giao diện không đổi hệ visual hiện tại (xanh Level Up, Arial, viền mảnh). Chỉ thêm phần Practice dùng cùng token/class.

## Guided flow
`LEARN → USE → REUSE → RETRIEVE → FINISHED` — tuần tự, mỗi lúc chỉ một step trên màn hình, thanh tiến độ ngang ở đầu module (`✓` đã xong · `●` đang làm · `○` chưa tới).
- Chỉ mở step kế tiếp sau khi step hiện tại xong; step đã xong có thể xem lại; không nhảy thẳng tới cuối (cả UI lẫn server).
- Tiến độ lưu theo từng step trên server (cột `Steps Done` của `Practice Assignments`, ví dụ `guided,learn,use`). Thoát ra mở lại → vào đúng step chưa xong gần nhất. Nối đúng cả 6 cặp ở Retrieve → module tự `Completed` (+ `Completed At`).
- Learn: bảng ngang (You might say | More unique | Meaning | Example), mobile chuyển thành thẻ xếp dọc. Use/Reuse: các câu hỏi cạnh nhau trên desktop; Use có dòng "Suggested language". Retrieve: chọn từ → chọn nghĩa (click-to-match, nghĩa được xáo trộn, sai thì báo và không lưu).

## Thư viện
- `data/lexical-modules.js` đăng ký 15 module nhóm **LEXICAL RESOURCE** (Tier 1: 10, Tier 2: 5). Chỉ **Atmosphere** (`lex_atmosphere_01`) có nội dung; 14 module còn lại là `status: 'draft'` (chỉ metadata, không có nội dung bịa).
- Draft: giáo viên thấy, chọn, giao được (nhãn "Content pending"); học viên thấy thẻ không bấm được, không có trong thư viện duyệt/gợi ý, mở bằng URL chỉ thấy thông báo "chưa sẵn sàng".
- Renderer chung `js/guided.js` đọc object module: `learn[{basic,unique,meaning,example}]`, `use[]`, `reuse[]`, `retrieve[{term,meaning}]` (+ tiêu đề/hướng dẫn tùy chọn). Thêm module mới = thêm một object, không sửa code. Bỏ `status: 'draft'` khi đã có nội dung.

## Dữ liệu / backend (v2.3.0)
- Assignment vẫn chỉ gồm student + week + moduleId + type + status; **không** chứa nội dung module.
- Sheet `Practice Assignments` thêm cột cuối `Steps Done` (setup() tự thêm, không dời cột cũ).
- Action mới `completePracticeStep {moduleId,type,week,step}`: chỉ nhận step kế tiếp, `retrieve` hoàn tất module; `openPractice` nhận `guided:true`; `completePractice` bị từ chối (`STEPS_INCOMPLETE`) với module guided chưa đủ step. History có thêm `step_learn/step_use/step_reuse/step_retrieve`.
- Module cũ (không guided) hoạt động y như trước ("Mark as completed").

## Sửa kèm
- Teacher › bước Practice: không còn hiện chữ `undefined` khi chưa có gợi ý chẩn đoán.

## Test
`node tests/backend.test.js` (157), `python3 -I tests/e2e_guided.py` (45, gồm toàn bộ checklist 15 mục của brief), `e2e.py` (124), `e2e_practice.py` (69), `e2e_mocks.py` (45).
