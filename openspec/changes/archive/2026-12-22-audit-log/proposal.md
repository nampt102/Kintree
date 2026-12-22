# Proposal

## Why
Nhiều quản trị cùng sửa một cuốn; hiện không xem được ai sửa gì, và người gỡ nhầm không lấy lại được trên giao diện (PRD F12, US-7.1, US-7.2). Trigger ghi `audit_log` đã có từ `bootstrap-core` nhưng chưa ai đọc được.

## What Changes
- Quản trị cuốn mở "Lịch sử thay đổi": ai, lúc nào, giá trị cũ và mới; lọc theo người, loại việc, người sửa, khoảng ngày.
- Khôi phục giá trị cũ của hồ sơ, và khôi phục một lần gỡ (người hoặc cả nhánh).

Chủ dự án cho phép làm liền không chờ duyệt (2026-12-22).

## Capabilities

### New Capabilities
- `change-history`: xem lịch sử thay đổi của cuốn và khôi phục.

### Modified Capabilities
<!-- Không có. -->

## Impact
Migration (cột `tree_id`, `tx` cho `audit_log`, trigger cho `trees`, RPC `tree_history`), `core/tree/restore.ts`, app (`lib/history.ts`, `HistoryDialog`). Không thêm thư viện. Ngoài phạm vi: khôi phục cuốn đã xoá, khôi phục quan hệ hay thông tin cuốn từ lịch sử, dọn nhật ký cũ.
