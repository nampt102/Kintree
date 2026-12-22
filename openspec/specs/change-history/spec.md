# change-history Specification

## Purpose
Cho quản trị biết ai đã sửa gì trong một cuốn gia phả và lấy lại được dữ liệu sửa hoặc gỡ nhầm.

## Requirements

### Requirement: Xem lịch sử thay đổi
Quản trị của cuốn SHALL xem được lịch sử thay đổi người, quan hệ và thông tin cuốn: thời điểm, người sửa, giá trị cũ và mới. Người xem và người ngoài MUST NOT đọc được lịch sử.

#### Scenario: Sửa hồ sơ
- **WHEN** quản trị đổi họ tên một người rồi mở lịch sử
- **THEN** có dòng ghi email người sửa, tên cũ và tên mới

#### Scenario: Người xem
- **WHEN** người xem mở menu của cuốn
- **THEN** không có mục "Lịch sử thay đổi", và gọi thẳng máy chủ cũng không nhận được dòng nào

### Requirement: Lọc lịch sử
Lịch sử SHALL lọc được theo người trong cuốn, loại việc (thêm, sửa, gỡ, khôi phục), người sửa và khoảng ngày theo giờ Việt Nam.

#### Scenario: Lọc theo người
- **WHEN** quản trị chọn một người
- **THEN** chỉ còn thay đổi của người ấy và quan hệ có người ấy

### Requirement: Khôi phục giá trị cũ
Quản trị SHALL khôi phục được giá trị cũ của hồ sơ từ một dòng sửa; việc khôi phục được ghi vào lịch sử như một lần sửa.

#### Scenario: Khôi phục tên
- **WHEN** quản trị bấm "Khôi phục giá trị cũ" ở dòng đổi tên
- **THEN** người ấy mang lại tên cũ

### Requirement: Khôi phục người đã gỡ
Quản trị SHALL khôi phục được một lần gỡ (một người hoặc cả nhánh) cùng các quan hệ. Hệ thống MUST từ chối khi cây đã thay đổi khiến người trở lại không còn chỗ gắn hoặc trùng chỗ.

#### Scenario: Khôi phục người
- **WHEN** quản trị khôi phục một người vừa gỡ
- **THEN** người ấy hiện lại trên cây đúng vị trí cũ

#### Scenario: Cha đã bị gỡ sau đó
- **WHEN** khôi phục một người con mà cha đang bị gỡ
- **THEN** bị từ chối kèm hướng dẫn khôi phục cha trước
