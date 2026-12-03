# Test checklist

Tự động: `node tests/backend.test.js` (127), `python3 tests/e2e.py` (99), `python3 tests/e2e_practice.py` (63, gồm acceptance 28 bước v2), `python3 tests/e2e_mocks.py` (45) — tất cả đạt.
Sau khi deploy thật, chạy tay các mục dưới đây một lần (tick ✔).

## TEST 1 — Giáo viên làm Tuần 1 và lưu
- [ ] Đăng nhập giáo viên → chọn Tuần 1 → chọn học viên → Bắt đầu Mock Test
- [ ] Part 1/2/3 hiện đúng đề từ tab Mock Tests; gõ feedback 4 tiêu chí + ghi chú
- [ ] Timer Part 2: START/PAUSE/RESET; không tự chạy; hết 1:00 chuẩn bị thì dừng chờ START
- [ ] Chấm điểm: thấy lại feedback từng Part, tick lỗi, chọn band
- [ ] Hoàn tất & Lưu → mở Sheet: `Mock Sessions` (completed), `Part Feedback` (3 dòng), `Marking` (4 dòng), `Practice`

## TEST 2 — Hoàn thành + đủ điều kiện → mở Tuần 2
- [ ] Màn kết quả ghi “Tuần 2 đã được mở khóa”; danh sách Tuần 2 của học viên là “Chưa bắt đầu”

## TEST 3 — Hoàn thành + chưa đủ điều kiện → Tuần 2 vẫn khóa
- [ ] Không có lý do thì không lưu được
- [ ] Màn kết quả “Tuần 2 vẫn khóa”; Tuần 2 là “Chưa mở khóa”; chỉ mở được bằng Override có xác nhận

## TEST 4 — Học viên chỉ thấy dữ liệu của mình
- [ ] Đăng nhập bằng mã của 2 học viên khác nhau: không thấy feedback/ID/mã của người còn lại
- [ ] Không có ô nhập; tuần khóa không bấm được

## TEST 5 — Lời nhắc rồi mới thấy feedback
- [ ] Sau đăng nhập hiện đúng câu nhắc + nút “Tôi hiểu rồi — vào xem”; chưa bấm thì không có dữ liệu nào
- [ ] Bấm → hiện feedback

## TEST 6 — Refresh giữa chừng giữ nháp
- [ ] Gõ feedback, F5 → nội dung và bước hiện tại vẫn còn; danh sách có nhãn “Nháp trên máy” nếu chưa đồng bộ

## TEST 7 — API lỗi/không có mạng
- [ ] Tắt mạng, bấm Hoàn tất → “Chưa thể lưu dữ liệu. Vui lòng kiểm tra kết nối.”; không hiện màn “đã lưu”; Sheet không thay đổi; nháp vẫn giữ; bật mạng → Thử lại thành công

## TEST 8 — Overall (luôn làm tròn xuống 0.5; band từng tiêu chí là số nguyên 1–9)
- [ ] 6665 → 5.5 · 6666 → 6.0 · 6655 → 5.5 · 6656 → 5.5 · 6777 → 6.5 · 6776 → 6.5 · 7777 → 7.0
- [ ] Không có ô nhập Overall; chưa đủ 4 band → Overall hiện “—”

## TEST 9 — Feedback 🟢/🔴 và feedback mẫu
- [ ] Mỗi tiêu chí ở mỗi Part có 2 ô (🟢 Điểm tích cực, 🔴 Điểm cần cải thiện); chỉ 2 ô được tô màu, không phải cả thẻ
- [ ] “Feedback mẫu” đóng sẵn, bấm câu mẫu → thêm 1 dòng (sửa/xóa được), bấm lại → bỏ dòng đó
- [ ] Thanh trạng thái: Saving… → Saved · hoặc Draft saved (chưa lên hệ thống)

## TEST 10 — Recommended Practice
- [ ] Bước Practice: gợi ý theo lỗi đã tick (chỉ gợi ý, không tự chọn); tìm kiếm + lọc nhóm/nhóm con
- [ ] Chọn Hometown — Atmosphere, Hometown — Landscape, Giving Opinions → Save Recommended Practice → tab `Practice Assignments` có 3 dòng `not_started` (chỉ Module ID, không có nội dung)
- [ ] Module học viên đã bắt đầu/hoàn thành không gỡ được

## TEST 11 — Học viên luyện tập
- [ ] Thứ tự: Feedback Summary (Overall/Strengths/Improvements) → VIỆC CẦN LÀM → Recommended Practice → Extra Practice (có Recommended for you) → Next Mock
- [ ] Mở module: Not started → In progress; “Mark as completed” → Completed; “1 / 3 completed”
- [ ] Duyệt thư viện (tìm, lọc), mở module Extra → hàng `extra`, Week trống; không ảnh hưởng “n / m completed”
- [ ] `Practice History` ghi assigned / started / opened / completed
- [ ] Giáo viên thấy “Practice 1/3” ở danh sách và trạng thái từng module trong bước Practice
- [ ] Xem trước của giáo viên chỉ đọc (không đổi trạng thái, không ghi lịch sử)

## Bổ sung
- [ ] Hai học viên trùng tên (LU001/LU002) vẫn phân biệt bằng ID
- [ ] Đổi/tắt mã học viên → phiên cũ bị thoát
- [ ] Điện thoại 390px & tablet: không cuộn ngang, nút ≥ 44px
- [ ] Repo GitHub không chứa Sheet ID, mật khẩu, mã học viên, dữ liệu học viên

## TEST 12 — v2.2
- [ ] Part 1/2/3 chỉ có 4 ô ghi chú nhanh (không chip/checklist/accordion); Part 2 timer không tự chạy
- [ ] Marking: band 1–9 nguyên; 6665→5.5, 6666→6.0, 6655→5.5, 6656→5.5, 6777→6.5, 6776→6.5, 7777→7.0
- [ ] Feedback + Nhận xét cuối + Eligibility + Save & Finish cùng một khu vực
- [ ] Học viên: 3 tab, mặc định Overall; không emoji, không nền vàng/kem; không cuộn ngang trên 390px
- [ ] Dữ liệu cũ (feedback theo Part) vẫn hiện đúng

## TEST 13 — v2.3 Lexical Resource practice
- [ ] Teacher thấy 15 module Lexical Resource; chỉ Atmosphere có nội dung, 14 module còn lại ghi "Content pending" nhưng vẫn chọn/giao được
- [ ] Student mở Atmosphere: Learn → Use → Reuse → Retrieve → Finished tuần tự, không nhảy cóc; thoát/refresh vẫn tiếp tục đúng step
- [ ] Retrieve chỉ hoàn tất khi nối đúng cả 6 cặp; module hiện Completed
- [ ] Module draft không mở được với học viên; mock/scoring/feedback cũ không đổi; desktop dùng hết chiều ngang, mobile không cuộn ngang
