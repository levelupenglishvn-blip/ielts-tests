# v2.2 — Live notes only, Marking & Feedback after Part 3, Student tabs

Thay thế các phần tương ứng của v2.1. Practice Engine, đăng nhập, chế độ Teacher/Student, Apps Script và Google Sheets giữ nguyên kiến trúc.

## Giáo viên
- **Part 1 / 2 / 3 (đang mock):** chỉ có "GHI CHÚ NHANH" gồm 4 cột: Fluency & Coherence | Lexical Resource | Grammatical Range & Accuracy | Pronunciation. Mỗi cột là một ô văn bản tự do. Không chip, không checklist lỗi, không accordion. Part 2 giữ script, cue card, đồng hồ chuẩn bị 1:00 và nói 2:00 (giáo viên tự bấm).
- **Marking & Decision (sau Part 3):** chấm band số nguyên 1–9 cho 4 tiêu chí; Overall tự tính (làm tròn xuống 0.5: 6665→5.5, 6666→6.0, 6655→5.5, 6656→5.5, 6777→6.5, 6776→6.5, 7777→7.0). Ghi chú nhanh của từng Part hiện lại bên cạnh mỗi tiêu chí.
- **Feedback ngay trong bước này:** ĐIỂM MẠNH / ĐIỂM CẦN CẢI THIỆN (chip chọn nhanh + ô gõ thêm) theo từng tiêu chí, Diagnostic issues, NHẬN XÉT CUỐI, ELIGIBILITY (giáo viên quyết định) + ghi chú, SAVE & FINISH.
- Bỏ emoji/icon trang trí; bố cục gọn, mobile xếp dọc.

## Học viên
- FEEDBACK SUMMARY: thanh phân đoạn `OVERALL | STRENGTHS | IMPROVEMENTS` (mặc định Overall, mỗi lần một panel).
- Overall: điểm lớn + 4 band nhỏ. Strengths/Improvements: nhóm theo tiêu chí, bỏ tiêu chí trống; issue hiển thị dạng tag.
- VIỆC CẦN LÀM: Recommended Practice ("n / m completed", do giáo viên giao) và Extra Practice (tự chọn, có "Recommended for you" do hệ thống gợi ý). Trạng thái Not started → In progress → Completed; phải mở module trước khi hoàn thành.
- Không emoji/sao/icon, không nền vàng/kem; xanh lá chính + trung tính; strength = viền xanh nhạt, improvement = đỏ trầm.

## Dữ liệu
- `parts[k][criterion].note` — ghi chú nhanh theo Part + tiêu chí (cột mới ở `Part Feedback`: `Fluency Note`, `Vocabulary Note`, `Grammar Note`, `Pronunciation Note`).
- `marking[criterion] = {issues, band, positive, improvement}` — strengths/improvements cấp tuần (cột mới ở `Marking`: `Positive`, `Improvement`).
- `teacherNote` (NHẬN XÉT CUỐI), `eligibility`, `eligibilityNote`, `recommendedPractice` giữ nguyên.
- **Tương thích ngược:** dữ liệu cũ (positive/improvement theo từng Part) được gộp sang cấp tuần khi mở lại mock; trang học viên vẫn đọc được dữ liệu cũ nếu chưa có text cấp tuần. Backend `VERSION` = 2.2.0; chạy `setup()` để thêm cột (không di chuyển cột cũ).

## Kiểm thử
`node tests/backend.test.js` (141), `python3 -I tests/e2e.py` (124), `tests/e2e_practice.py` (69), `tests/e2e_mocks.py` (45, server cổng 8766 với `LU_MOCKS`). Checklist tay: `TEST_CHECKLIST.md`.
