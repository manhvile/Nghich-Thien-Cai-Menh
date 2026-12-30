# Nghịch Thiên Cải Mệnh v4.9.0

Mod cho Vạn Kiếp Tu Tiên. Đối chiếu API bản 0.3.6e. Không phải bản game độc lập.

## Cài đặt
Tải ZIP trong releases/v4.9.0 và dùng trình quản lý mod của game để cài. Sao lưu save và ZIP bản cũ trước khi cập nhật. Giữ nguyên ID mod để tương thích save.

## Cập nhật
Mở mod > Tài Nguyên > Kiểm tra cập nhật. Có thể bật kiểm tra và cài tự động khi khởi động. Chỉ bản có chữ ký hợp lệ mới cài; bản cũ được sao lưu. Lưu game và tải lại trang để dùng bản mới. Nếu lỗi, dùng Khôi phục bản trước hoặc cài lại ZIP đã lưu. Nếu game đổi API hoặc kho mod, có thể phải cập nhật thủ công. Không đảm bảo hoạt động với mọi bản game tương lai.

## Thay đổi 4.9.0
- Bỏ hai nút Kiểm tra khả năng tiếp tục kiếp / Khôi phục kiếp dự phòng của game; không tự đổi save, nhận diện kiếp mới và hủy tác vụ cũ. Giữ nút khôi phục *phiên bản mod* của bộ cập nhật (không phải save).
- Ngừng đăng ký 841 món thêm từ các bản cũ (40 bảo vật + 200 vật phẩm theo hệ + 600 theo đạo + Vạn Ma Giáp Y). Giữ 12 món: hai châu, hai đan, Bảo Mệnh Phù, bảy món trang bị hàng dưới. Món cũ đã ngừng phát hành bị loại khỏi túi, lưới, bản mệnh, NPC, bộ lưu và danh sách kế thừa khi hook load/prune tương thích. Món gốc và 12 món giữ lại không bị chủ động xóa. Không thể giữ một món đã bị xóa khỏi danh mục; hãy xuất save trước khi cập nhật. Đồ đang sử dụng thuộc nhóm bị bỏ cũng sẽ mất, cấp lại bộ sau cập nhật.
- Bộ cấp trang bị ưu tiên phẩm, đạo và ba mục tiêu. Lần đầu một cấu hình chưa có preset vẫn tính một lượt giới hạn, các lần sau đọc bản nhớ (tối đa 40 bộ lưu trình duyệt), chỉ lắp nếu kiểm tra API thông mạch/điều kiện đạt. Không phải thư viện tính sẵn mọi tổ hợp: API kernel chạy trong game mới có thể kiểm chứng. Không khẳng định tối ưu toàn cục.
- Hai châu: mỗi điểm ma niệm/đạo tâm gốc = +1% tổng chỉ số có lợi; nhiều bản cộng tuyến tính, không tự tăng nguồn. Hệ số châu giới hạn 10^9 và kết quả giới hạn số nguyên an toàn; hộ thể giữ trần gốc. Tư chất tăng theo đại cảnh giới 2/3/5/8/12/20, nhân hiệu dụng, không ghi số giả vào chỉ số gốc. Huyệt theo bậc, không đổi kích thước khuôn.
- Bảo cụ hàng dưới dùng trường gốc và hook có công bố: thêm 150 ô so với mẫu, giá mua/bán, dụng cụ giảm liệu và xác suất thất bại, đan thêm 3, phù thêm 2 khi xác định được kết quả, phương tiện tăng tốc/tầm, dị hỏa tăng điểm và giảm phần hỏa độc phát sinh khi thôn phệ. Các hook tùy phiên bản; không giả định mọi mini-game đều được bảo đảm thắng.
- Thăng phẩm bản mệnh trong Nâng tối đa: chọn Tiên/Thần hoặc cường hóa Nghịch Thiên/Bất Diệt ×1,5; cấp cuối là cờ riêng của mod, vẫn lưu phẩm gốc Thần để không phá trần game. Không phải phẩm native 8 hoặc bảo đảm mang bản mệnh qua kiếp. Giữ văn và kinh nghiệm tế luyện.
- Kiểm thử mô phỏng: 9 bộ hồi quy; danh mục 3242 → 2401 (cùng bộ dữ liệu); Viên Mãn 45/40 loại trong túi Chính/Ma. Preset lặp giảm số phép tính kinh mạch 67 → 2. Chưa đo trên game live; có thể cần chỉnh hook sau bản cập nhật của game.

## Thay đổi 4.8.1
- Dọn trang bị dư ngay trong Tài Nguyên/Viên Mãn; có xem số loại/số bản và xác nhận xóa. Không cần cấp bộ lại. Tùy chọn dọn sau cấp trang bị thủ công/Viên Mãn được bật sẵn, vẫn hỏi xác nhận; Hủy giữ đồ dư và cấp bộ như cũ. Không tự xóa toàn bộ đồ dư khi tự nâng sau đột phá.
- Xóa công pháp, pháp khí, dụng cụ, trữ vật, phương tiện, dị hỏa không sử dụng, kể cả đồ cũ tự kiếm chưa khóa. Không xóa đồ đang lắp, bản mệnh/dị hỏa hiện tại, đồ khóa, đồ chọn kế thừa, bộ kinh mạch khác, chiêu học theo ngự linh, đồ chờ cất, đan, vật liệu, ID không xác định. Đăng ký Bảo lục đủ điều kiện trước khi xóa; giữ dữ liệu lĩnh ngộ. Sao lưu và khóa món muốn giữ trước khi dọn; không hoàn tác.
- Dồn lại thứ tự túi, thu gọn ô dư qua API nếu xác minh được; tránh duyệt tên toàn bộ danh mục khi không tìm kiếm và giảm số lần đọc state khi hiển thị danh mục. Không thay đổi công thức build hay giới hạn vật phẩm.
- Kiểm thử mô phỏng túi cũ 2056 loại xuống 90 loại, giảm 7918 ô trống; giữ nguyên đồ khóa/kế thừa/bộ khác/vật liệu/đan. Kiểm thử xác nhận/hủy dọn và cấp thủ công. Chưa đo hiệu năng thực tế trên thiết bị người dùng.

## Thay đổi 4.8.0
- Viên Mãn Chính/Ma: tối đa cảnh giới, nghề, ý cảnh và trang bị theo đạo; chỉ cấp món thực sự lắp ở kinh mạch/hàng trang bị, bản mệnh và dị hỏa. Thông thạo tối đa món được lắp; danh mục ứng viên đầy đủ chỉ tồn tại trong bản mô phỏng, không cấp cả kho. Nút Bách Nghệ riêng vẫn giữ chức năng cũ.
- Thêm đan dược từ Thần phẩm trở lên, bổ sung tới 99 mỗi loại (giữ nếu đã có nhiều hơn). Không cấp linh dược/vật liệu, đan thấp phẩm hoặc đồ dư. Cấp trang bị theo cảnh giới cũng không giữ món cấp thử không được đeo.
- Viên Mãn chỉ tạo và nâng đội ngự linh ra trận theo giới hạn game; giữ ngự linh đã sở hữu; nhận/nâng toàn bộ riêng ở Tài Nguyên. API ngự linh lỗi thì giữ đội cũ và báo, không chặn Viên Mãn.
- Lập kế hoạch từng lát trên bản sao readCtx (khi có API); ghi một giao dịch sau khi kiểm tra trạng thái. Không tự xóa đồ đã có từ các bản cũ. Dùng Thu gọn ô túi dư để giảm ô trống.
- Mô phỏng danh mục 3242 ứng viên/vật phẩm: 82 loại trong túi nhánh Chính, 70 nhánh Ma, gồm 13 loại đan và vật phẩm cũ; kiểm thử lặp, bảo toàn số lượng cũ, từ chối snapshot lỗi thời; 9 bộ hồi quy cũ đều qua. Chưa đo lag trực tiếp trên thiết bị/game live.

## Thay đổi 4.7.9
- Cấp đồ có thể chạy lặp lại ở cùng cảnh giới hoặc sau đột phá, tính lại từ cảnh giới và kinh mạch hiện tại. Nếu dữ liệu vừa đồng bộ, thử lại một lần với snapshot mới; không ghi trên snapshot đã lỗi thời. Khi đang tự nâng, nút cấp thủ công đợi lượt tự nâng xong.
- Tự nâng ưu tiên lấp ô mới mở thay vì giữ bộ có ít ô hơn; chỉ đánh dấu hoàn tất cấp bộ sau khi cấp thành công, không nhầm với cập nhật dị hỏa/bản mệnh.
- So sánh snapshot không phụ thuộc thứ tự khóa JSON; báo rõ lỗi tháo/lắp và xác nhận bộ mới trên state sau lệnh Dev. Giữ bộ cũ khi lỗi giao dịch. Không thay đổi công thức tính điểm trang bị.
- Kiểm thử mô phỏng sáu cảnh giới, ba mục tiêu, cấp lại cùng cảnh giới, cập nhật tự động, lỗi tháo đồ và thử lại, cùng tám bộ hồi quy cũ. Chưa tái hiện lỗi cụ thể trên game live của người dùng.
 
## Thay đổi 4.7.8
- Hồng Mông Đạo Căn: nhận diện phẩm cao nhất trong API kiểm tra linh căn, đáp ứng điều kiện Thiên linh căn, Biến dị và Ngũ hành; không bị tính là linh căn thấp. Đủ chín hệ, giữ ID, hệ chính và hệ số phát triển theo cảnh giới ×1,2–10; NPC sở hữu được phân loại Thiên kiêu. Sửa dữ liệu linh căn cũ khi nạp.
- Hỗn Độn Đạo Thể: đáp ứng điều kiện thể chất có lợi tương thích, không giả mạo huyết mạch, bệnh thể hoặc thể chất thử thách. Giữ khuôn kinh mạch và tiến trình mở huyệt. Không bỏ qua điều kiện tu vi, cảnh giới hoặc các điều kiện sự kiện khác.
- Kiểm thử mô phỏng các điều kiện ghép, kế thừa, dữ liệu lưu và hồi quy chức năng cũ; chưa xác nhận trực tiếp sự kiện cụ thể trên web game.

## Thay đổi 4.7.7
- Linh thú hóa hình học theo tối đa 3 chiêu tấn công của chủ từ cùng danh sách ứng viên cấp đồ Viên Mãn, lọc điều kiện đạo/cảnh giới và isStudySource của game. Ưu tiên chính xác đạo (vũ khí, tag hoặc món riêng của đạo), sau đó phù hợp hệ; lấy uy lực cao nhất, hòa thì xét hệ và hiệu quả.
- Khi nâng lại sau đổi đạo, thay chiêu học theo cũ bằng chiêu hợp đạo mới. Giữ ấn ký/trận văn không thể tán, giới hạn studyCap và tổng 4 ô chiêu; không thêm vật phẩm vào túi. Chiêu học theo giữ cơ chế uy lực và không có cấp chiêu theo API gốc. Ngự linh loại khác vẫn dùng kỹ năng thông thường như 4.7.6.
- Kiểm thử mô phỏng top 3, đổi đạo, giới hạn cảnh giới, API từ chối học, bảo toàn ấn ký, học đúng trần, dữ liệu gốc và 33 hồ sơ đạo có đủ 3 ứng viên. Chưa chạy trực tiếp trên game live.

## Thay đổi 4.7.6
- Nâng tối đa ngự linh: chọn chiêu chủ công cùng hệ tu của chủ (ý cảnh hệ, đạo đã chọn, kinh mạch đang dùng, hoặc linh căn), xếp theo uy lực, phạm vi, xuyên hộ thể và hồi chiêu. Đọc các ứng viên từ danh sách lĩnh ngộ/thôn phệ hợp lệ của game; không thực sự nuốt/mất con nào. Dùng chiêu phù hợp khác khi không đủ lựa chọn.
- Lấp ô chiêu/đặc tính, nâng bậc chiêu tối đa và dòng tốt tới phẩm Tiên hoặc phẩm cố định; giữ chiêu ấn ký, học theo chủ và trận văn đã lắp; bỏ dòng xấu/hết tác dụng. Giữ huyết mạch bậc 6, các chỉ số tối đa cũ. Dùng giới hạn gốc, báo nếu game không cung cấp đủ lựa chọn hợp lệ thay vì bịa ID.
- Đối chiếu API và mô phỏng 10 hệ × 6 loại, đủ 4 chiêu, 3 đặc tính và 4 dòng với danh sách hợp lệ mô phỏng; kiểm thử hồi quy nạp save, build và ngự linh. Chưa kiểm thử game trực tiếp, số lựa chọn có thể khác theo loài hoặc phiên bản.

## Thay đổi 4.7.5
- Sửa Nâng tối đa ngự linh: lấy APTITUDE_MAX thực từ API game (6 = Thánh huyết), thay vì REFINE_APTITUDE_MAX (4) và trần rút thường theo khuôn. Áp dụng linh thú, ngự thú, cổ trùng, khôi lỗi, thi khôi, quỷ hồn. Không thay tên, khuôn, hệ hoặc tạo thêm con khi chỉ chọn nâng cấp.
- Giữ cảnh giới, tu vi, ô chiêu, bậc chiêu, đặc tính và các nâng cấp riêng như phiên bản trước; không sửa giới hạn chung của game. Thông báo bậc tư chất sau nâng.
- Kiểm thử mô phỏng sáu loại, chọn riêng, nhận tất cả, JSON roundtrip, lặp lại không tạo trùng, kiểm thử hồi quy cấp đồ và nạp save. Chưa thử trực tiếp trong game live.

## Thay đổi 4.7.4
- Tối ưu bộ cấp trang bị: lưu hình học, giới hạn tìm kiếm, giữ kiểm tra hợp lệ và thông khí của game. Ba mục tiêu giữ nguyên. Bộ chọn là heuristic nên bố cục có thể khác bản cũ.
- Chia tính toán cấp trang bị thủ công/tự động theo đại cảnh giới thành lát ngắn, khóa bấm trùng và hủy nếu nhân vật đổi trước khi áp dụng. Một lần commit, không ghi save mỗi phương án.
- Không mở cả nghìn ô túi theo danh mục mỗi khi cấp đồ, không tự thu nhỏ túi hiện tại. Tài Nguyên > Thu gọn ô túi dư là tùy chọn riêng, kiểm tra giữ mọi món.
- Mô phỏng 48 ô mở: 2,375/7,989/6,542 giây xuống 0,453/0,642/0,728 giây (Tu Luyện/Phá Cảnh/Chiến Đấu); cả ba lấp đủ 48 ô, điểm nghịch 0. Mô phỏng 80 ô: lấp đủ 80. Kiểm tra chặn bấm trùng, trạng thái cũ, thu gọn túi, các test hồi quy 600 vật phẩm và 90 tổ hợp. Không đo trên Android hoặc game live; thao tác áp dụng cuối vẫn phụ thuộc engine game.

## Thay đổi 4.7.3
- Gộp chức năng Bách Nghệ Viên Mãn: nghề, bí phương, tâm đắc được phép, 7 nhóm mini-game, ý cảnh và công pháp. Dùng giới hạn gốc.
- Xóa nút tự xếp kinh mạch riêng; dùng Cấp trang bị theo cảnh giới và ba mục tiêu. Giữ danh mục 600 chí bảo cũ, ưu tiên hiệu quả và phẩm phù hợp. Không ép nghịch hệ; tìm kiếm heuristic, không bảo đảm tối ưu tuyệt đối.
- Bỏ các bản trang bị cũ thực sự bị thay sau khi lắp thành công, không xóa số dư riêng, đồ khóa, đồ đã chọn kế thừa hoặc đồ còn dùng trong bộ kinh mạch khác. Hàng dưới cũng áp dụng.
- Đánh giá bản mệnh/dị hỏa khi đột phá đại cảnh giới, không tự max tế luyện. Có mục Nâng tối đa riêng gồm bản mệnh, dị hỏa, linh thú, ngự thú, cổ trùng, khôi lỗi, thi khôi, quỷ hồn. Chỉ nâng nhóm đang sở hữu và được chọn.
- Tài nguyên có nhập linh thạch và nhận ngự linh theo tên, loại, cảnh giới khuôn hoặc tất cả. Ngự Linh Viên Mãn nhận và nâng toàn bộ sáu loại, không tạo trùng khuôn/loại.
- Vong Xuyên: ghi Bảo lục theo API gốc, đăng ký danh mục sớm, giữ lựa chọn Bất Diệt hợp lệ qua migration và kiểm tra danh sách ở lúc tạo kiếp. Không mở thêm ô kế thừa hoặc áp dụng bù đồ trong kiếp Tuyệt Mệnh. Phụ thuộc hook của phiên bản game; không bảo đảm cứu đồ đã mất ở kiếp cũ, không phục nguyên dữ liệu biến thể mà game đã loại bỏ.
- Kiểm thử mô phỏng 5 lần chuyển kiếp, 3 lần nạp lại, 600 định nghĩa và 90 tổ hợp đạo/mục tiêu, dọn đồ có hoàn tác, nhận và nâng riêng 6 loại, tâm đắc, đổi dị hỏa. Chưa chạy trên thiết bị Android/game live. Sao lưu trước khi dùng.

## Thay đổi 4.7.2
- Hotfix lỗi nạp save 0.3.6e: hook syncGridShape trước pha ready dùng Content do game truyền vào. Không đọc tuTien.content trước ready; giữ nguyên khuôn gốc và dữ liệu cũ.
- Sửa giá grade 8 vượt 30000 và linh lực vượt 1.25 của chiêu. Giữ cả 600 ID và hình dạng.
- Khôi phục chỉ khi có bản lưu dự phòng của game; không tự ghi đè. Không bảo đảm khôi phục save đã bị game cách ly hoặc hỏng.
- Kiểm thử mô phỏng ba lần nạp lại, đồng bộ kinh mạch trước ready và 90 tổ hợp build. Chưa thử trên thiết bị Android thực tế.

## Thay đổi 4.7.1
- Sửa lỗi nội dung ghi nhận trên game 0.3.6e: Phá giáp/Hàn 5–15%, Suy yếu mục rữa 20–30%, Bất khuất hồi chiêu từ 3 hiệp, xác suất gốc hiệu ứng hại tối đa 85%. Giữ 600 ID, hình dạng và phẩm.
- Kiểm tra 600 định nghĩa theo các quy tắc xuất hiện trong log. Dùng khai báo chính thức, không tự tạo lại món mới nếu game đã từ chối; hiển thị cảnh báo.
- Hồ sơ chọn đồ riêng cho 30 đạo/build và ba mục tiêu. Xét nhánh ý cảnh đang thực sự hoạt động, vũ khí, hiệu ứng, nội tại, ngự linh, lượng phù/trận bàn đang có. Không tự đổi nhánh ý cảnh.
- Tăng cộng hưởng đặc trưng, ví dụ tích/tiêu Hàn, tích/tiêu Phá giáp, Dẫn bạo và huyết nguyên. Bản mệnh đúng đạo trong danh mục hợp lệ của game; nếu không có thì giữ cũ hoặc để trống.
- Chức năng Viên Mãn giữ đủ linh thú/cổ trùng cũ; ưu tiên ngự linh đúng loại của đạo đã chọn nếu danh mục và API cho phép.
- Kiểm thử mô phỏng bằng danh mục và hợp đồng API đã có, chưa chạy trình kiểm tra thực tế của app Android. Không đảm bảo mọi quy tắc mới của game đã được tái hiện; sao lưu kiếp trước khi cài.
- Chưa thay đổi khóa Tỉ thí.

## Thay đổi 4.7.0
- Đăng ký nội dung mod sớm qua API và các hook khả dụng trước khi game kiểm tra ID save. Giữ nguyên ID cũ, bổ sung kiểm tra save/khôi phục dự phòng. Nếu game không cung cấp hook cần thiết sẽ báo lỗi; không bảo đảm cứu được save đã mất dữ liệu.
- Thêm 600 chí bảo Bất Diệt · Nghịch Thiên thuộc 30 đạo/build (10 món một ô và 10 món hai ô mỗi đạo), dùng từ Phàm Nhân. Giữ 200 món trước đó và các món cũ.
- Chọn bản mệnh phù hợp đạo thống, thần binh đúng loại vũ khí; bảo toàn bản mệnh đã tế luyện, có nút đổi riêng kèm xác nhận. Dùng giới hạn bản mệnh gốc của game.
- Ba kiểu build xét khí mạch, huyệt, tương sinh/khắc, nội tại, chiêu hỗ trợ, trạng thái và combo; ưu tiên đồ Nghịch Thiên hợp đạo. Ma đạo giữ cặp nghịch có ích cho tà công, không ưu tiên nghịch vô ích. Tìm kiếm heuristic, không bảo đảm tối ưu toàn cục.
- Kiểm thử mô phỏng với danh mục 0.3.6d và tài liệu API 0.3.6e: sáu cảnh giới, ba mục tiêu, bản mệnh kiếm, tương tác bị động, 600 vật phẩm và ba lần nạp save. Chưa kiểm thử trực tiếp trên trình duyệt game mới nhất.
- Khuyến nghị sao lưu save và bản mod cũ trước khi cài. Nếu lỗi khi nạp kiếp, thử chức năng dự phòng của game; không vội tạo kiếp mới.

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
