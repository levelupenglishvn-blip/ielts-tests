# v3.0 — Speaking Intensive (giai đoạn 1: khung tổng quan + Module 01 Fashion) — 01/12/2026

**Trạng thái:** đã xây trong thư mục làm việc và kiểm tra xong. **Chưa đưa lên web thật**: `_publish/`, GitHub và Apps Script đang chạy chưa bị đụng tới. Bản này đang chờ thầy dùng thử và duyệt.

## 1. Dùng thử ngay (không cần Google, không đụng dữ liệu thật)
Mở `_demo_speaking_intensive/index.html` bằng **Google Chrome**. Bản demo chạy đúng backend `Code.gs`, nhưng dữ liệu chỉ lưu trong trình duyệt.
- Giáo viên: `levelup-demo` · Học viên: `LU-DEMO-7K3Q`, `LU-H4R8-T6WN`, `LU-V8N2-J7FB`.
- Để thử luồng đầy đủ: đăng nhập Giáo viên → tab **Speaking Intensive** → **Giao** Module 01 cho LU001 → Đăng xuất → đăng nhập học viên `LU-DEMO-7K3Q` → nút **Speaking Intensive** → học và nộp 5 bài ghi âm → Đăng xuất → Giáo viên chấm bài, chọn Personal Focus → Đăng xuất → học viên thấy thông báo feedback.
- Muốn thử Personal Focus chuyển sang module sau: sau khi giáo viên đã gửi feedback có Personal Focus, bấm **Thử: giao Module 02 cho LU001** ở thanh đen dưới cùng (đây là dữ liệu thử, vì Module 02 chưa có nội dung). Sau đó học viên LU001 mở Module 02 sẽ thấy pop-up.
- Thanh đen ở cuối trang có nút **Xoá dữ liệu demo** để làm lại từ đầu.
- Dựng lại bản demo sau khi sửa code: `node tools/build-demo.js _demo_speaking_intensive`.

## 2. Học viên thấy gì
| Màn hình | Nội dung |
|---|---|
| Nút **Speaking Intensive** trên đầu trang | Có chấm đỏ khi có feedback mới. Trang Mock Test hiện thêm dòng thông báo feedback mới. |
| `#/s/intensive` (trang tổng quan) | Pop-up **Learning Orientation** (chỉ tự hiện lần đầu, mở lại bằng nút "Định hướng luyện tập") · Module đang được giao · Feedback & Personal Focus · 18 Core Modules (02–18: Coming Soon) · 7 Extension Modules (In Development) |
| `#/s/intensive/m/M01/...` | Các tab: Tổng quan · Part 1 · Part 2 · Part 3 · Luyện từ & cụm · Luyện thêm · Nộp ghi âm · Tự kiểm tra |
| Part 1 / Part 3 | Mỗi lần chỉ hiện một câu, theo 5 bước: Nói lần 1 → Lập ý (Guiding Questions + ô ghi từ khoá + Useful Expressions) → Nói lần 2 → Bài mẫu (Ver 1/Ver 2 hoặc Safe/Advanced, kèm audio) → Nói lần 3 (ẩn bài mẫu, nhắc không học thuộc). Không bước nào bị khoá. Có đồng hồ bấm giờ tuỳ chọn. |
| Part 2 | Cue card + đồng hồ 1 phút chuẩn bị / tối đa 2 phút nói · Story Lens 5 phần, nối với nhau thành một chuỗi · note mẫu và bài mẫu chỉ hiện ở bước 4, mỗi đoạn bài mẫu gắn nhãn phần Story Lens tương ứng. |
| Luyện từ & cụm | Bài 1: 10 câu, bấm vào word bank để điền, chấm tự động, hiện đáp án, làm lại được · Bài 2: các cụm được tách rõ ở dấu /, có nút ẩn câu để nói lại. |
| Nộp ghi âm | Khu vực riêng. Bấm "Bắt đầu" thì máy chủ mới chọn 2/4 câu Part 1 + đề Part 2 + 2/4 câu Part 3, và lưu luôn (tải lại trang vẫn giữ đúng các câu đó). Mỗi câu có thể ghi âm trực tiếp hoặc tải file lên, nghe lại, ghi lại. Đủ 5 bản ghi mới nộp được. |
| `#/s/intensive/feedback/<id>` | Personal Focus · nhận xét chung · 4 tiêu chí (F&C có chẩn đoán 6 competencies) · nghe lại bài đã nộp |
| Pop-up **Your Personal Focus** | Tự hiện khi học viên mở **module được giao tiếp theo** (lấy từ feedback gần nhất). Mỗi module chỉ hiện một lần; sau khi đóng vẫn xem lại được bằng nút "Personal Focus" và ở tab Tổng quan. Nếu feedback gần nhất không có Personal Focus thì không hiện pop-up. |

## 3. Giáo viên thấy gì (tab **Speaking Intensive**)
- **Bài chờ chấm:** chỉ các bài nộp của module thầy đã giao, cũ nhất ở trên. Bài học viên tự luyện rồi tự nộp nằm riêng trong mục thu gọn "Bài học viên tự nộp (không bắt buộc chấm)".
- **Học viên:** module đang giao + trạng thái học · feedback gần nhất · Personal Focus hiện tại · giao module (chỉ chọn được module đã có nội dung).
- **Trang chi tiết học viên:** 18 + 7 module, mỗi module có 2 cột riêng: **Giao bài** (Thầy giao / Tự luyện) và **Trạng thái học** (Chưa bắt đầu / Đang học / Đã nộp / Đã có feedback ✓). Có nút "Xem như học viên".
- **Trang chấm bài:** 5 bản ghi, mỗi bản ghi kèm đúng câu hỏi · khung **Monitor** hiện Personal Focus đã giao lần trước · 4 tiêu chí, mỗi tiêu chí có điểm làm tốt / vấn đề cần cải thiện / tag lỗi / band tham khảo (không bắt buộc) · trong F&C, mỗi năng lực trong 6 năng lực được đánh dấu "Làm tốt / Cần cải thiện" (không chấm điểm) · Personal Focus: chọn tối đa 2 năng lực, ô hướng dẫn điền sẵn gợi ý và sửa được · Lưu nháp / Hoàn thành feedback. Sau khi hoàn thành có thể giao luôn module tiếp theo.
- Dấu ✓ Reviewed chỉ xuất hiện khi giáo viên bấm **Hoàn thành feedback**.

## 4. File
| File | Vai trò |
|---|---|
| `data/intensive/program.js` | Danh sách 18 + 7 module, 6 competencies, nội dung pop-up định hướng, gợi ý Personal Focus. **Không chứa nội dung học.** |
| `data/intensive/m01-fashion.js` | Nội dung học thuật Module 01, lấy nguyên văn từ `Ôn tập tổng quan/Module 1 - Fashion/Module 1 - Fashion.docx` |
| `data/intensive/audio/m01/*.mp3` | 16 audio bài mẫu (đúng tên file ghi trong tài liệu) |
| `js/intensive-core.js` | Logic dùng chung: tải module, trạng thái, đồng hồ, ghi âm, pop-up |
| `js/intensive-student.js` | Màn hình học viên (dùng chung cho mọi module) |
| `js/intensive-teacher.js` | Màn hình giáo viên |
| `css/intensive.css` | Giao diện (dùng màu/font của tracker hiện tại) |
| `backend/Code.gs` | Thêm phần "Speaking Intensive (v3.0)" ở cuối file + 2 chỗ nhỏ trong `doPost` (nhận các action mới, cho phép request tải bản ghi âm lớn hơn). Không action cũ nào bị đổi. |
| `index.html` | Nạp các file mới; CSP thêm `media-src 'self' blob: data:` để phát bản ghi âm |
| `js/student.js`, `js/teacher.js`, `js/app.js`, `js/api.js` | Thêm nút/tab/đường dẫn; `api.js` cho phép chờ lâu hơn khi tải bản ghi âm |
| `tools/build-demo.js`, `demo/` | Tạo bản demo chạy trên trình duyệt |
| `tests/backend_intensive.test.js`, `tests/e2e_intensive.py`, `tests/verify_intensive_content.js` | Kiểm tra |

**Thêm module mới sau khi được duyệt:** tạo `data/intensive/mNN-<topic>.js` theo đúng cấu trúc của file M01 và copy audio vào `data/intensive/audio/mNN/`. Sau đó sửa dòng của module đó trong `program.js` thành `status: 'available', content: '<đường dẫn file>'`. Không cần sửa code giao diện hay backend.

## 5. Dữ liệu trên Google Sheet / Drive (tự tạo khi ghi lần đầu)
| Tab | Cột |
|---|---|
| Intensive Assignments | Student ID · Module ID · Active · Assigned At · Updated At |
| Intensive State | Student ID · Key · Value · Updated At (`orientation`, `progress:M01`, `focus:M02` …) |
| Intensive Submissions | Submission ID · Student ID · Module ID · Teacher Assigned · Status (draft/submitted/reviewed) · Questions JSON · Created/Submitted/Reviewed At · Student Seen At · Updated At |
| Intensive Recordings | Submission ID · Slot (p1a, p1b, p2, p3a, p3b) · File ID · Mime · Bytes · Seconds · Uploaded At |
| Intensive Feedback | Submission ID · Student ID · Module ID · Status · Feedback JSON · Focus 1 · Focus 1 Note · Focus 2 · Focus 2 Note · Updated At · Completed At |

Bản ghi âm được lưu thành file **riêng tư** trong thư mục Drive "Level Up Speaking Intensive - Recordings" của chủ Apps Script, không chia sẻ công khai. Web chỉ lấy file qua API, và kiểm tra quyền mỗi lần lấy: học viên chỉ nghe được bài của chính mình. Mỗi file tối đa 10 MB; ghi âm trực tiếp tự dừng sau 2 phút (Part 2: 3 phút). Khi học viên ghi lại, file cũ được chuyển vào Thùng rác Drive.

## 6. Kiểm tra đã chạy (01/12/2026)
- `node tests/backend.test.js` 157/157 (các chức năng cũ) · `node tests/backend_intensive.test.js` 65/65
- `python3 tests/e2e_intensive.py` **73/73**: chạy hết 10 bước kiểm tra trong yêu cầu, gồm ghi âm thật bằng micro giả của Chromium, giáo viên nghe bài, và Personal Focus tự hiện ở Module 02 được giao (dùng dữ liệu thử, Module 02 không có nội dung). Không có lỗi JavaScript. Không bị tràn ngang ở 390 px (điện thoại) và 820 px (tablet).
- Bộ kiểm tra cũ vẫn qua: e2e 125/125 · e2e_student_ux 83/83 · e2e_guided 83/83 · e2e_sample_answers 22/22 · e2e_practice_library 30/30.
- `node tests/verify_intensive_content.js data/intensive/m01-fashion.js <text của docx>`: 313/313 đoạn chữ có nguyên văn trong file Word đã duyệt; đủ 16/16 audio.
- Audio: cả 16 file đều đúng giọng theo bảng phân công (Sarah ≈ 195 Hz: Ver 1, Safe, Part 2, câu một bản; Michael ≈ 120 Hz: Ver 2, Advanced). Thời lượng khớp với độ dài bài mẫu (113–160 từ/phút). Chưa kiểm tra được từng chữ trong audio vì công cụ nhận dạng giọng nói không tải được ở đây. Audio vẫn ở trạng thái **chờ nghe duyệt**.

## 7. Điểm cần thầy xem
1. Thư mục Audio của Module 1 có thêm file **`M01_P2-1.mp3`** (111,9 s), khác với `M01_P2.mp3` (106,1 s) là file mà tài liệu ghi. Web dùng `M01_P2.mp3`; file `-1` có vẻ là bản cũ và không được đưa lên web.
2. Những chỗ trong file Word chỉ có ý nghĩa với bản Word thì được thay bằng chức năng tương ứng trên web: câu "File nghe nằm trong thư mục Audio…" → trình phát audio ngay cạnh bài mẫu; "Nghe: tên file" → trình phát; "Che bài mẫu" → bước 5 tự ẩn bài mẫu; "Đáp án bài 1 (xem sau khi làm xong)" → hiện đáp án sau khi bấm Kiểm tra.
3. Câu "Kể như một câu chuyện: nhận quà và mặc thử → …" của Part 2 được chuyển xuống bước Lập ý, vì câu này tiết lộ mạch câu chuyện mẫu (yêu cầu: không hiện gợi ý trong lần nói đầu tiên).
4. Band trong feedback là **tuỳ chọn** ("Band tham khảo"), vì bài nộp không mặc định được coi là bài mock hoàn chỉnh.
5. Thông báo feedback hiện **trong web** (chấm đỏ + dòng thông báo). Hiện chưa gửi email vì danh sách học viên chưa có địa chỉ email.
6. Mỗi học viên nộp **một lần** cho mỗi module (sau khi nộp thì không sửa được). Nếu thầy muốn cho học viên nộp lại sau feedback, cần làm thêm.

## 8. Khi thầy duyệt và muốn đưa lên web thật (thứ tự bắt buộc: backend trước, frontend sau)
1. Apps Script (project "Untitled project" sửa ngày 8/10, có `SHEET_ID`): dán `backend/Code.gs` mới → Lưu → chọn hàm **`intensiveSetup`** → **Run** một lần (tạo 5 tab mới + thư mục Drive, và xin quyền Drive nếu Google hỏi). **Không chạy `setup()`**. Sau đó Deploy → Manage deployments → ✎ → Version: New version → Deploy.
2. GitHub `ielts-tests/speaking-tracker`: tải lên `index.html`, `css/intensive.css`, `js/api.js`, `js/app.js`, `js/teacher.js`, `js/student.js`, `js/intensive-core.js`, `js/intensive-student.js`, `js/intensive-teacher.js`, và cả thư mục `data/intensive/` (gồm 16 file mp3, khoảng 6,7 MB). **Không** tải lên `demo/`, `_demo_speaking_intensive/`, `tools/`, `tests/`.
3. Kiểm tra lại: mở web → đăng nhập giáo viên → tab Speaking Intensive mở được, các tab Mock Test cũ vẫn bình thường.

Bản sao các file trước khi sửa: `private/backup-2026-12-01-before-intensive/`.
