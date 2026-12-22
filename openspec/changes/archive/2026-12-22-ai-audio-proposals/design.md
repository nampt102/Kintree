# Design

- **Dùng lại đường ống ảnh:** cùng bảng `sources`, `proposals`, hàng chờ, `review_proposal`; `anchor` là `{t0, t1}` giây thay cho vùng ảnh. Function giữ tên `extract-image` để khỏi phải đổi tên và triển khai lại.
- **Nhà cung cấp:** Claude chưa nhận âm thanh; dùng `google:<model>` hoặc `openai:<model>` qua phần `file` của Vercel AI SDK. **Chưa xác nhận** model nào nghe tiếng Việt tốt và mốc thời gian chính xác đến đâu; `openai` có thể không nhận `audio/webm`.
- **Đồng ý:** ràng buộc ở cơ sở dữ liệu (`consent_at` bắt buộc với `kind = 'audio'`), không chỉ ở giao diện.
- **Dung lượng:** ghi trong app ở 32 kbps; kho giới hạn 25 MB.
