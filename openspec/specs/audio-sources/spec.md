# audio-sources Specification

## Purpose
Cho quản trị đưa lời kể được ghi âm vào và nhận đề xuất để duyệt, giữ lại đoạn ghi âm làm chứng cứ.

## Requirements

### Requirement: Đưa ghi âm vào
Quản trị của cuốn SHALL ghi âm trong app hoặc tải tệp âm thanh tối đa 25 MB. Hệ thống MUST NOT lưu ghi âm khi chưa xác nhận người được ghi âm đồng ý. Người xem MUST NOT đưa được ghi âm.

#### Scenario: Chưa xác nhận đồng ý
- **WHEN** đã chọn tệp nhưng chưa bật "Người được ghi âm đã đồng ý"
- **THEN** không gửi đi được

#### Scenario: Ghi trong app
- **WHEN** quản trị ghi âm bằng micro, xác nhận đồng ý và gửi
- **THEN** ghi âm thành một tư liệu và được AI đọc

### Requirement: Đề xuất từ ghi âm
Đề xuất từ ghi âm SHALL vào cùng hàng chờ duyệt với ảnh và chỉ vào cây khi quản trị nhận (ADR 0003). Mỗi đề xuất SHALL giữ đoạn thời gian làm chứng cứ, nghe lại được khi duyệt và khi xem nguồn của trường.

#### Scenario: Duyệt và nghe lại
- **WHEN** quản trị mở một đề xuất từ ghi âm
- **THEN** có trình phát và nút nghe đúng đoạn

#### Scenario: Nguồn sau khi nhận
- **WHEN** đã nhận đề xuất và mở nguồn của một trường
- **THEN** nghe lại được đoạn chứng cứ
