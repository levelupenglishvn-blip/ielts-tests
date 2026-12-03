# Level Up IELTS Speaking Tracker (v3.1 · 03/12/2026)

> **v3.1** — một file duy nhất `speaking-tracker.html` (thay cho `index.html`); toàn bộ Mock Test, Thư viện luyện tập / từ vựng,
> Pronunciation và trang giáo viên dùng chung thiết kế Speaking Intensive; giáo viên **xoá học viên** ngay ở tab *Học viên*
> (gõ lại Student ID để xác nhận; xoá mọi dòng của học viên đó trong mọi tab, file ghi âm vào Thùng rác Drive).
> Bản demo: mở `speaking-tracker.html?demo` (chạy Code.gs thật trong trình duyệt, 1 học viên mẫu `LU-DEMO-7K3Q`, mật khẩu GV `levelup-demo`).
> Sau khi sửa `backend/Code.gs`: `node tools/build-demo.js` để demo chạy cùng code.
> Trên GitHub Pages địa chỉ web là `…/speaking-tracker.html`.


Hệ thống web cho giáo viên làm **mock test Speaking** (Part 1 → Part 2 có timer → Part 3), ghi feedback, chấm 4 tiêu chí + Overall Band, quyết định **đủ / chưa đủ điều kiện** sang tuần sau, và cho học viên xem tiến độ (chỉ đọc).

| Thành phần | Dùng để | Nằm ở đâu |
|---|---|---|
| **GitHub Pages** | Website (frontend, HTML/CSS/JS thuần) | thư mục này (`index.html`, `css/`, `js/`) |
| **Google Apps Script** | API (backend) | `backend/Code.gs` |
| **Google Sheets** | Cơ sở dữ liệu | file Google Sheet của bạn (không nằm trong repo) |

```
/speaking-tracker.html trang DUY NHẤT (router bằng #hash). Thêm ?demo để chạy bản demo trên trình duyệt
/css/styles.css        giao diện gốc · css/intensive-*.css + css/tracker-editorial.css = thiết kế Tạp chí · Kelly Green (v3.1)
/js/config.js          ← chỉ chứa API_URL + đường dẫn logo (công khai, không bí mật)
/img/                  logo.svg, icon.svg (logo Level Up)
/js/core.js            hằng số, checklist tiếng Việt, làm tròn IELTS, hộp thoại
/js/api.js             nơi DUY NHẤT gọi Apps Script
/js/drafts.js          bản nháp trên máy (localStorage, KHÔNG phải database)
/js/teacher.js         chọn tuần / học viên, tổng quan, quản lý học viên
/js/mock.js            luồng mock: Part 1-3, timer, chấm điểm, điều kiện, luyện tập
/js/student.js         giao diện học viên (chỉ đọc)
/js/app.js             đăng nhập, router, sự kiện
/data/mock-tests.sample.json   đề MẪU (dùng cho test; đề thật nằm trong Sheet + thư mục private/ không commit)
/backend/Code.gs       toàn bộ API (dán vào Apps Script)
/backend/appsscript.json       manifest (tùy chọn)
/docs/Level_Up_Speaking_Tracker_Template.xlsx   file mẫu: đủ 7 tab, tiêu đề, 1 học viên mẫu, Tuần 1 mẫu, đề 15 tuần
/tools, /tests         công cụ chạy thử local + bộ test (không cần để lên GitHub Pages)
```

> **Bảo mật:** repo này **không** chứa Sheet ID, mật khẩu giáo viên, mã học viên, feedback hay tên học viên. Đề mock nằm trong Sheet (tab `Mock Tests`) để học viên không đọc trước được. Mã truy cập học viên chỉ là lớp đăng nhập cơ bản.

---

## 1. Tạo Google Sheet (database)

1. Vào <https://sheets.google.com> → **Tạo bảng tính trống** → đặt tên **`Level Up Speaking Tracker`**.
2. **File → Nhập (Import) → Tải lên** → chọn file mẫu → **Thay thế bảng tính (Replace spreadsheet)**.
   - File **có đề thật Tuần 1–8**: `Level_Up_Speaking_Tracker_Template.xlsx` được gửi riêng (nằm trong thư mục `private/`, **không** đưa lên GitHub để học viên không đọc trước đề).
   - Bản `docs/Level_Up_Speaking_Tracker_Template.xlsx` trong repo chỉ chứa đề *mẫu* (không dùng cho lớp thật).
   *(Hoặc bỏ qua bước này và chạy `setup()` ở bước 2 — nó tự tạo đủ tab + tiêu đề, nhưng không có đề mẫu.)*
3. Kiểm tra có đủ 9 tab: `Students`, `Mock Sessions`, `Part Feedback`, `Marking`, `Practice`, `Practice Assignments`, `Practice History`, `Mock Tests`, `Issue Codes`.
4. Lấy **Sheet ID** từ URL: `https://docs.google.com/spreadsheets/d/<<SHEET_ID>>/edit`.
5. **Quan trọng:** học viên mẫu `LU001 / Học viên Mẫu / LU-DEMO-7K3Q` chỉ để thử. Trước khi dùng thật hãy vào tab **Học viên** của web để đổi tên/mã hoặc tắt, và xóa dữ liệu Tuần 1 mẫu nếu không cần.

### Cấu trúc các tab
| Tab | Cột |
|---|---|
| Students | Student ID · Student Name · Access Code · Active · Created At · Updated At |
| Mock Sessions | Student ID · Week · Status · Eligibility · Eligibility Note · Started At · Completed At · Updated At · Overall Band · Unlock Override · Unlock Override At |
| Part Feedback | Student ID · Week · Part · Fluency/Vocabulary/Grammar/Pronunciation **Improvement** (🔴) · General Notes · Updated At · Fluency/Vocabulary/Grammar/Pronunciation **Positive** (🟢) |
| Marking | Student ID · Week · Criterion · Issues · Band · Updated At |
| Practice | (ghi chú luyện tập tự gõ, cũ) Student ID · Week · Instruction Order · Instruction · Updated At |
| Practice Assignments | Student ID · Week · Module ID · Assignment Type (`recommended`/`extra`) · Status · Assigned At · Started At · Completed At · Updated At · Sort Order |
| Practice History | Student ID · Module ID · Week · Action (`assigned`/`unassigned`/`started`/`opened`/`completed`) · Status · Timestamp |
| Mock Tests | Week · Part · Topic · Examiner Script · Question / Cue Card · Bullet Points |
| Issue Codes | tham khảo: ID lỗi ↔ nhãn tiếng Việt (API không đọc tab này) |

Bạn **không bao giờ cần gõ feedback trong Sheet** — giáo viên gõ trong web. Sheet chỉ để xem/sao lưu/sửa đề. Đừng đổi tên tab hay tiêu đề cột.

---

## 2. Cài API (Google Apps Script)

1. Mở Sheet → **Tiện ích mở rộng (Extensions) → Apps Script**.
2. Xóa code mặc định, dán toàn bộ `backend/Code.gs`, **Lưu**.
   *(Tùy chọn: Project Settings → bật “Show appsscript.json” và dán `backend/appsscript.json`.)*
3. **Project Settings (⚙) → Script properties → Add**:
   | Property | Giá trị |
   |---|---|
   | `SHEET_ID` | Sheet ID ở bước 1.4 |
   | `TEACHER_PASSCODE` | mật khẩu giáo viên của bạn (dài, khó đoán) |
   | `BACKUP_FOLDER_ID` | *(tùy chọn)* ID thư mục Drive chứa bản sao lưu |
4. Chọn hàm **`setup`** ở thanh trên → **Run** → cấp quyền (Sheets + Drive). Hàm này chỉ tạo tab/tiêu đề còn thiếu, không xóa dữ liệu.
5. **Deploy → New deployment → loại “Web app”**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - **Deploy** → sao chép **Web app URL** (kết thúc bằng `/exec`).
6. Thử: mở URL đó trên trình duyệt → thấy `{"ok":true,"data":{"service":"Level Up Speaking Tracker API",...}}`.

> Mỗi lần sửa `Code.gs` phải **Deploy → Manage deployments → ✎ → Version: New version → Deploy**. URL `/exec` giữ nguyên.

---

## 3. Cấu hình URL API cho website

Mở `js/config.js`, dán URL:

```js
API_URL: 'https://script.google.com/macros/s/XXXXXXXX/exec',
```

Đây là giá trị công khai (không phải bí mật), an toàn để commit.
Logo chính thức (vector, trích từ file brand guideline) nằm ở `img/logo.svg`, icon ở `img/icon.svg`; màu xanh thương hiệu `#118E47`. Muốn đổi logo: thay file và sửa `LOGO_SRC` trong `js/config.js` (để trống = chữ LEVEL UP).

---

## 4. Đưa lên GitHub Pages

1. Tạo repo mới trên GitHub (vd. `level-up-speaking-tracker`), có thể để **Private** nếu tài khoản có GitHub Pro/Team, hoặc Public (repo không chứa dữ liệu nhạy cảm).
2. Trong thư mục này:
   ```bash
   git init
   git add .
   git commit -m "Level Up Speaking Mock Tracker"
   git branch -M main
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```
3. Repo → **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. Sau ~1 phút, web chạy ở `https://<user>.github.io/<repo>/`.
5. Mở web → tab **Giáo viên** → nhập `TEACHER_PASSCODE`.

---

## 5. Dùng hằng ngày

**Giáo viên:** Đăng nhập → chọn **tuần** → chọn **học viên** → **Bắt đầu Mock Test** → Part 1 → Part 2 (START/PAUSE/RESET; hết 1:00 chuẩn bị thì chờ bạn bấm START để vào 2:00 nói) → Part 3 → Chấm điểm (xem lại feedback từng Part, tick lỗi, chọn band) → Điều kiện (tự chọn, bắt buộc lý do nếu *chưa đủ*) → Luyện tập (tự gõ) → **Hoàn tất & Lưu**.
- “Lưu tạm” đẩy bản nháp lên Sheet; bản nháp cũng luôn được giữ trên máy nếu bạn refresh/mất mạng.
- Tuần N+1 chỉ mở khi tuần N **hoàn thành VÀ đủ điều kiện**. Có thể **Mở khóa (override)** thủ công cho tuần khóa đầu tiên (có xác nhận, ghi vào Sheet).
- Tab **Tổng quan**: ma trận 15 tuần. Tab **Học viên**: thêm học viên, tạo mã truy cập, bật/tắt.
- “Xem như học viên” hiển thị đúng màn hình học viên sẽ thấy.

**Học viên:** nhập mã → đọc lời nhắc → **Tôi hiểu rồi — vào xem** → xem tiến độ, 4 band, feedback, lỗi quan sát được, hướng dẫn luyện tập, điều kiện. Tuần chưa mở luôn bị khóa; chỉ xem được dữ liệu của chính mình.

**Làm tròn Overall:** trung bình 4 band, làm tròn đến 0.5; .25 → .5, .75 → lên số nguyên kế (6.0+5.5+5.5+6.0 = 5.75 → **6.0**). Chỉ hiện khi đủ 4 band.

---

## 6. Cập nhật đề mock

Sửa trực tiếp tab **`Mock Tests`** (mỗi tuần 3 dòng: Part 1, Part 2, Part 3):
- `Question / Cue Card`: Part 1/3 — mỗi câu hỏi một dòng (Alt+Enter xuống dòng trong ô); Part 2 — đề cue card.
- `Bullet Points`: chỉ Part 2, mỗi bullet một dòng.
- `Examiner Script`: lời giám khảo đọc.
Có hiệu lực ngay, không cần deploy lại. `data/mock-tests.sample.json` chỉ là bản mẫu để nhập lần đầu / tham khảo.

### Thêm đề mới từ file Word (Mock_Test_9.docx …)
```bash
pip install python-docx openpyxl
python3 tools/import-mock-docx.py <thư-mục-chứa-docx> private/mock-tests.json
LU_MOCKS=private/mock-tests.json node tools/build-template.js
python3 tools/build_xlsx.py tools/template-seed.json private/Level_Up_Speaking_Tracker_Template.xlsx
```
Rồi copy các dòng `Mock Tests` của tuần mới sang tab `Mock Tests` trong Sheet thật. Trong ô `Question / Cue Card` của Part 1, dòng bắt đầu bằng `# ` là **tiêu đề topic** (ví dụ `# Topic 1: Hometown`), các dòng sau là câu hỏi — web đánh số lại từ 1 sau mỗi topic.
Lời giám khảo (`Examiner Script`) do mình soạn theo mẫu IELTS chuẩn vì file Word không có; sửa trực tiếp trong Sheet nếu muốn.

## 7. Sao lưu

- Chạy thử `backupNow()` trong Apps Script (tạo bản sao Sheet vào Drive/`BACKUP_FOLDER_ID`).
- Tự động: Apps Script → **Triggers (⏰) → Add trigger → `backupNow` → Time-driven → Week timer**.
- Hoặc **File → Download → .xlsx** bất cứ lúc nào.
- Lịch sử chỉnh sửa: **File → Version history** của Google Sheet.

## 8. Đổi mật khẩu / thu hồi mã

- Đổi `TEACHER_PASSCODE` trong Script properties ⇒ mọi phiên giáo viên cũ hết hiệu lực.
- Đổi mã của học viên (tab Học viên) hoặc tắt “Hoạt động” ⇒ phiên cũ của học viên đó hết hiệu lực.

## 9. Chạy thử trên máy (không cần Google)

```bash
node tools/dev-server.js 8765          # frontend + backend/Code.gs thật chạy trong bộ mô phỏng Apps Script
# mở http://localhost:8765  — giáo viên: sim-teacher-passcode · học viên: LU-DEMO-7K3Q
node tests/backend.test.js             # 92 kiểm tra backend
python3 tests/e2e.py                   # 95 kiểm tra giao diện (cần: pip install playwright)
```

## Giới hạn cần biết

- Mã truy cập chỉ là xác thực cơ bản; ai biết mã là xem được dữ liệu của học viên đó. Thiết kế để nâng cấp sau (đăng nhập Google/OTP) mà không đổi UI: chỉ thay `studentLogin`/`requireStudent_` trong `Code.gs`.
- Nếu hai thiết bị sửa cùng một mock, lần lưu sau ghi đè lần trước (có hộp thoại chọn khi bản nháp trên máy cũ hơn dữ liệu hệ thống).
- Bản nháp chưa đồng bộ nằm trong localStorage của trình duyệt giáo viên; đăng xuất sẽ cảnh báo nếu còn nháp.
- Apps Script có hạn mức/độ trễ (thường 1–3 giây mỗi lần lưu). Với 15–60 học viên là dư dùng.


---

## Phiên bản 3 — Speaking Intensive
Xem **[docs/V3_0_SPEAKING_INTENSIVE.md](docs/V3_0_SPEAKING_INTENSIVE.md)**: luồng học viên/giáo viên, file, tab Sheet mới, cách thêm module, bản demo, thứ tự deploy.

## Phiên bản 2 — Practice Engine
Marking & Feedback + Pronunciation (v2.9): xem **[docs/V2_9_MARKING_PRONUNCIATION.md](docs/V2_9_MARKING_PRONUNCIATION.md)** (cũng ghi rõ project Apps Script nào đang chạy thật).

Xem **[docs/V2_CHANGES.md](docs/V2_CHANGES.md)**: danh sách thay đổi, tab/cột mới, cách thêm module vào thư viện, cách nâng cấp bản đã deploy và checklist test.

Recommended Practice Lexical Resource (flow Learn → Use → Reuse → Retrieve → Finished, 15 module): xem **[docs/V2_3_LEXICAL_PRACTICE.md](docs/V2_3_LEXICAL_PRACTICE.md)**.

Thiết kế lại v2.2 (ghi chú nhanh khi mock, chấm & feedback sau Part 3, học viên 3 tab): xem **[docs/V2_2_REDESIGN.md](docs/V2_2_REDESIGN.md)**.

Nâng cấp giao diện v2.1 (bố cục Part 4 cột, Chấm điểm & Quyết định, trang học viên mới, cột `Teacher Note`): xem **[docs/V2_1_UI_UPGRADE.md](docs/V2_1_UI_UPGRADE.md)**.
