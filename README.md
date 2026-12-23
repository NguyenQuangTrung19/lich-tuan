# Lịch tuần

**[Mở Lịch tuần trên web](https://nguyenquangtrung19.github.io/lich-tuan/)**

Ứng dụng giúp Thường trực Đảng ủy xã Hòa Hội lập lịch công tác từ giấy mời, công văn Word và PDF. Ứng dụng nhận dạng chữ tiếng Việt trên bản scan, hỗ trợ quản lý sáu danh mục và xuất bảng lịch Word khổ A4 ngang.

## Dùng trên web

Mở đường dẫn trên bằng Edge hoặc Chrome. Tệp Word, PDF và ảnh quét được xử lý trong trình duyệt. Trang web dùng chung một địa chỉ công khai, còn lịch và danh mục lưu riêng trên từng trình duyệt. Dữ liệu không tự đồng bộ giữa các thiết bị.

Nếu trước đây dùng tệp HTML ngoại tuyến, hãy xuất từng tuần ra Word ở bản cũ rồi bấm **Nhập tệp** trên web để nhập lại. Cách này chuyển các cuộc họp và phân công đã ghi trong lịch. Danh mục tùy chỉnh cần được tạo riêng trên web.

## Dùng ngoại tuyến và lập lịch

1. [Tải bản trống (.zip)](https://github.com/NguyenQuangTrung19/lich-tuan/raw/refs/heads/main/LichTuan.zip), giải nén và mở `LichTuan.html` bằng Microsoft Edge hoặc Chrome bản mới. Không cần cài đặt hay đăng nhập.
2. Bấm **Nhập tệp** hoặc kéo thả một hay nhiều văn bản Word `.docx` hoặc PDF, tối đa 30 MB mỗi tệp. Lưu lại Word `.doc` thành `.docx` trước khi nhập. Ứng dụng tự nhận dạng chữ tiếng Việt (OCR) trên các trang PDF scan, kể cả khi cùng tệp có trang chứa chữ chọn được.
3. Chọn từng dòng trong danh sách hoặc dùng hai mũi tên để đối chiếu từng mục với văn bản gốc. Đánh dấu những mục muốn thêm, sửa tiêu đề, ngày, giờ bắt đầu, địa điểm rồi bấm **Thêm vào lịch**. Mốc chuẩn bị và nội dung tương tự cùng giờ được bỏ chọn sẵn. Khi nhập nhiều tuần, trang mở tuần của mục đầu tiên đã chọn.
4. Dùng **Bảng tuần** để xem theo buổi hoặc **Danh sách** để đọc đầy đủ tiêu đề và địa điểm. Trên điện thoại, chế độ **Gọn** giới hạn tiêu đề ở hai dòng. Bấm một ngày để lọc, bấm **Cả tuần** để bỏ lọc. Dùng hai mũi tên để chuyển tuần hoặc bấm số tuần để mở lịch tháng. Nhấn `/` để tìm trong tuần, có thể gõ không dấu.
5. Bấm một cuộc họp để sửa, phân công hoặc xóa. Dùng **Thêm lịch** để nhập thủ công. Dấu **+** trong ô của bảng tuần điền sẵn ngày và giờ gợi ý theo buổi (08:00, 14:00 hoặc 19:00). Có thể sửa giờ trước khi lưu.
6. Bấm **Xuất Word**, kiểm tra số tuần, ngày lập và người ký. **Tải Word** xuất cả tuần đang chọn, kể cả các mục tạm ẩn khi tìm kiếm. Mẫu A4 ngang có 9 cột, giữ sẵn phần nơi nhận và chức danh Phó Chánh Văn phòng. Kiểm tra lại trước khi phát hành. Muốn có PDF, mở kết quả trong Word rồi chọn lưu dưới dạng PDF.

Ứng dụng nhận dạng theo mẫu câu tiếng Việt. Với khoảng giờ, bảng lấy giờ bắt đầu. Tuần bắt đầu từ thứ Hai, số tuần tính từ thứ Hai đầu tiên của năm và có thể chỉnh qua nút ba chấm. PDF dạng bảng phù hợp nhất khi có khung kẻ rõ như mẫu 9 cột. Bản Word gốc giữ cấu trúc các cột tốt nhất. Luôn đối chiếu khi văn bản xuống dòng, có nhiều mốc thời gian hoặc bố cục khác mẫu.

### Chọn và quản lý danh mục

- Bấm **Danh mục** trên đầu trang. Chọn một trong sáu danh mục, nhập tên rồi bấm **Thêm**. Bấm biểu tượng bút để sửa và **Lưu**, hoặc thùng rác để xóa. Ô tìm kiếm hỗ trợ gõ không dấu.
- Khi thêm, sửa hoặc duyệt lịch nhập từ tệp, bấm mũi tên trong ô **Địa điểm**. Mở **Phân công và thành phần tham dự** để chọn các trường còn lại. Trong mỗi danh sách có nút **Quản lý danh sách**. Nếu tên chưa có, gõ vào ô tìm kiếm rồi bấm **Thêm** để lưu và chọn ngay.
- Địa điểm và chủ trì chọn một mục. Thành phần tham dự, cơ quan chuẩn bị, LĐVP và CVVP cho phép chọn nhiều mục. Bấm lại để bỏ chọn, bấm **Xong** để đóng danh sách. Cũng có thể nhập trực tiếp nội dung dùng riêng cho cuộc họp.
- Các danh mục lưu trong trình duyệt trên máy. Lần đầu mở phiên bản này, một số lựa chọn ngắn được lấy từ lịch hiện có. Đổi tên hoặc xóa mục không thay đổi nội dung cuộc họp đã lưu. Tệp Word chứa các giá trị đã dùng cho từng cuộc họp, không chứa toàn bộ danh mục.

### Nhập giấy mời và công văn scan

- Để mặc định khi nhập. Nếu PDF có lớp chữ bị lỗi hoặc bỏ sót nội dung, bấm mũi tên cạnh **Nhập tệp**, đánh dấu **Luôn dùng OCR cho PDF** và chọn lại tệp. Bỏ dấu tích khi quay về chế độ tự động.
- Theo dõi số trang trên thanh tiến trình. **Hủy nhập** dừng cả đợt trước khi ghi vào lịch. Đọc ảnh mất nhiều thời gian hơn đọc văn bản.
- Mở **Văn bản OCR** để xem phần chữ máy đọc được theo từng trang. Kiểm tra tiêu đề, ngày, giờ và tên riêng với bản gốc. Với mục báo OCR chưa rõ, hãy đánh dấu và sửa thông tin trước khi thêm.
- Dùng bản quét đúng chiều, rõ chữ, tốt nhất khoảng 200–300 dpi. Bản mờ, chữ viết tay, dấu mộc che nội dung và bảng nhiều cột có thể bị nhận sai. Với lịch dạng bảng, ưu tiên bản Word.

Dữ liệu lưu trong trình duyệt đang dùng, không tự đồng bộ với máy khác. OCR chạy ngay trên máy. Chỉ các mục đã duyệt được lưu vào lịch, không lưu toàn bộ bản quét hay văn bản OCR vào dữ liệu lịch. Dùng một cửa sổ để chỉnh sửa. Xuất Word từng tuần để sao lưu trước khi đổi máy, đổi vị trí tệp, chuyển trình duyệt hoặc xóa dữ liệu duyệt web. Để phục hồi, nhập lại bảng Word đã xuất. Các thay đổi không ghi vào tệp HTML hay tài liệu nguồn.

## Phát triển

GitHub Actions chạy kiểm thử và tạo bản trống sau mỗi lần đẩy mã lên nhánh `main`. GitHub Pages chỉ nhận bản dựng `dist/LichTuan.html` dưới tên `index.html`. Không đưa tài liệu nội bộ hay bản có dữ liệu mẫu lên Git.

Mở PowerShell trong thư mục gốc của kho `lich-tuan`, dùng Node.js 22.20 trở lên và npm.

```powershell
npm ci
npm test
npm run build
npm run test:browser
```

Lệnh cuối dùng Microsoft Edge để thử ngoại tuyến. Tệp `index.html` là đầu vào của trình đóng gói. Mở `dist/LichTuan.html` sau khi build. Chạy `npm run package` để cập nhật bản trống `LichTuan.zip` không kèm dữ liệu lịch. Tệp `mau.docx` đã bỏ lịch cá nhân, tên người ký và thông tin tác giả. Không thay trực tiếp bằng một công văn. Khi sửa mẫu cần giữ các vị trí `{{week}}`, `{{issue}}`, `{{signer}}` và một hàng 9 ô sau hai hàng tiêu đề của bảng thứ hai.

Để tạo bản riêng cho nội bộ, chạy `node build.mjs tmp/week.json` với mảng JSON gồm các trường `date` (YYYY-MM-DD), `time` (HH:mm), `title` và các trường tùy chọn `place`, `chair`, `guests`, `prepare`, `lead`, `staff`. Dữ liệu sẽ nằm trực tiếp trong bản HTML đó kể cả khi xóa lịch trên giao diện. Giữ dữ liệu và các bản dựng nội bộ ngoài Git.
