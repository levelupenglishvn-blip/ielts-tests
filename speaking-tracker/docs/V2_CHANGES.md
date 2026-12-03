# Level Up Speaking Tracker — v2 (Practice Engine)

Luồng mới: **MOCK → FEEDBACK → DIAGNOSIS → RECOMMENDED PRACTICE → STUDENT PRACTICE → PROGRESS → NEXT MOCK**.
Hệ thống cũ được nâng cấp, không viết lại: đăng nhập, mở khóa tuần, nháp localStorage, thông báo lỗi, chế độ học viên chỉ-đọc đều giữ nguyên.

## 1. Thay đổi chính
| Phần | Thay đổi |
|---|---|
| Feedback | Mỗi tiêu chí × mỗi Part có 2 ô: 🟢 Điểm tích cực / 🔴 Điểm cần cải thiện (+ ghi chú chung). Có “Feedback mẫu” tùy chọn (`js/feedback-samples.js`) — bấm để thêm 1 dòng, sửa/xóa tự do, không tự điền. |
| Band & Overall | Band từng tiêu chí là **số nguyên 1–9**. Overall tự tính bởi `LU.calculateOverallBand()` (backend: `calculateOverallBand_`), **luôn làm tròn xuống 0.5**. Không nhập tay. Dữ liệu cũ có band x.5 vẫn đọc được. |
| Chẩn đoán | Giữ checklist lỗi; bước “Chấm điểm & chẩn đoán” hiển thị 🟢/🔴 của cả 3 Part. |
| Recommended Practice | Bước mới: giáo viên chọn module từ **Master Practice Library** (tìm kiếm, lọc nhóm/nhóm con, gợi ý theo lỗi — không tự giao). Lưu theo `moduleId` + tuần. |
| Practice Engine | `js/practice.js` generic: không có code riêng cho từng module; số bước (`recognise/retrieve/use/reuse` hoặc bất kỳ khóa nào) tùy ý. |
| Học viên | Feedback → Band → Overall → Recommended Practice (trạng thái + “n / m completed”) → ⭐ Extra Practice (tự duyệt thư viện, không thuộc tuần) → ⭐ Recommended for you (chỉ gợi ý). Trang module: `#/s/module/<id>/<tuần|extra>`. |
| Giáo viên | Danh sách hiện “Practice x/y”; bước Practice hiện trạng thái từng module. Module học viên đã bắt đầu/hoàn thành không gỡ được. |
| Lịch sử | Tab `Practice History` (assigned, unassigned, started, opened, completed) — dữ liệu sẵn cho “Review Weak Areas” sau này. |
| Apps Script | `VERSION 2.0.0`; actions mới `openPractice`, `completePractice`; `saveDraft/saveMock/completeMock` nhận `recommendedPractice` (mảng moduleId; bỏ qua = giữ nguyên). |

## 2. Google Sheet — tab/cột mới
* **Part Feedback**: cột `Fluency/Vocabulary/Grammar/Pronunciation Feedback` được đổi tên thành `… Improvement` (nội dung cũ = 🔴); thêm 4 cột cuối `… Positive` (🟢).
* **Practice Assignments** (mới): `Student ID · Week · Module ID · Assignment Type · Status · Assigned At · Started At · Completed At · Updated At · Sort Order`. `Week` trống với Extra.
* **Practice History** (mới): `Student ID · Module ID · Week · Action · Status · Timestamp`.
* Tab `Practice` cũ (ghi chú tự gõ) vẫn dùng, nằm trong mục “Ghi chú luyện tập tự gõ” ở bước Practice.
* Ba lớp tách biệt: **Library** (nội dung, trong `data/practice-modules.js`) · **Assignment** (quan hệ) · **Progress** (trạng thái + lịch sử). Sheet không bao giờ chứa nội dung bài.

## 3. Thêm module vào thư viện
Mở `data/practice-modules.js`, thêm một object vào `LU.practice.register([...])` (schema ở đầu file). Không cần sửa engine. Hai module hiện có là **DEMO** (`sample: true`, văn bản `[DEMO]`) — thay bằng nội dung thật của Level Up. `id` là khóa ổn định, không đổi tên sau khi đã giao.

## 4. Nâng cấp bản đã deploy
1. Apps Script: dán toàn bộ `backend/Code.gs` mới → Lưu.
2. Chạy hàm `setup()` một lần (đổi tên/thêm cột, tạo 2 tab mới; không mất dữ liệu).
3. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (giữ nguyên URL `/exec`).
4. Đẩy các file frontend mới lên GitHub (`js/`, `css/`, `data/`, `index.html`) — giữ `js/config.js` có `API_URL`.

## 5. Kiểm thử
`node tests/backend.test.js` · `python3 tests/e2e.py` · `python3 tests/e2e_practice.py` (acceptance 28 bước + bảng chấm điểm) · `python3 tests/e2e_mocks.py`. Checklist tay: `TEST_CHECKLIST.md`.
