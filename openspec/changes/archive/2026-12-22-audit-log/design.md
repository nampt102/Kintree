# Design

- **Đọc:** client không đọc thẳng `audit_log`; RPC `tree_history` (security definer) chỉ trả dòng khi `tree_role` = `admin`, kèm email người sửa. Phân trang lùi theo `id`, 50 dòng.
- **Ghi:** trigger có sẵn; thêm `tree_id` và bỏ qua lần ghi không đổi gì.
- **Khôi phục:** đi qua đúng đường sửa cây (`updatePerson`, `restoreRemoval` rồi `apply_tree_changes`) nên được kiểm toàn vẹn, kiểm quyền và ghi nhật ký như mọi thay đổi; không có đường ghi riêng ở máy chủ.
- **Người đã gỡ:** lấy thẳng từ cây đang tải (`removedAt`, `removalId`), không cần nhật ký.
