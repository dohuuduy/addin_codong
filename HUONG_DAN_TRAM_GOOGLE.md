# Check-in bằng điện thoại – tạo trạm Google (làm một lần)

Trạm chỉ chuyển tin giữa điện thoại và add-in. Tin đã được mã hóa, trạm giữ tạm tối đa 6 giờ và không lưu vào Drive.

## A. Tạo trạm
1. Mở https://script.google.com bằng tài khoản Google của bạn → **New project** (Dự án mới).
2. Xóa hết chữ có sẵn, dán toàn bộ nội dung file `Tram_Google\Code.gs` vào → **Ctrl+S**, đặt tên `Tram checkin DHD`.
3. Bấm **Deploy → New deployment** (Triển khai → Triển khai mới). Bấm bánh răng, chọn **Web app** (Ứng dụng web).
4. Chọn:
   - **Execute as** (Thực thi với tư cách): **Me** (Tôi)
   - **Who has access** (Người có quyền truy cập): **Anyone** (Bất kỳ ai). Không chọn "Anyone with Google account".
5. Bấm **Deploy**, đồng ý cấp quyền nếu Google hỏi, rồi chép **Web app URL** (kết thúc bằng `/exec`).

## B. Đặt trạm vào file Excel (làm một lần)
1. Mở file, vào **Check-in** ở khung add-in (không phải cửa sổ lớn), mở **📱 Check-in bằng điện thoại**.
2. Dán địa chỉ `/exec`, đặt **mật khẩu bật trạm** (tối thiểu 6 ký tự) → **Kiểm tra và lưu**.
3. Bấm **Ctrl+S** để giữ trạm trong file Excel. Ghi mật khẩu vào nơi an toàn.

Từ đó trạm đi theo file: sang máy khác hoặc cài lại add-in không phải dán lại địa chỉ.

**Mỗi lần dùng:** nhập mật khẩu → **Bắt đầu nhận**, rồi xem dòng "Ghi vào file" có đúng file không. Khung add-in tải lại thì tự nhận tiếp. Phải nhập lại mật khẩu sau khi bấm Dừng, đóng file, hoặc bị máy khác giành.

## C. Trên điện thoại
1. Dùng camera quét mã kết nối đang hiện trên máy tính, mở trang bằng Chrome (Android) hoặc Safari (iPhone).
2. Nhập tên nhân viên → **Bắt đầu quét**. Điện thoại hiện **mã máy 4 số**.
3. Trên máy tính, so 4 số đó với dòng "Điện thoại xin kết nối". Trùng thì bấm **Cho phép**, không trùng thì **Từ chối**.
4. Cho phép dùng camera, chờ đầu trang báo **sẵn sàng**. Quét thư mời, đối chiếu CCCD, bấm **Đúng người – Check-in** rồi quét người tiếp theo ngay.
5. Không quét được thì gõ STT hoặc mã cổ đông rồi bấm **Tìm**.

Danh sách bên dưới: xanh là Excel đã ghi; vàng hoặc đỏ là phải xem lại.

**Khi nào tắt điện thoại được**
- "… lượt đã lên trạm – tắt được": máy tính sẽ ghi tiếp, miễn là khung add-in đang nhận.
- "Còn … lượt CHƯA GỬI – đừng tắt trang": chưa có trên trạm. Lỡ tắt thì mở lại trang trên đúng điện thoại, đúng trình duyệt (không dùng tab ẩn danh), trước khi máy tính hủy mã.

## D. Mật khẩu bật trạm
Khóa trạm nằm trong file Excel, đã mã hóa bằng mật khẩu này. Có file mà không biết mật khẩu thì không bật được trạm.

- **Đổi mật khẩu:** bấm **Đổi mật khẩu**, nhập mật khẩu đang dùng, xong bấm Ctrl+S. Các bản sao file cũ vẫn bật được bằng mật khẩu cũ.
- **Đổi sang trạm khác:** bấm **Đổi trạm**, phải nhập mật khẩu đang dùng.
- **Quên mật khẩu:** ở https://script.google.com mở dự án trạm, chọn hàm `datLaiKhoa` → **Run**. Rồi vào **Đổi trạm**, nhập lại đúng địa chỉ cũ, **để trống** ô "Mật khẩu đang dùng" và đặt mật khẩu mới. Làm cách này thì bản sao file cũ cũng hết bật được.
- **Quên mật khẩu mà trạm cũ không còn:** **Đổi trạm → Gỡ trạm khỏi file**. Chỉ gỡ được khi chưa có ai check-in. Gỡ nhầm thì đặt lại đúng địa chỉ và mật khẩu cũ, làm trên chính máy đó; ở máy khác thì dùng bản sao file cũ.
- **Rớt mạng lúc đang đặt trạm:** bấm lại với đúng mật khẩu vừa gõ.

Trước khi có người check-in, ai mở được file cũng gỡ được trạm. Trước giờ đón khách nên bật nhận thử một lần, và giữ một bản sao file đã có trạm.

**Máy từng dùng add-in bản cũ:** add-in hỏi đặt mật khẩu cho trạm đang có. Nếu phải quay lại bản cũ (1.36 trở về trước) thì chạy `datLaiKhoa` rồi dán lại địa chỉ.

## Bảo mật
- Chỉ cho nhân viên quét mã kết nối trực tiếp tại máy tính; không gửi qua Zalo, không để lộ trên màn chiếu. Mã tự ẩn sau 3 phút hoặc khi đã cho phép hết máy đang chờ.
- Mất điện thoại hoặc nhân viên nghỉ: bấm **Chặn** ở dòng của máy đó. Danh sách đã tải nằm trong trang đang mở, đóng trang mới mất.
- Ngày đại hội bấm **Tạo mã kết nối mới**; xong việc bấm **Dừng và hủy mã**.
- Bật xác minh 2 bước cho tài khoản Google giữ trạm, không chia sẻ quyền sửa dự án. Đại hội xong vào **Manage deployments → Archive** để tắt trạm.

## Lưu ý
- **Chỉ bật nhận trên một máy tính.** Hai máy mở hai bản của file và cùng bật thì cả hai đều nhận, check-in bị chia ra hai file.
- Đã bấm nhận thì có thể đóng khung add-in hoặc thu nhỏ Excel, nhưng **file Excel phải đang mở**. Lỡ đóng file thì mở lại, vào Check-in, nhập mật khẩu và bấm **Nhận tiếp**, các lượt đang chờ sẽ được xử lý.
- Cổ đông đã check-in hoặc đã ủy quyền thì điện thoại không ghi đè. Ủy quyền làm tại bàn.
- Cập nhật mã trạm: dán lại `Code.gs`, **Deploy → Manage deployments → biểu tượng bút chì → Version: New version → Deploy**. Địa chỉ giữ nguyên.
