# Lịch tuần

**[Mở Lịch tuần trên web](https://nguyenquangtrung19.github.io/lich-tuan/)**

Ứng dụng giúp Thường trực Đảng ủy xã Hòa Hội lập lịch công tác từ giấy mời, công văn Word và PDF. Ứng dụng nhận dạng chữ tiếng Việt trên bản scan, hỗ trợ quản lý sáu danh mục và xuất bảng lịch Word và PDF khổ A4 ngang.

## Dùng trên web

Mọi người mở trang chính đều xem được lịch chung. Trang tự kiểm tra thay đổi mỗi 10 giây khi đang hiển thị. Chọn **Làm mới** để kiểm tra ngay hoặc **Tuần có lịch** để chọn tuần khác.

1. Trên máy soạn, mở [**Soạn lịch**](https://nguyenquangtrung19.github.io/lich-tuan/#soan), nhập mã quản trị và chọn **Đăng nhập**. **Ghi nhớ đăng nhập trên máy này** duy trì phiên qua các lần mở trình duyệt. Phiên hết hạn sau khoảng 30 ngày không hoạt động. Trên máy dùng chung, bỏ dấu chọn và **Đăng xuất** khi làm xong.
2. Bấm **Lưu lịch** khi thêm hoặc sửa một cuộc họp. Khi nhập Word hay PDF, duyệt các mục rồi bấm **Lưu lên lịch chung**. Các thay đổi và thao tác xóa áp dụng trực tiếp cho tất cả người xem. Địa điểm và phân công cũng hiển thị công khai. Tệp nguồn, tên tệp và toàn bộ phần chữ OCR chỉ được xử lý trên máy.
3. Kiểm tra trạng thái **Đã lưu lên lịch chung**. Nếu mất mạng, giữ nguyên cửa sổ nhập liệu và bấm lưu lại khi có kết nối. Nếu máy khác đã sửa cùng tuần, đối chiếu thay đổi trước khi tải lại và nhập lại phần cần sửa.
4. Nếu đã nhập lịch trước khi có tự động đồng bộ, mở **Lịch cũ** trên chính máy và trình duyệt đã nhập. Kiểm tra từng mục rồi bấm **Lưu lên lịch chung** một lần. Đăng nhập không tự gửi bản nháp cũ lên mạng.

Giữ kín mã quản trị. Trình duyệt sử dụng mã phiên riêng cho các lần lưu.

Nếu trước đây dùng tệp HTML ngoại tuyến, hãy xuất từng tuần ra Word ở bản cũ rồi bấm **Nhập tệp** trên web để nhập lại. Cách này chuyển các cuộc họp và phân công đã ghi trong lịch. Danh mục của tệp ngoại tuyến vẫn nằm trên máy đã dùng để mở tệp đó.

## Dùng ngoại tuyến và lập lịch

1. [Tải bản trống (.zip)](https://github.com/NguyenQuangTrung19/lich-tuan/raw/refs/heads/main/LichTuan.zip), giải nén và mở `LichTuan.html` bằng Microsoft Edge hoặc Chrome bản mới. Không cần cài đặt hay đăng nhập.
2. Bấm **Nhập tệp** hoặc kéo thả một hay nhiều văn bản Word `.docx` hoặc PDF, tối đa 30 MB mỗi tệp. Giữ **Ctrl** hoặc **Shift** để chọn nhiều tệp, hoặc kéo thả cả nhóm vào trang. Lưu lại Word `.doc` thành `.docx` trước khi nhập. Ứng dụng tự nhận dạng chữ tiếng Việt (OCR) trên các trang PDF scan, kể cả khi cùng tệp có trang chứa chữ chọn được.
3. Chọn từng dòng trong danh sách hoặc dùng hai mũi tên để đối chiếu từng mục với văn bản gốc. Đánh dấu những mục muốn thêm, sửa tiêu đề, ngày, giờ bắt đầu, địa điểm rồi bấm **Thêm vào lịch**. Mục **Bổ sung số CV** được chọn sẵn nếu ngày, giờ và tiêu đề khớp với một cuộc họp còn thiếu số. Khi lưu, ứng dụng chỉ bổ sung số công văn, giữ nguyên tiêu đề, trạng thái và phân công. Các bản trùng được bỏ qua. Nếu lịch đã có số khác hoặc khớp nhiều cuộc họp, kiểm tra trực tiếp lịch cũ. Nếu các tệp có số khác nhau cho cùng một cuộc họp, chỉ chọn bản có số đúng. Mốc chuẩn bị được bỏ chọn sẵn. Khi nhập nhiều tuần, trang mở tuần của mục đầu tiên đã chọn.
4. Dùng **Bảng tuần** để xem theo buổi hoặc **Danh sách** để đọc đầy đủ tiêu đề và địa điểm. Trên điện thoại, chế độ **Gọn** giới hạn tiêu đề ở hai dòng. Bấm một ngày để lọc, bấm **Cả tuần** để bỏ lọc. Dùng hai mũi tên để chuyển tuần hoặc bấm số tuần để mở lịch tháng. Nhấn `/` để tìm trong tuần, có thể gõ không dấu.
5. Bấm một cuộc họp để sửa, phân công hoặc xóa. Dùng **Thêm lịch** để nhập thủ công. Dấu **+** trong ô của bảng tuần điền sẵn ngày và giờ gợi ý theo buổi (08:00, 14:00 hoặc 19:00). Giờ dùng định dạng 24 giờ từ **00:00** đến **23:59**. Bấm biểu tượng đồng hồ để chọn giờ và phút, hoặc nhập `1400` để điền `14:00`. Khi nhập tài liệu, `2:00 PM` và `2 giờ chiều` được đọc là `14:00`. Nếu thiếu thông tin về buổi, `2:00` được hiểu là `02:00`.
6. Kiểm tra **Số công văn** khi duyệt tệp. Ứng dụng tìm số và ký hiệu ở đầu văn bản Word, PDF hoặc bản scan. Với PDF ký số, ứng dụng đọc cả số được chèn riêng vào ô số văn bản. Nếu bản Word chưa có số, hãy nhập PDF đã đóng dấu hoặc chọn cả hai tệp cùng lúc. Ứng dụng đối chiếu tiêu đề, ngày, giờ và ký hiệu để bổ sung số khi các bản khớp nhau và có duy nhất một số phù hợp. Nếu thiếu số hoặc nhận dạng sai, có thể nhập hoặc sửa trực tiếp. Lịch và bản xuất tự thêm phần dẫn sau tiêu đề, ví dụ **Họp giao ban (Theo 123-CV/ĐU)**.
7. Lịch mặc định là **Sắp diễn ra** (xanh dương), chuyển sang **Đang diễn ra** (xanh lá) khi đến giờ họp và **Đã diễn ra** (xám) lúc 00:00 ngày hôm sau theo giờ Việt Nam. Hội nghị cả ngày không ghi giờ khai mạc bắt đầu lúc 00:00 ngày họp. Trạng thái tự cập nhật khi trang đang mở hoặc khi đổi ngày, giờ họp. Lịch **Tạm hoãn** (đỏ) giữ nguyên cho đến khi người soạn bỏ hoãn và lưu. Quy tắc áp dụng cho cả lịch cũ và lịch mới.
8. Bấm **Xuất lịch**, kiểm tra số tuần, ngày lập và người ký rồi chọn **Tải Word** hoặc **Tải PDF**. Bản xuất gồm cả tuần đang chọn, kể cả các mục tạm ẩn khi tìm kiếm. Mẫu A4 ngang giữ 9 cột, phần nơi nhận và chức danh Phó Chánh Văn phòng. Chỉ lịch **Tạm hoãn** có chữ đỏ trên nền đỏ nhạt. Ba trạng thái còn lại dùng chữ đen trên nền trắng. Giữ nguyên nền đỏ nhạt để ứng dụng nhận diện lịch tạm hoãn khi nhập lại bảng. Kiểm tra lại trước khi phát hành.

**Hội nghị cả ngày.** Khi thêm, sửa hoặc duyệt lịch, đánh dấu **Cả ngày** bên cạnh **Nội dung công tác**. Có thể để trống giờ bắt đầu hoặc nhập giờ khai mạc. Bảng tuần hiển thị một mục trải ngang hai buổi sáng và chiều. Word và PDF chỉ ghi một lần ở buổi sáng và thêm **(Cả ngày)** vào cuối nội dung công tác. Ví dụ, nhập số công văn `GM số 489-GM/ĐU` và để trống giờ để xuất nội dung sau.

> Tham dự Hội nghị toàn quốc tổng kết công tác Tổ chức xây dựng Đảng năm 2026 (Theo GM số 489-GM/ĐU) (Cả ngày)

Ứng dụng nhận dạng theo mẫu câu tiếng Việt. Với khoảng giờ, bảng lấy giờ bắt đầu. Tuần bắt đầu từ thứ Hai, số tuần tính từ thứ Hai đầu tiên của năm và có thể chỉnh qua nút ba chấm. PDF dạng bảng phù hợp nhất khi có khung kẻ rõ như mẫu 9 cột. Bản Word gốc giữ cấu trúc các cột tốt nhất. Luôn đối chiếu khi văn bản xuống dòng, có nhiều mốc thời gian hoặc bố cục khác mẫu.

### Chọn và quản lý danh mục

- Bấm **Danh mục** trên đầu trang. Chọn một trong sáu danh mục, nhập tên rồi bấm **Thêm**. Bấm biểu tượng bút để sửa và **Lưu**, hoặc thùng rác để xóa. Ô tìm kiếm hỗ trợ gõ không dấu.
- Khi thêm, sửa hoặc duyệt lịch nhập từ tệp, bấm mũi tên trong ô **Địa điểm**. Mở **Phân công và thành phần tham dự** để chọn các trường còn lại. Trong mỗi danh sách có nút **Quản lý danh sách**. Nếu tên chưa có, gõ vào ô tìm kiếm rồi bấm **Thêm** để lưu và chọn ngay.
- Địa điểm và chủ trì chọn một mục. Thành phần tham dự, cơ quan chuẩn bị, LĐVP và CVVP cho phép chọn nhiều mục. Bấm lại để bỏ chọn, bấm **Xong** để đóng danh sách. Cũng có thể nhập trực tiếp nội dung dùng riêng cho cuộc họp.
- Trên web, 6 danh mục dùng chung cho các máy đăng nhập quản trị. Thêm, sửa, xóa hoặc thêm nhanh trong ô chọn đều lưu ngay. Mỗi máy đang mở trang soạn kiểm tra thay đổi sau mỗi 10 giây và khi mở danh sách. Nếu mất mạng, kiểm tra thông báo rồi thử lưu lại.
- Khi mở **Soạn lịch** lần đầu sau khi nâng cấp trên mỗi trình duyệt đã dùng, các mục cũ được gộp tự động. Tên trùng được bỏ qua. Tên đã xóa hoặc thay đổi trên máy khác không tự xuất hiện lại. Nếu hai máy cùng sửa một mục, ứng dụng yêu cầu kiểm tra lại danh sách.
- Chỉ quản trị viên truy cập được toàn bộ danh mục. Người xem chỉ thấy các giá trị đã ghi vào lịch. Đổi tên hoặc xóa mục không thay đổi nội dung cuộc họp đã lưu. Tệp Word chỉ chứa giá trị đã dùng cho từng cuộc họp.

### Nhập giấy mời và công văn scan

- Với số công văn, ngày hoặc giờ viết tay, bấm mũi tên cạnh **Nhập tệp**, chọn **PDF có số viết tay** trước khi mở tệp. Ứng dụng đọc hai lần, tăng tương phản và thử tách các chữ số bút xanh rời nhau. Lần đọc thứ hai mất thêm thời gian và có thể nhầm nét dính, chữ số bị gạch, bóng mờ hoặc dấu mộc. Bỏ chọn chế độ này khi quay lại tài liệu in.
- Bấm **Xem PDF gốc**, chuyển trang, phóng to và đối chiếu các số. Nếu kết quả khác nhau, kiểm tra cảnh báo và cả hai phần **Văn bản OCR**. Khi chỉ có một trang và một cuộc họp, phần mềm có thể gợi ý bổ sung giá trị còn thiếu. Đánh dấu từng mục cần đối chiếu để sửa rồi lưu. **Chọn tất cả** bỏ qua các mục này. Tệp và ảnh xem trước chỉ được xử lý trên máy.
- Để mặc định khi nhập. Nếu PDF có lớp chữ bị lỗi hoặc bỏ sót nội dung, bấm mũi tên cạnh **Nhập tệp**, đánh dấu **Luôn dùng OCR cho PDF** và chọn lại tệp. Bỏ dấu tích khi quay về chế độ tự động.
- Theo dõi số trang trên thanh tiến trình. **Hủy nhập** dừng cả đợt trước khi ghi vào lịch. Đọc ảnh mất nhiều thời gian hơn đọc văn bản.
- Mở **Văn bản OCR** để xem phần chữ máy đọc được theo từng trang. Kiểm tra tiêu đề, ngày, giờ và tên riêng với bản gốc. Với mục báo OCR chưa rõ, hãy đánh dấu và sửa thông tin trước khi thêm.
- Dùng bản quét đúng chiều, rõ chữ, tốt nhất khoảng 200–300 dpi. Bản mờ, chữ viết tay, dấu mộc che nội dung và bảng nhiều cột có thể bị nhận sai. Với lịch dạng bảng, ưu tiên bản Word.

Bản HTML ngoại tuyến chỉ lưu lịch và danh mục trong trình duyệt đang dùng. OCR chạy ngay trên máy. Chỉ các mục đã duyệt được lưu vào lịch, không lưu toàn bộ bản quét hay văn bản OCR vào dữ liệu lịch. Dùng một cửa sổ để chỉnh sửa. Xuất Word từng tuần để sao lưu trước khi đổi máy, đổi vị trí tệp, chuyển trình duyệt hoặc xóa dữ liệu duyệt web. Để phục hồi, nhập lại bảng Word đã xuất. Các thay đổi không ghi vào tệp HTML hay tài liệu nguồn.

## Dịch vụ đồng bộ

GitHub Pages phục vụ giao diện. Cloudflare Worker trong `share-worker.mjs` đọc và ghi lịch vào D1. Dịch vụ chỉ nhận các trường lịch và danh mục cho phép, lưu phiên quản trị dưới dạng mã băm kèm hạn dùng. Danh mục và lịch nằm ở hai bảng riêng. Dịch vụ ghi nhận tên đã chỉnh sửa để tránh nhập lại giá trị cũ khi gộp dữ liệu từ trình duyệt khác. Mỗi lần cập nhật cần đúng phiên bản hiện có. Mỗi tuần giới hạn 500 mục và 512.000 byte JSON.

Để tự triển khai, cài Wrangler 4 trong dự án hoặc đặt biến môi trường `WRANGLER_JS` trỏ tới `wrangler/bin/wrangler.js`, sau đó đăng nhập Wrangler và chạy `node deploy-share.mjs`. Giữ kín và sao lưu thư mục `deployment/` chứa mã quản trị và cấu hình triển khai. Dùng đúng tài khoản Cloudflare khi cập nhật. Khi đổi tên miền, sửa địa chỉ API trong `app.js`, `connect-src` trong `index.html` và nguồn được phép trong `share-worker.mjs` trước khi dựng lại.

## Phát triển

Mô hình đọc chữ số rời `digits.bin` được đóng gói sẵn và chạy trên máy. Trọng số được huấn luyện từ [MNIST của Yann LeCun và Corinna Cortes](https://keras.io/api/datasets/mnist/) và mẫu số 1 tổng hợp, theo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Để huấn luyện lại khi cần, dùng Python có NumPy, PyTorch, OpenCV và chạy `python train-digits.py tmp/mnist.npz`. Đường dẫn tải và mã kiểm tra dữ liệu có trong tệp huấn luyện. Việc dựng trang web không cần Python hay dữ liệu huấn luyện.

GitHub Actions chạy kiểm thử và tạo bản trống sau mỗi lần đẩy mã lên nhánh `main`. GitHub Pages chỉ nhận bản dựng `dist/LichTuan.html` dưới tên `index.html`. Không đưa tài liệu nội bộ hay bản có dữ liệu mẫu lên Git.

Mở PowerShell trong thư mục gốc của kho `lich-tuan`, dùng Node.js 22.20 trở lên và npm.

```powershell
npm ci
npm test
npm run build
npm run test:browser
```

Lệnh cuối dùng Microsoft Edge để thử bản ngoại tuyến và mô phỏng đồng bộ nhiều máy với cơ sở dữ liệu trong bộ nhớ. Tệp `index.html` là đầu vào của trình đóng gói. Mở `dist/LichTuan.html` sau khi build. Chạy `npm run package` để cập nhật bản trống `LichTuan.zip` không kèm dữ liệu lịch. Tệp `mau.docx` đã bỏ lịch cá nhân, tên người ký và thông tin tác giả. Không thay trực tiếp bằng một công văn. Khi sửa mẫu cần giữ các vị trí `{{week}}`, `{{issue}}`, `{{signer}}` và một hàng 9 ô sau hai hàng tiêu đề của bảng thứ hai.

Để tạo bản riêng cho nội bộ, chạy `node build.mjs tmp/week.json` với mảng JSON gồm các trường `date` (YYYY-MM-DD), `time` (HH:mm), `title` và các trường tùy chọn `place`, `chair`, `guests`, `prepare`, `lead`, `staff`. Dữ liệu sẽ nằm trực tiếp trong bản HTML đó kể cả khi xóa lịch trên giao diện. Giữ dữ liệu và các bản dựng nội bộ ngoài Git.
