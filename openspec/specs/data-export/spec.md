# data-export Specification

## Purpose
Cho dòng họ in cây gia phả khổ lớn và chuyển dữ liệu qua lại bằng định dạng GEDCOM.

## Requirements

### Requirement: Poster cây
Người có quyền xem cuốn SHALL xuất được poster của cả cây hoặc một nhánh, in thành PDF theo khổ A4 đến A0 hoặc tải SVG. Người đã gỡ MUST NOT có trên poster.

#### Scenario: Tải SVG
- **WHEN** người xem chọn "Tải ảnh SVG"
- **THEN** tải về tệp có tên cuốn và tên mọi người đang hiện

### Requirement: Xuất GEDCOM
Người có quyền xem cuốn SHALL xuất được GEDCOM 5.5.1 gồm người và quan hệ đang hiện. Xuất rồi nhập lại MUST NOT mất trường hồ sơ, loại con (ruột, nuôi, riêng) hay thứ tự.

#### Scenario: Xuất rồi nhập lại
- **WHEN** quản trị nhập tệp vừa xuất vào một cuốn trống
- **THEN** cuốn mới có cùng người, hồ sơ và quan hệ

### Requirement: Nhập GEDCOM
Quản trị SHALL nhập được tệp GEDCOM tối đa 5 MB vào cuốn còn trống, thấy trước số người, quan hệ và các lưu ý; dữ liệu SHALL vào trọn hoặc không vào gì.

#### Scenario: Tệp sai
- **WHEN** chọn một tệp không phải GEDCOM
- **THEN** báo lỗi và không nhập được

#### Scenario: Người không nối được
- **WHEN** tệp có người không liên quan tới thuỷ tổ
- **THEN** bản xem trước nêu số người sẽ không nhập
