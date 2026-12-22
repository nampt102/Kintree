# Proposal

## Why
"Chép phả từ lời kể của các cụ" là điểm khác biệt của Kintree (PRD F5, US-4.1, US-4.3). Lát ảnh đã có đường ống đề xuất; change này thêm ghi âm.

## What Changes
- Quản trị ghi âm trong app hoặc tải tệp (≤ 25 MB), bắt buộc xác nhận người được ghi âm đồng ý.
- AI nghe và tạo đề xuất vào cùng hàng chờ duyệt; chứng cứ là đoạn thời gian, nghe lại được khi duyệt và khi xem nguồn.
- `AI_AUDIO_MODEL` chọn bộ đọc; trống = giả lập.

Chủ dự án cho phép làm liền không chờ duyệt (2026-12-22).

## Capabilities

### New Capabilities
- `audio-sources`: đưa ghi âm vào và nhận đề xuất kèm đoạn nghe lại.

### Modified Capabilities
<!-- Không có: hàng chờ duyệt giữ nguyên. -->

## Impact
Migration (kho nhận âm thanh, ràng buộc đồng ý), `extract-image` (đọc cả ghi âm), app (`AudioDialog`, trình phát). Ngoài phạm vi: chép toàn văn, ghi âm dài hơn 25 MB. **Chưa thử với AI thật.**
