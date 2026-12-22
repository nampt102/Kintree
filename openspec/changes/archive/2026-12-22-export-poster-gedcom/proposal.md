# Proposal

## Why
Dòng họ muốn in poster treo nhà thờ và mang dữ liệu sang hoặc từ phần mềm gia phả khác (PRD F13, US-8.1, US-8.2).

## What Changes
- Xuất poster cả cây hoặc một nhánh: in thành PDF vector qua hộp in của trình duyệt (khổ A4–A0), hoặc tải SVG.
- Xuất GEDCOM 5.5.1; nhập GEDCOM vào cuốn còn trống, có xem trước.

Chủ dự án cho phép làm liền không chờ duyệt (2026-12-22).

## Capabilities

### New Capabilities
- `data-export`: xuất poster, xuất và nhập GEDCOM.

### Modified Capabilities
<!-- Không có. -->

## Impact
`core/gedcom.ts`, `core/poster.ts`, app (`ExportDialogs`, `lib/store.ts`). Không đổi cơ sở dữ liệu, không thêm thư viện. Ngoài phạm vi: nhập vào cuốn đã có người, nhập ảnh/tư liệu, bảng mã ANSEL.
