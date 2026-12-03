# v2.1 — Nâng cấp giao diện (không viết lại hệ thống)

Mục tiêu: giáo viên chấm nhanh khi học viên đang nói; học viên đọc **kết quả → chẩn đoán → hành động**. Cấu trúc Practice Engine, Library ≠ Assignment ≠ Progress, trạng thái ⬜🔵✅, draft localStorage, thông báo lỗi lưu… giữ nguyên.

## 1. Thay đổi giao diện
**Giáo viên** (5 bước: Part 1 · Part 2 · Part 3 · Chấm điểm & Quyết định · Practice)
* Mỗi Part: nửa trên = Examiner script + câu hỏi (hai cột chủ đề); nửa dưới = **Feedback 4 cột có viền FC&C | LR | GR | P**. Mỗi cột có sẵn 🟢 và 🔴 + chip gợi ý luôn hiện (không accordion), ô gõ thêm, và **Issues** ngay trong cột. Dưới 4 cột: ô **GHI CHÚ THÊM** (ghi chú chung của Part).
* Part 2: hàng ngang **SCRIPT | CUE CARD | TIMER** (timer giáo viên tự bấm START/PAUSE/RESET, không autoplay).
* Part 3: giống Part 1. Mobile/tablet: 4 cột → 2 → 1 (xếp dọc), không tràn ngang.
* Band: nút nhỏ hiển thị band (vd. `6 ▾`) → bấm ra menu dọc 1–9 (số nguyên) + “Bỏ chọn”; Esc để đóng.
* Bước **Chấm điểm & Quyết định**: 4 band + Overall tự tính (`calculateOverallBand()`) + tóm tắt feedback/issues từng tiêu chí + ghi chú nhanh 3 Part + **TEACHER'S NOTE** + **ELIGIBILITY** (Eligible / Not Eligible) + Eligibility Note + **SAVE & FINISH** — cùng một màn hình. SAVE & FINISH cũng có ở bước Practice.
* Gỡ bước “Eligibility” và “Hoàn tất” riêng.

**Học viên** (một cột gọn, không card lớn chồng nhau)
`FEEDBACK CỦA THẦY · Week N · Mock Test Feedback` → ô **Overall** lớn + `FC&C 6 LR 6 GR 6 P 5` → 🟢 ĐIỂM MẠNH (nhóm theo tiêu chí, bỏ tiêu chí trống) → 🔴 ĐIỂM CẦN CẢI THIỆN (nhóm theo tiêu chí, issue là tag nhỏ ngay dưới) → 🎯 VIỆC CẦN LÀM → ⭐ RECOMMENDED PRACTICE (“n / m completed”) → ⭐ EXTRA PRACTICE → ⭐ RECOMMENDED FOR YOU → 📌 NEXT MOCK (Eligible for next mock / Not ready for next mock + ghi chú eligibility + lời nhắn của thầy). Chọn tuần bằng dãy nút W1…W15 nhỏ ở đầu trang (thay cho bảng tuần ở cuối).

## 2. Thay đổi data model
* Mỗi tiêu chí: `{ positive, improvement }` theo Part (như v2) · `marking[c] = { issues, band }` (issues/band tính cho cả mock) · `parts[k].notes` = ghi chú chung của Part.
* **Mới:** `teacherNote` (cấp tuần). Payload không có `teacherNote` = giữ nguyên ghi chú đã lưu; gửi chuỗi rỗng = xóa.

## 3. Thay đổi backend (`backend/Code.gs`, VERSION 2.1.0)
`teacherNote` được đọc/ghi trong `parseMock_` / `writeMockData_` / `sessionDetail_`, và trả về cho học viên trong `getStudentProgress`. Không có action mới.

## 4. Google Sheet
* Tab **Mock Sessions**: thêm cột cuối `Teacher Note` (do `setup()` tự thêm, không đụng dữ liệu cũ). Không có tab mới.

## 5. Nâng cấp bản đã deploy
1. Apps Script: dán `backend/Code.gs` mới → Lưu → chạy `setup()` một lần.
2. Deploy → Manage deployments → ✏️ → Version: New version → Deploy (giữ URL `/exec`).
3. Thay các file frontend (`js/`, `css/`) — giữ `js/config.js`. Hard refresh (Cmd+Shift+R).

## 6. Checklist kiểm thử
Tự động: `node tests/backend.test.js` (133) · `python3 tests/e2e.py` (110) · `python3 tests/e2e_practice.py` (66) · `python3 tests/e2e_mocks.py` (45).
Tay (khớp 24 mục giáo viên + luồng học viên trong yêu cầu):
1. Login giáo viên → chọn học viên → chọn tuần → Start.
2. Part 1: câu hỏi + script ở trên; feedback ở dưới; 4 cột ngang FC&C|LR|GR|P; chip 🟢/🔴 thấy ngay; issues trong cột; GHI CHÚ THÊM dưới 4 cột.
3. Part 2: SCRIPT | CUE CARD | TIMER ngang; timer chỉ chạy khi bấm START.
4. Part 3 như Part 1. Thu nhỏ trình duyệt/mobile: cột xếp dọc, không cuộn ngang.
5. Chấm điểm: bấm nút band → menu dọc 1–9; chọn số nguyên; Overall tự tính (6665→5.5, 6666→6.0, 6655→5.5, 6656→5.5, 6777→6.5, 6776→6.5, 7777→7.0).
6. Nhập TEACHER'S NOTE, chọn Eligible/Not Eligible (Not Eligible bắt buộc lý do) → SAVE & FINISH → kiểm tra Sheet.
7. Học viên: đăng nhập → thông điệp nhắc → thứ tự mục như trên; issue tag dưới đúng tiêu chí; Recommended Practice “1 / 3 completed” sau khi hoàn thành 1; Extra Practice duyệt thư viện; Recommended for you; 📌 cuối trang có ghi chú của thầy.
8. Refresh giữa chừng → draft còn nguyên; ngắt mạng → hiện “Chưa thể lưu dữ liệu. Vui lòng kiểm tra kết nối.”.
