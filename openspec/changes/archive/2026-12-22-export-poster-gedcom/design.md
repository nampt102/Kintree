# Design

- **PDF:** dựng SVG từ `computeLayout` rồi in một trang từ iframe ẩn (`@page size`). Không kéo thư viện PDF; chữ là vector, có dấu đúng vì dùng phông của máy.
- **GEDCOM:** phần chuẩn không diễn tả được (âm lịch và tháng nhuận, dâu rể, thuỷ tổ, thứ tự anh em và các bà, tiểu sử) ghi bằng thẻ riêng `_KT…`; phần mềm khác bỏ qua được. Ngày âm ghi trong `DATE` dạng chú thích để không bị đọc nhầm là dương.
- **Nhập:** một thuỷ tổ (được đánh dấu, hoặc người không có cha mẹ có nhiều con cháu nhất); chỉ nhập người nối được với thuỷ tổ, báo số người bỏ. Quan hệ trái luật toàn vẹn thì bỏ kèm lưu ý. Ghi một lần qua `apply_tree_changes` nên vào trọn hoặc không.
