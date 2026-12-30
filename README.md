# Nghịch Thiên Cải Mệnh v4.5.1

Mod cho Vạn Kiếp Tu Tiên. Kiểm tra API bản 0.3.6d. Không phải bản game độc lập.

## Cài đặt
Tải ZIP trong releases/v4.5.1 và dùng trình quản lý mod của game để cài. Sao lưu save và ZIP bản cũ trước khi cập nhật. Giữ nguyên ID mod để tương thích save.

## Cập nhật
Mở mod > Tài Nguyên > Kiểm tra cập nhật. Có thể bật kiểm tra và cài tự động khi khởi động. Chỉ bản có chữ ký hợp lệ mới cài; bản cũ được sao lưu. Lưu game và tải lại trang để dùng bản mới. Nếu lỗi, dùng Khôi phục bản trước hoặc cài lại ZIP đã lưu. Nếu game đổi API hoặc kho mod, có thể phải cập nhật thủ công. Không đảm bảo hoạt động với mọi bản game tương lai.

## Thay đổi 4.5.1
- Khôi phục nhận toàn bộ từng phẩm cấp; lọc riêng Bất Diệt · Nghịch Thiên.
- Tìm tên có dấu hoặc không dấu, lọc phẩm, nhận từng món, phân trang; giữ Nhận tất cả.
- Tiêu hao bù đến số nhập, đồ không tiêu hao mỗi món một bản nếu chưa có.

## Thay đổi 4.5.0
- Hồng Mông Đạo Căn và Hỗn Độn Đạo Thể dùng ID cũ; hiệu ứng tăng dần x1.2, x1.5, x2, x3, x5, x10. Đạo thể giữ khuôn gốc, mở vùng theo cảnh giới và bổ sung huyệt 20–100%.
- Viên Mãn không gán các chỉ số gốc thành hàng triệu/hàng tỷ. Nút Khôi phục chỉ số gốc sửa giá trị cũ bất thường; nếu không có bản gốc thì ước lượng theo tiến độ tu luyện.
- Giữ chức năng trước của bản 4.4.0. Có thể cần khai mở lại đạo thể ở save cũ hoặc dùng nút khôi phục.
- Cập nhật qua manifest ECDSA P-256 kèm SHA-256. Không chứa khóa riêng.

## Đăng bản mới
Đặt tệp vào releases/vX.Y.Z, cập nhật phiên bản trong mod, tạo manifest bằng bộ ký riêng, sau đó đưa lên nhánh main. Không đăng khóa riêng.
