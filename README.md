# Nghịch Thiên Cải Mệnh v4.6.1

Mod cho Vạn Kiếp Tu Tiên. Đối chiếu API bản 0.3.6e. Không phải bản game độc lập.

## Cài đặt
Tải ZIP trong releases/v4.6.1 và dùng trình quản lý mod của game để cài. Sao lưu save và ZIP bản cũ trước khi cập nhật. Giữ nguyên ID mod để tương thích save.

## Cập nhật
Mở mod > Tài Nguyên > Kiểm tra cập nhật. Có thể bật kiểm tra và cài tự động khi khởi động. Chỉ bản có chữ ký hợp lệ mới cài; bản cũ được sao lưu. Lưu game và tải lại trang để dùng bản mới. Nếu lỗi, dùng Khôi phục bản trước hoặc cài lại ZIP đã lưu. Nếu game đổi API hoặc kho mod, có thể phải cập nhật thủ công. Không đảm bảo hoạt động với mọi bản game tương lai.

## Thay đổi 4.6.1
- Viên Mãn > Cấp trang bị theo cảnh giới: chọn Chính/Ma, đạo thống và mục tiêu Tu Luyện, Phá Cảnh hoặc Chiến Đấu.
- Cấp trực tiếp Nghịch Thiên phù hợp không cần có trong túi, ngay khi Phàm Nhân có thể lắp theo luật mod. Phẩm thường mới cấp vẫn xét cảnh giới; đồ đã sở hữu dùng được cũng xét.
- Tu Luyện ưu tiên tâm pháp và tốc độ tu luyện; Phá Cảnh ưu tiên hiệu ứng đột phá; Chiến Đấu ưu tiên đấu pháp, sát thương, khống chế, thủ/hồi phục. So sánh hiệu quả có tính hệ, đạo, phẩm, hình dạng, huyệt và thông khí; tìm theo nhiều phương án heuristic, không bảo đảm tối ưu toàn cục.
- Tự nâng cấp theo mục tiêu đã chọn, không tự thay bộ nếu phương án mới không tốt hơn theo điểm build. Không tự thay bản mệnh/dị hỏa đã luyện.
- Kiểm thử mô phỏng trên dữ liệu danh mục 0.3.6d và API đã đối chiếu 0.3.6e; kiểm qua sáu cảnh giới và ba mục tiêu. Chưa kiểm thử chơi trực tiếp trên thiết bị.
- Giữ các tính năng và ID bản 4.6.0.

## Thay đổi 4.6.0
- Viên Mãn: Cấp và tự trang bị theo cảnh giới, chọn Chính/Ma và phái. Phẩm chuẩn Phàm Nhân Hoàng, Luyện Khí Huyền, Trúc Cơ Địa, Kim Đan Thiên, Nguyên Anh Tiên, Hóa Thần Thần/Nghịch Thiên. Chọn theo phù hợp hệ, đạo, phẩm và hiệu quả; giữ cảnh giới, tu vi, đường tu. Không tự phá bản mệnh/dị hỏa đã luyện. Nếu cảnh giới chưa có vật phẩm hợp lệ thì để trống.
- Tự nâng cấp trang bị sau đột phá đại cảnh giới (tùy chọn, mặc định tắt, khi rảnh, không ép đổi đạo). Nếu báo lỗi có thể bấm cấp thủ công.
- Bách Nghệ Viên Mãn: 7 nhóm mini-game (cờ, ô ăn quan, câu cá, sòng, trò trẻ nhỏ, việc vặt, âm luật). Dùng kỹ năng tối đa trong phạm vi mini-game mới, không sửa thông số cơ thể, luật thưởng hoặc ép thắng. Cần nhạc cụ và điều kiện sẵn có của game.
- Tái thiết kế 200 pháp bảo mới và 40 pháp bảo một ô cũ, giữ ID và kích thước. Có chiêu tấn công, khống chế, hồi phục, phòng thủ và hiệu ứng theo hệ. Không còn nhóm cũ chỉ khác tên và chỉ số. Hệ số uy lực đã cân lại; vật phẩm vẫn tự dẫn khí.
- Cầu tự: x3 tỷ lệ gốc (tối đa 100%), cooldown 1 năm, bỏ ngưỡng tuổi cao của người chơi/đạo lữ cho hành động cầu tự. Vẫn đủ 18 tuổi, khác giới, vị trí, trạng thái, mang thai theo luật gốc.
- Cập nhật: thông báo tiến trình rõ hơn; giữ chữ ký và khóa công khai cũ. Chưa kiểm chứng cập nhật trực tiếp trên thiết bị người dùng.
- Kiểm thử mô phỏng dựa trên API 0.3.6e và danh mục 0.3.6d; chưa chơi hoàn chỉnh trên web.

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
