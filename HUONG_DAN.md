# DHD Election Control – Add-in Excel (v1.37.0)

## Quét thư mời bằng camera máy tính, trạm Google lưu trong file (v1.37.0)

**Camera máy tính** (không qua trạm Google, hình không lưu và không gửi đi đâu):

1. Vào Check-in, bấm **📷 Quét bằng camera máy này**. Camera chỉ chạy ở cửa sổ lớn nên add-in tự mở cửa sổ đó; bấm lại nút này ở đó. Có hộp hỏi quyền thì chọn Allow (Cho phép).
2. Đưa mã QR trên thư mời vào trước camera, cách 10–25 cm, từng thư một. Máy có nhiều camera thì chọn trong danh sách.
3. Mặc định quét xong là ghi check-in Trực tiếp ngay. Bỏ tích ô "Ghi check-in Trực tiếp ngay khi quét" thì chỉ mở phiếu để xem, bấm Lưu mới ghi.
4. Người đến là người nhận ủy quyền: bấm nút dưới kết quả để sửa. Người đã check-in thì add-in báo lại, không ghi đè.

Khung add-in phải mở trong lúc dùng cửa sổ lớn. Camera không bắt được mã thì vẫn check-in bằng ô tìm hoặc điện thoại.

**Trạm Google lưu trong file Excel, có mật khẩu bật trạm:** đặt một lần rồi bấm Ctrl+S, sang máy khác không phải dán lại địa chỉ. Mỗi lần bật nhận phải nhập mật khẩu. Nút "Chép cấu hình trạm" đã bỏ. Cách đặt, đổi, quên mật khẩu: xem HUONG_DAN_TRAM_GOOGLE.md.

## Xóa số liệu đã nhập theo từng nghiệp vụ (v1.36.0)

**Xóa phiếu vừa nhập:** ở màn Kiểm phiếu và Kiểm phiếu biểu quyết, bấm "Xóa phiếu vừa nhập", bấm lại lần nữa để xác nhận. Nút luôn ghi rõ số phiếu sẽ bị xóa. Bấm tiếp thì tới phiếu trước đó.

**Xóa toàn bộ một phần:** nút ở cuối màn Check-in, Kiểm phiếu (theo thẻ HĐQT, BKS, bầu lại đang mở) và Kiểm phiếu biểu quyết.

1. Bấm nút, xem số lượng sẽ xóa, rồi gõ đúng số đó thì nút xóa mới bật.
2. Add-in tải một bản sao file về thư mục Downloads (tên có chữ `TRUOC_XOA`). Không tạo được bản sao thì không xóa.
3. Nếu số liệu thay đổi trong lúc chờ, add-in dừng lại và chưa xóa gì.
4. Nhật ký ghi người xóa, giờ, số lượng, các số phiếu và tên bản sao. Excel báo lỗi giữa chừng cũng có dòng nhật ký, kèm số còn lại (v1.36.1).
5. Excel tạo bản sao quá 2 phút thì add-in thôi chờ, không xóa gì và cho nhập tiếp (v1.36.1: bản sao trả lời muộn cũng không tải về nữa).

Danh sách cổ đông, ứng viên, tờ trình, quy tắc tính và số tờ Ban kiểm phiếu đếm được giữ nguyên. Trạng thái "Đã nhập xong" trở về "Đang kiểm phiếu".

Chưa cho xóa khi: phần đó hoặc cả kỳ đã chốt; xóa check-in mà còn phiếu; xóa phiếu bầu lần đầu mà còn phiếu bầu lại.

Đang quét bằng điện thoại thì add-in tự tạm dừng nhận, xóa xong nhận tiếp với mã cũ. Lượt quét gửi lên sau khi xóa vẫn được ghi là check-in mới.

## Giữ nguyên mã phiếu của cổ đông dòng cuối (v1.35.3)

- Khi tự mở rộng sức chứa, cổ đông ở dòng cuối danh sách giữ nguyên dòng, STT và mã phiếu. Trước đây người này bị đẩy xuống dòng cuối mới, phiếu đã in cho họ không dùng được nữa.
- Check-in và phiếu nằm ở dòng cuối của các sheet khác cũng giữ nguyên chỗ.
- Nếu đang bật lọc ở các sheet cần mở rộng, add-in tự bỏ điều kiện lọc trước khi thêm dòng. Nút lọc vẫn còn, bạn lọc lại sau.
- Cửa sổ lớn đọc đúng số dòng của file. Trước đây nó chỉ đọc danh sách đến dòng 619 và phiếu đến dòng 305, nên thiếu người ở cuối danh sách, có thể tạo phiếu trùng hoặc không lưu được phiếu thứ 301.
- Mỗi lần mở rộng mất khoảng 1 phút, đừng đóng Excel. Chỉ mở rộng ở một nơi (khung bên hoặc cửa sổ lớn), xong thì đóng cửa sổ lớn và mở lại khung bên để cả hai thấy danh sách mới.

## Sửa mã phiếu khi mở rộng danh sách (v1.35.2)

- Khi tự mở rộng sức chứa, cột mã phiếu HĐ-, BK- ở `04_DANG_KY` giờ có công thức thật ở các dòng mới. Trước đây Excel lưu công thức thành chữ, nên từ người dự thứ 300 không có mã phiếu.
- Các dòng đó còn bị đếm nhầm là phiếu đã phát, làm số phiếu phát ra và không thu về trong biên bản, bản công bố bị cộng thừa.
- Add-in chỉ ngăn lỗi ở lần mở rộng sau. File đã bị lỗi phải thay bằng file đã sửa.

## Sửa mã QR khi in bằng mẫu Excel (v1.35.1)

- Mã QR nằm trong ô gộp giờ in đúng cỡ của cả vùng gộp. Bản 1.35.0 in thư mời bằng mẫu Excel ra mã quá nhỏ, không quét được.
- In nhiều người một lần: mã nằm đúng ô ở mọi trang, không còn lệch dần về các trang sau.
- Tạo mẫu Excel nhanh hơn. Không phải tạo lại mẫu đã có.
- Dựng thư mời bằng mẫu Excel mất khoảng 6 giây mỗi người. Danh sách dài thì nên dùng mẫu Word.


## Chọn cách tính tờ trình, thư mời kèm giấy ủy quyền (v1.35.0)

**Cách tính tỷ lệ tờ trình** – màn **Tờ trình & kết quả**, lưu ở ô `15_TO_TRINH!R3`. Ô này tự được thêm khi mở màn, không phải thay file Excel.

| Cách | Mẫu số | Phiếu không nộp |
|---|---|---|
| CP dự họp (mặc định, như trước) | Toàn bộ CP dự họp, trừ phần không được biểu quyết | Có trong mẫu số, không thuộc ý kiến nào |
| CP đã nộp phiếu | CP của các phiếu đã nộp, gồm phiếu trống và không hợp lệ | Không tính |
| CP dự họp (không nộp = Đồng ý) | Như cách đầu | Cộng vào Đồng ý. Trái chữ của Luật và Điều lệ, phải hỏi luật sư trước khi dùng |

- Chọn cách tính trước khi biểu quyết và ghi đúng cách đó trong Quy chế của kỳ.
- Hai cách sau phải nhập số tờ phiếu Ban kiểm phiếu đếm được, và phải chốt phần Tham dự trước khi chốt Tờ trình.
- Đổi sang hai cách sau thì mục "Phần còn lại" bị bỏ chọn. Đổi về cách đầu phải tự chọn lại.
- Ở cách "không nộp = Đồng ý", phải nhập CP có lợi ích liên quan không nộp phiếu vào cột F. Quên thì số CP đó bị cộng vào Đồng ý.
- Biên bản Word tự ghi cách tính. Mẫu riêng của bạn cần thêm biến `{mau_so_la}`.
- Mọi phiếu của một tờ trình đều là "không tính" thì add-in báo "CHƯA TÍNH ĐƯỢC", không còn báo thông qua.

**Thư mời kèm giấy ủy quyền, một trang A4** – màn **In thư mời & phiếu**, loại **Thư mời**

- Nửa trên là thư mời có mã QR check-in, nửa dưới là giấy ủy quyền điền sẵn thông tin cổ đông, có đường cắt ở giữa.
- Điền **Thông tin thư mời** một lần, lưu trong file. Còn thiếu thì add-in nhắc; bấm lần nữa vẫn in, chỗ thiếu để trống.
- Đường dẫn tài liệu họp nên dưới 100 ký tự, nội dung họp tối đa 6 dòng.
- Đã có mẫu Excel thư mời cũ thì vào **Quản lý mẫu → Tạo lại mẫu Excel**.
## Nhật ký tự ghi, kỳ không bầu cử bỏ hẳn bước bầu cử (v1.34.1)

**Nhật ký (`14_NHAT_KY`)**

- Add-in tự ghi: ai, lúc nào, sửa ô nào, giá trị trước → sau. Không còn biểu mẫu phải điền.
- Sửa thẳng trên sheet cũng được ghi. Các ô sửa gần nhau được gom thành một dòng, ghi khoảng 15 giây sau khi ngừng tay. Lưu và đóng file ngay sau khi sửa thì có thể thiếu lần sửa cuối.
- Dán hoặc xóa nhiều ô một lúc: nhật ký ghi vùng đã sửa, không ghi được giá trị cũ của từng ô.
- Check-in mới và phiếu mới không ghi vào nhật ký, vì dòng của chúng đã có giờ và người nhập. Sửa hoặc xóa thì có ghi.
- Bảng tự dài thêm khi sắp hết chỗ, không còn giới hạn 100 dòng.
- Tờ trình, phiếu bầu, phiếu biểu quyết, số tờ Ban kiểm phiếu đếm: ghi đủ giá trị trước → sau. Nội dung dài thì tách thành nhiều dòng "(tiếp)".
- Số CCCD, số điện thoại, địa chỉ: chỉ ghi "đã đổi", không chép số vào nhật ký.
- Excel đang bận thì add-in giữ lại và tự ghi sau. Màn Chốt & nhật ký báo nếu còn mục chưa ghi; khi đó đừng đóng file.
- Mở lại một phần đã chốt: lý do không bắt buộc. Mở chốt toàn kỳ vẫn phải nhập lý do và mật khẩu.
- Chỉ ghi được khi khung add-in đã nạp; sửa file lúc không có add-in thì không có nhật ký.

**Kỳ không bầu cử**

- Bấm bước sau không còn gặp màn nào về bầu cử. Màn "Kiểm soát bầu cử" đổi tên thành **Kiểm soát số liệu** và ẩn các mục không áp dụng.
- **Thiết lập đại hội** ẩn số ghế, tiêu chí phiếu bầu, điều kiện trúng cử. Chọn lại "có bầu" thì các ô hiện lại ngay.
- Đổi ô `01_THONG_TIN!B15` ngay trên sheet thì các bước cũng đổi theo.
- Nút Phiếu HĐQT, Phiếu BKS, Kết quả trên thẻ ĐHĐCĐ mờ đi.

## Thẻ ĐHĐCĐ chỉ hiện ở file đại hội (v1.33.0)

- Mở file khác song song thì file đó không còn thẻ **ĐHĐCĐ**. Thẻ chỉ có ở file có sheet `01_THONG_TIN`.
- Thẻ nằm ở cuối dãy ribbon và hiện sau khi khung add-in mở xong, có thể mất tới một phút sau khi mở file.
- File đại hội luôn tự mở khung add-in, nên đã bỏ ô "Tự mở khung add-in mỗi khi mở file Excel này".
- Bản này đổi cả phần cài trên máy: mở file, bấm OK khi báo có bản cài mới, rồi đóng **hết** Excel và mở lại.
- Excel quá cũ (trước bản 2102) không có thẻ theo file; khi đó dùng nút **Bảng điều khiển** trong thẻ Home.
## Chốt từng phần, kết thúc kỳ, tạo kỳ mới (v1.32.0)

Sửa lỗi `Error code: 0x80070057` khi chốt kỳ. Quy trình gồm 4 việc, làm lúc nào cũng được miễn đúng thứ tự:

| Việc | Ở đâu | Cần nhập |
|---|---|---|
| 1. Chốt từng phần: Tham dự, Biểu quyết tờ trình, Bầu cử (nếu có) | **Chốt & nhật ký**, mục 1 | Không cần mật khẩu |
| 2. Chốt toàn kỳ: lưu trữ, khóa, tải bản sao | **Chốt & nhật ký**, mục 2 | Mã kỳ, tên kỳ, mật khẩu |
| 3. Kết thúc kỳ, xóa dữ liệu nhập | **Kỳ đại hội** | Mật khẩu khóa, chữ XOA. Không hỏi gì về kỳ mới |
| 4. Tạo kỳ mới | **Kỳ đại hội**, khi file đang "Chờ tạo kỳ mới" | Mã, tên, ngày họp (nếu có), có bầu cử hay không |

- Chốt từng phần là tùy chọn. Bỏ qua việc 1 vẫn chốt toàn kỳ được.
- Phần Tham dự đã chốt thì điện thoại cũng không check-in được.
- Tờ trình chưa chốt mẫu số thì phải chốt Tham dự trước rồi mới chốt được phần Biểu quyết tờ trình. Muốn mở lại Tham dự thì mở phần Biểu quyết tờ trình trước.
- Chốt toàn kỳ mất khoảng nửa phút, màn hình hiện từng bước. Hỏng ở bước nào thì báo ở bước đó.
- Lỡ đóng cửa sổ hoặc Excel treo khi đang chốt: mở lại **Chốt & nhật ký**, nhập mật khẩu vừa đặt, bấm **Phục hồi** (bấm được sau 90 giây), rồi chốt lại.
- Đang xóa mà bị ngắt: vào lại **Kỳ đại hội** để xóa nốt, hoặc bấm **Không xóa nữa, giữ dữ liệu đang có**. Bản lưu trữ của kỳ cũ được giữ nguyên.
- Trong lúc chốt toàn kỳ, add-in và điện thoại tạm không nhận check-in. Cũng đừng gõ trực tiếp vào sheet lúc này.
- Sheet nào bạn tự đặt mật khẩu riêng thì add-in báo tên sheet và dừng, chưa ghi gì. Gỡ mật khẩu đó rồi chốt lại.

## Chốt và sang kỳ mới: kỳ có và không có bầu cử (v1.31.0)

Loại kỳ chọn ở **Thiết lập đại hội**, ô "Kỳ này có bầu cử HĐQT / BKS?" (`01_THONG_TIN!B15`).

| | Không bầu cử | Có bầu cử (cả hai, chỉ HĐQT, chỉ BKS) |
|---|---|---|
| Điều kiện chốt | Tờ trình có kết quả chính thức | Từng nhóm có bầu: có số ghế, kết quả đã xác định, không còn "CHỜ…"; và tờ trình (nếu có) |
| Xuất Word, công bố | Chỉ biên bản tờ trình | Chỉ nhóm có bầu, và tờ trình |
| Sang kỳ mới | Xóa ứng viên cũ, ẩn màn bầu cử | Hiện lại màn bầu cử; nhập số ghế, nhiệm kỳ, ứng viên |

**Thứ tự chốt:** nhập hết phiếu → **Tờ trình & kết quả**, mục Kết thúc nhập phiếu, chọn **Đã nhập xong**, bấm **Lưu trạng thái** → (kỳ có bầu) làm tương tự ở **Kiểm phiếu** → **Kiểm soát** → **Chốt & nhật ký**. Màn Chốt ghi rõ còn thiếu gì và có nút tới chỗ cần sửa.

**Tạo kỳ mới:** vào **Kỳ đại hội**, bắt buộc chọn kỳ mới có bầu cử hay không. Quy tắc tính tỷ lệ được giữ nguyên.

## Đóng khung add-in vẫn nhận quét từ điện thoại (v1.30.0)

- Đã bấm **Bắt đầu nhận** thì đóng khung add-in hay thu nhỏ Excel, điện thoại vẫn quét và check-in được. File Excel phải đang mở.
- Khung nạp lại (F5, cập nhật bản mới): tự nhận tiếp, không phải quét lại mã kết nối. Đang mất mạng thì tự thử lại, và vẫn có nút **Dừng và hủy mã**.
- Chỉ tắt khi bấm **Dừng và hủy mã**, đóng file, sang kỳ mới, hoặc máy khác nhận thay.
- Đóng file rồi mở lại: add-in nhắc bấm **Nhận tiếp** một lần. Điện thoại đã cho phép dùng tiếp được. Add-in không tự bật, để khỏi ghi nhầm vào bản sao của file.
- Điện thoại mới xin kết nối lúc khung đang đóng: khung tự hiện lại để bấm **Cho phép**.

## Tự kiểm tra bản mới khi mở file (v1.29.0)

Mỗi lần mở, file và add-in tự hỏi GitHub:

- **Khung add-in**: có bản mới thì khung bị che, bấm **Cập nhật ngay**. Chưa tải được thì có thêm nút **Dùng tạm bản đang có**.
- **Bản cài trên máy** (nút trên ribbon Excel): có bản mới thì hiện thông báo, bấm **OK** là cập nhật. Sau đó đóng hết Excel rồi mở lại.
- Mất mạng thì bỏ qua sau khoảng 4–6 giây, không chặn làm việc.
- Macro nằm trong file Excel không tự cập nhật được: có bản macro mới thì phải thay file.

## Cài và gỡ add-in ngay trên ribbon

**Cập nhật 23/12/2026:**

- Muốn lên bản mới: chỉ bấm **Cài / cập nhật**, không cần gỡ trước.
- Cài xong phải đóng **hết** cửa sổ Excel, kể cả file khác, rồi mở lại. Excel chỉ nhận add-in lúc khởi động.
- Lần cài đầu, hoặc gỡ rồi cài lại: mở lại Excel, bấm **Mở kho add-in** (thay nút "Cách mở khung"), chọn **SHARED FOLDER > DHD Check-in > Add**. Danh sách trống thì bấm **Refresh**.

Chép file Excel sang máy nào thì cài được từ chính file đó, không cần bộ cài. Thẻ **ĐHĐCĐ – File** → nhóm **Add-in**.

Lần đầu trên mỗi máy:

1. Bấm **Cài / cập nhật**.
2. Lưu file, đóng hết Excel, mở lại file.
3. **Home → Add-ins → More Add-ins → SHARED FOLDER → DHD Check-in → Add**. Bước này chỉ làm một lần.

Từ đó Excel tự hiện thẻ ĐHĐCĐ mỗi lần mở (có thể mất tới một phút).

- Tài khoản Windows không có quyền Administrator: nút Cài hỏi tạo thư mục chia sẻ chỉ đọc, Windows sẽ hỏi tài khoản Administrator.
- **Kiểm tra cài đặt**: máy đã cài chưa, cách cũ hay cách tự nạp, bản nào.
- **Gỡ add-in**: hỏi lại trước khi gỡ. Dữ liệu trong file Excel không đổi.
- Nơi cài: `C:\ProgramData\DHD_Addin`, Excel đọc qua `\\localhost\C$\ProgramData\DHD_Addin`. Không đổi tên hay xóa thư mục này.
- Excel chỉ nhận **một** thư mục add-in tin cậy. Máy đã đăng ký thư mục của add-in khác thì nút Cài từ chối và báo rõ, vì thêm nữa Excel sẽ xóa cả hai.

Cần Internet và phải bật macro. File nhận qua email/Zalo bị Windows chặn macro: bấm phải vào file → Properties → Unblock → OK, rồi mở lại. Máy không bật được macro thì dùng `Bo_Cai_Dat\CaiDat.cmd` (cách cũ: mỗi lần mở Excel phải bấm mới hiện thẻ).

## Xếp loại tờ trình theo luật (v1.28.1)

- Thông thường: **trên 50%** (Điều lệ Đ21.2). Đặc biệt: **từ 65%** (Điều lệ Đ21.1, Luật Doanh nghiệp Đ148.1).
- Nhóm 65%: loại và tổng số cổ phần; ngành nghề, lĩnh vực kinh doanh; cơ cấu tổ chức quản lý; dự án đầu tư hoặc bán tài sản từ 35% tổng tài sản; tổ chức lại, giải thể. Thêm: gia hạn hoạt động (Đ55), quyền của cổ phần ưu đãi (Đ17).
- Sửa Điều lệ chỉ cần 65% khi nội dung sửa chạm một mục trên.
- Add-in dò tên tờ trình và nhắc "Xem lại loại" khi có thể thuộc nhóm 65% mà tỷ lệ đang thấp hơn. Chỉ nhắc, không tự đổi: người lập tờ trình quyết định.

## Định dạng các sheet (v1.28.0)

- Chỉ đổi cách trình bày: không dời ô, không đổi công thức, dữ liệu, ô khóa/mở.
- Kiểu chung: thanh tiêu đề xanh đậm, tiêu đề cột xanh, ô nhập nền vàng, ô tự tính nền trắng/xám.
- 15_TO_TRINH tô màu kết quả; 16_KP_TO_TRINH tô xám các cột chưa có tờ trình, tô màu phiếu khác "Đồng ý".
- 15_TO_TRINH!K3:K4 hiện nhãn rút gọn; nội dung ô vẫn là nhãn đầy đủ. Không sửa hai ô này vì add-in dùng K3 để nhận biết phiên bản.
- Các sheet kỹ thuật 98_, 98B_, 98C_, 99_*, BK_CONG_THUC_GOC được ẩn, không xóa. Mở lại: bấm phải vào tên sheet → Unhide.
- Add-in v1.28.0 tạo sheet 15, 16, 17, 18 mới theo cùng kiểu này.

## Tạo lại mẫu Excel (v1.22.1)

- Mẫu Excel có số dòng cố định, lấy theo số tờ trình / ứng viên **lúc tạo mẫu**. Thêm tờ trình hoặc ứng viên sau đó thì vào **In thư mời & phiếu → Quản lý mẫu → Tạo lại mẫu Excel** (bấm hai lần). Mẫu cũ được giữ dưới tên `…_CU`.
- Mẫu thiếu chỗ cho tờ trình hoặc ứng viên thì add-in không in và báo thiếu bao nhiêu.

## Mã QR, sổ in, in ngay tại Check-in (v1.22)

**Mã QR / mã vạch trên phiếu**
- Hai biến mới: `{qr}` (mã QR) và `{ma_vach}` (mã vạch Code128). Mẫu Word mặc định đã có sẵn QR. Mẫu của bạn: gõ biến vào chỗ muốn có mã, trong phần thân trang (không đặt ở đầu/chân trang).
- Mẫu Excel: ô chỉ chứa đúng `{qr}` hoặc `{ma_vach}` sẽ thành ảnh vừa khít ô; gộp vài ô để mã đủ lớn (QR ≥ 2 cm, mã vạch rộng ≥ 5 cm). Sheet mẫu tạo từ trước v1.22 phải tự thêm `{qr}`, hoặc bấm **Tạo lại mẫu Excel**.
- Nội dung mã không dấu: `HD-0012`, `BK-0012`, `BQ-0012` cho phiếu; `CD-<mã cổ đông>` cho thư mời.
- Quét: **Check-in** quét thư mời → mở phiếu của cổ đông, Enter để lưu. **Kiểm phiếu** quét phiếu → mở đúng phiếu, tự chuyển thẻ HĐQT/BKS. Quét nhầm loại thì add-in báo.
- Máy quét phải đặt chế độ gửi Enter sau mỗi mã (thường là mặc định).

**Sổ theo dõi in – sheet `18_IN_AN`**
- Tự tạo khi in lần đầu: thời điểm, người in, loại phiếu, mã phiếu, họ tên, số bản, cách in, lần in. Từ lần 2 ghi "IN LẠI"; phiếu cũng in dòng "IN LẠI (lần 2)" nếu mẫu có `{in_lai}`.
- Danh sách in có nhãn "đã in ×n", bộ lọc Chưa in / Đã in. In lại phải bấm hai lần. Lượt in không còn ghi vào 14_NHAT_KY.
- Khởi tạo kỳ mới sẽ xóa sổ in của kỳ cũ.

**In tại Check-in**
- Dòng **Phiếu in** phía trên danh sách: chọn loại phiếu cần in. Bấm 🖨 ở cổ đông đã check-in để in ngay, hoặc tích **Tự in khi check-in xong**.
- Cần mẫu Excel cho từng loại phiếu và file có macro in. Phiếu in lần lượt ở phía sau, vẫn check-in tiếp được.

## In thẳng ra máy in (v1.21)
- Chỉ dùng với **mẫu Excel**, trên Excel máy tính, file .xlsm có macro in và đã bật macro (Enable Content).
- Ở màn **In thư mời & phiếu**: chọn mẫu Excel, tích **In thẳng ra máy in**, nhập **Số bản**, rồi bấm In (hoặc 🖨 ở một dòng). Từ 11 tờ trở lên phải bấm hai lần.
- In ra **máy in mặc định** của Windows, không hiện hộp thoại.
- Macro tự thu nhỏ để mỗi phiếu vừa một trang. Nếu số trang vẫn không khớp số phiếu thì **không in** và báo lại.
- Cách hoạt động: add-in ghi lệnh vào sheet ẩn IN_LENH, macro trong ThisWorkbook in sheet IN_TAM rồi ghi lại kết quả.

## In thư mời & phiếu (v1.20 – giai đoạn 1)
Menu **Chuẩn bị → In thư mời & phiếu**.
1. Chọn loại phiếu: **Thư mời** (lấy từ 02_CO_DONG), **Phiếu bầu HĐQT / BKS** hoặc **Phiếu biểu quyết** (lấy từ 04_DANG_KY: chỉ cổ đông đã check-in mới có mã phiếu HĐ- / BK- / BQ-).
2. Chọn **Mẫu in**: Word hoặc Excel, tùy bạn.
   - **Word**: có sẵn mẫu mặc định. Muốn dùng mẫu riêng thì bấm "Tải mẫu về để sửa", sửa trong Word (giữ nguyên các `{biến}`), rồi "Lưu mẫu Word".
   - **Excel**: mẫu là một sheet trong file. Bấm "Tạo sheet mẫu Excel mặc định" (MAU_THU_MOI, MAU_PHIEU_HDQT…) rồi sửa hình thức. Hoặc tự thiết kế một sheet rồi "Thêm mẫu Excel".
     - Gõ biến vào ô, ví dụ `Kính gửi: {ho_ten}`. Ô chỉ chứa đúng `{so_cp}` hoặc `{tong_quyen_bau}` sẽ nhận **số**, nên giữ được định dạng số và ép chữ vừa ô (Shrink to fit).
     - **Vùng in (Print Area)** của sheet mẫu là khung một phiếu.
     - Danh sách ứng viên dùng `{uv_1_stt}`, `{uv_1_ten}`… Tờ trình dùng `{tt_1_so}`, `{tt_1_noi_dung}`…
3. Chọn **Cách xuất**:
   - Word: **1 file, mỗi cổ đông 1 trang**, hoặc **mỗi cổ đông 1 file** (gói .zip).
   - Excel: dựng sheet **IN_TAM**, mỗi cổ đông một trang (có ngắt trang, tự chỉnh tỷ lệ in), rồi bấm **Ctrl+P**.
4. Tích chọn cổ đông. Có thể tìm, lọc, "Chọn khoảng" theo STT hoặc "Chọn tất cả đang lọc". Sau đó bấm **IN … PHIẾU ĐÃ CHỌN**. Bấm 🖨 ở một dòng để in riêng phiếu đó.
- Danh sách biến và giá trị mẫu nằm trong mục **Quản lý mẫu & danh sách biến**. Bấm vào một biến để chép.
- Mẫu Excel: logo / ảnh nên đặt ở **Header** của trang để lặp trên mọi trang (ảnh đặt trong ô chỉ chép được cho phiếu đầu).
- Mỗi lần in đều được ghi vào nhật ký 14_NHAT_KY. Mã vạch / QR, sổ theo dõi in (18_IN_AN) và in nhanh từ màn Check-in sẽ làm ở giai đoạn 2.

## Thẳng hàng, mũi tên bước, tự tải thêm, ý kiến dạng màu (v1.19)
- **Cửa sổ lớn**: nhãn, ô nhập, ghi chú của các ô cùng hàng dùng chung lưới, nên ô nhập luôn thẳng hàng dù nhãn dài 1, 2 hay 3 dòng.
- **Thanh bước** ở chân trang có dạng **mũi tên quy trình**: ‹ bước trước · bước hiện tại · bước sau ›.
- **Danh sách dài** (cổ đông, check-in, phiếu…): cuộn tới cuối thì **tự hiện thêm 300 dòng**, không cần bấm nút.
- **Kiểm phiếu tờ trình**: cột "Ý kiến từng tờ trình" hiện huy hiệu màu: số tờ trình + ✓ Đồng ý (xanh), ✗ Không đồng ý (đỏ), ○ Không ý kiến (xám), ⚠ Không hợp lệ (vàng), ⊘ Không tính. Rê chuột lên huy hiệu để xem chữ đầy đủ. Chú thích nằm ngay trên bảng.
- **Nút Lưu** (Thiết lập đại hội): khi bấm, nút đổi thành "⏳ Đang lưu…". Xong thì hiện **thông báo nổi** (✔ xanh / ✖ đỏ) phía trên thanh bước, kể cả khi đang cuộn xuống dưới.

## Thanh bước, thẻ tổng, form thẳng hàng, thành phần ký (v1.18)
- **Thanh bước cố định ở chân trang** (luôn hiện): ‹ bước trước · nhóm + **Bước i/n** · bước sau ›. Vạch màu mảnh phía trên cho biết tiến độ quy trình. Bấm ô giữa để mở danh sách chức năng.
- **Check-in**: phần tổng thành **3 thẻ nhỏ** (CĐ dự họp · CP dự họp · tỷ lệ) và **thanh tỷ lệ có vạch ngưỡng** (lần 1: > 50%, lần 2: ≥ 33%). Xanh = đủ điều kiện, cam = chưa đủ. Số báo cáo 02C (nếu khác) hiện một dòng nhỏ bên dưới.
- **Form ngay hàng**: mọi ô nhập cùng chiều cao, căn trái. Khung rộng thì nhãn một cột, ô nhập một cột. Nút chính (Lưu…) chiếm phần lớn, nút phụ gọn bên phải.
- **Thành phần ký biên bản chia 3 nhóm**: Đoàn chủ tịch, Ban thư ký, Ban kiểm phiếu.
  - Add-in tự thêm vào 01_THONG_TIN **dòng 58–66** (chỉ khi các dòng đó trống): Thành viên Đoàn chủ tịch 1–6 (B59:B64), Thành viên Ban thư ký 1–2 (B65:B66).
  - Chủ tọa (B36) = Chủ tịch đoàn; Thư ký (B37) = Trưởng ban thư ký. Các ô cũ và biến Word cũ giữ nguyên.
  - Biến Word mới: `{#doan_chu_tich}{stt}. {ho_ten} – {chuc_vu}{/doan_chu_tich}`, `{#ban_thu_ky}…{/ban_thu_ky}`, `{ten_doan_chu_tich}`, `{ten_ban_thu_ky}`, `{so_doan_chu_tich}`, `{so_ban_thu_ky}`.
  - Biên bản kiểm phiếu trong Excel (10/11) vẫn do Ban kiểm phiếu ký, không đổi.

## Giao diện gọn, dành chỗ cho danh sách (v1.17)
- **Người thao tác, cỡ chữ, "Tự chuyển sheet"** gom vào nút **👤 + tên** trên thanh tiêu đề, không còn chiếm một dòng ở mọi trang.
  - Bấm nút để đổi tên hoặc chỉnh cỡ chữ; nhấn Enter hoặc **Xong** để thu lại.
  - Chưa nhập tên thì nút có màu cam nhấp nháy và ô nhập tên tự mở. Khi ghi mà chưa có tên, ô nhập tên cũng tự mở.
- **Bỏ dải "Ngày Đại hội · Bước x/n"** ở phía trên.
  - Số bước hiện ở nút giữa cuối trang (**↑ 4/17**, bấm để lên đầu trang).
  - Rê chuột lên tiêu đề màn hình để xem nhóm và bước.
  - Vẫn chuyển bước bằng nút cuối trang hoặc Alt+PageUp / Alt+PageDown.
- **Danh sách cổ đông**: vùng thông tin thu thành một dòng (số CĐ · CP BQ · CP dự họp · lưu ký · lỗi / lưu ý). Bấm chip **lỗi / lưu ý** để lọc ngay các dòng đó.
- **Check-in**: dòng hướng dẫn phím tắt thu thành nút **⌨ Phím tắt**; rê chuột vào để xem.
- **Ô tự tính không sửa được**:
  - Trên form, ô tự tính có nền xám, viền gạch và nhãn **🔒 tự tính**.
  - Add-in có thêm chốt an toàn: không bao giờ ghi đè lên ô đang có công thức trong file. Nếu gặp ô như vậy, add-in dừng và báo tên ô.

## Màu trạng thái check-in (v1.16.1)
| Màu | Ý nghĩa |
|---|---|
| Ô **✔ xám** viền nhạt | Chưa check-in. Bấm vào ô này để check-in trực tiếp ngay |
| Nhãn **xanh lá ✔ TT**, dòng nền xanh lá nhạt | Trực tiếp |
| Nhãn **xanh dương ✔ UQ**, dòng nền xanh dương nhạt | Ủy quyền cho cổ đông trong danh sách |
| Nhãn **tím ✔ UQ ngoài**, dòng nền tím nhạt | Ủy quyền cho người ngoài danh sách |
| Dòng **nền đỏ nhạt** có vạch đỏ bên trái | Có lỗi; nền vàng nhạt là có cảnh báo |

Ngay trên bảng có dòng chú thích màu. Bấm tiêu đề cột **Check-in** để gom các dòng cùng trạng thái lại với nhau.

## Bảng gọn, tiêu đề cố định (v1.16)
- Các bảng danh sách (Cổ đông, Check-in, Kiểm phiếu bầu cử, Kiểm phiếu biểu quyết) **giữ dòng tiêu đề ở trên cùng khi cuộn**, nên lúc nào cũng bấm được tiêu đề cột để sắp xếp.
- **Danh sách cổ đông** chuyển sang dạng bảng: STT · Tên · ĐKSH · CP · Dự họp. Bấm tiêu đề để sắp xếp, bấm dòng để xem chi tiết.
- Màn Check-in: nút check-in nhanh thu gọn thành ô **✔** nhỏ. Dòng đã check-in hiện nhãn **✔ TT** (trực tiếp), **✔ UQ** (ủy quyền cho cổ đông) hoặc **✔ UQ ngoài**. Rê chuột lên nhãn để xem người nhận ủy quyền.

## Ribbon nhiều nút + check-in nhanh (v1.15)

### Ribbon "ĐHĐCĐ"
Sau khi cài lại bằng `Bo_Cai_Dat\CaiDat.cmd` (đóng hết Excel trước khi cài), ribbon có 13 nút chia 4 nhóm. Bấm nút nào thì khung add-in mở đúng màn đó; nếu khung đang ẩn thì tự hiện.

| Nhóm | Nút |
|---|---|
| Đại hội | Bảng điều khiển · Thiết lập · Cổ đông · Check-in · Tham dự |
| Bầu cử | Phiếu HĐQT · Phiếu BKS · Kết quả |
| Tờ trình | Tờ trình · Biểu quyết |
| Kết thúc | Kiểm soát · Biên bản · Chốt |

Cần Excel Microsoft 365 (hỗ trợ "shared runtime"). Manifest cũ được lưu ở `manifest_v1.2_cu_SAOLUU.xml` để quay lại nếu cần.

### Check-in nhanh
- **Ô tìm kiếm** nhận:
  - STT (gõ đúng STT thì chỉ hiện đúng cổ đông đó);
  - họ tên, gõ không dấu và theo thứ tự từ bất kỳ, ví dụ "binh bui";
  - số ĐKSH / CCCD / hộ chiếu, SĐT (kể cả dạng 84… hoặc thiếu số 0 đầu), mã cổ đông;
  - tên hoặc CCCD người nhận ủy quyền.
- **Bàn phím** (không cần chuột):
  - Ô tìm: **↑ ↓** chọn dòng, **Enter** mở phiếu check-in, **Ctrl+Enter** check-in trực tiếp ngay.
  - Trong phiếu: mặc định chọn sẵn "1 · Trực tiếp" và con trỏ nằm ở nút LƯU, nên **Enter** là lưu. Phím **2 / 3** đổi sang ủy quyền, **Esc** đóng phiếu.
  - Ô tìm người nhận ủy quyền: **Enter** chọn kết quả đầu tiên.
- **Nút ✔** trên mỗi dòng chưa check-in: bấm một lần là xong.
- Thao tác nhanh nhất: gõ STT → Enter → Enter. Sau mỗi lần lưu, con trỏ tự quay về ô tìm.
- **Ô tổng trên màn Check-in** (v1.15.1): nếu ô C6 của sheet 02C_BC_THAM_DU có ghi *Thời điểm chốt số liệu* và số đã lệch, ô tổng hiện 2 dòng. Dòng **Thực tế** đếm mọi cổ đông đã check-in. Dòng **Báo cáo 02C (chốt lúc …)** chỉ đếm cổ đông đến trước giờ chốt; dòng điều kiện tiến hành đại hội tính theo số này. Để báo cáo đếm tất cả, xóa trống ô C6.
## Danh sách dạng bảng, sắp xếp được (v1.14)

**Áp dụng cho Check-in, Kiểm phiếu bầu cử và Kiểm phiếu biểu quyết**
- Hiện sẵn toàn bộ danh sách: tất cả cổ đông, hoặc tất cả phiếu đã phát. Bấm một dòng để mở.
- Bộ lọc: Tất cả / Chưa … / Đã … / Lỗi. Ô tìm kiếm lọc ngay theo số phiếu, STT hoặc tên (gõ không dấu cũng được).
- Bấm tiêu đề cột để sắp xếp. Bấm lần nữa để đảo chiều (▲ / ▼). Add-in nhớ cách sắp cho lần mở sau.
- Mặc định xếp theo số phiếu / STT từ nhỏ đến lớn.
- Cột **Tên cổ đông** xếp ABC theo **tên** (chữ cuối), rồi đến họ đệm. Tổ chức (Công ty, Quỹ, Ngân hàng…) xếp theo cả tên.

**Riêng Kiểm phiếu biểu quyết: ghi hàng loạt**
1. Tích chọn nhiều phiếu trong danh sách. Ô tích ở tiêu đề chọn tất cả dòng đang hiện.
2. Chọn "Áp cho tất cả tờ trình" hoặc "Chỉ tờ trình số …".
3. Bấm Đồng ý / Không đồng ý / Không ý kiến / Không hợp lệ, rồi bấm lại lần nữa để xác nhận.

Ghi chú về ghi hàng loạt:
- Ô "Không tính" (cổ đông có lợi ích liên quan) được giữ nguyên.
- Phiếu đã nhập sẽ bị ghi đè ý kiến của các tờ trình được chọn.
- Mỗi lần ghi hàng loạt được lưu vào nhật ký.
## Biểu quyết tờ trình: 3 tùy chọn mới (v1.13)

Chọn ở màn **Tờ trình & kết quả → Cách tính** (ghi vào 15_TO_TRINH).

1. **Chốt mẫu số lúc biểu quyết** (ô L3, mặc định **Có**).
   - Bấm **"Chốt mẫu số các tờ trình chưa chốt"** khi bắt đầu biểu quyết. Số CP dự họp lúc đó được lưu vào cột T, thời điểm vào cột U. Người đến sau không làm tăng mẫu số.
   - Chốt hoặc bỏ chốt riêng từng tờ trình trong form sửa tờ trình.
   - Chọn **Không** thì mẫu số luôn bằng CP dự họp hiện tại (01_THONG_TIN!B11), như trước đây.
2. **Phiếu để trống một tờ trình** (ô L4, mặc định **Tính là Không ý kiến**). Có thể đổi thành **Tính là Không hợp lệ**, hoặc **Không cho phép – báo lỗi** (giống bản cũ).
3. **Phần còn lại tính là** (cột S, chọn riêng từng tờ trình): Đồng ý / Không đồng ý / Không ý kiến.
   - Chỉ cần nhập các phiếu thuộc ý kiến ít. Ý kiến đã chọn = mẫu số trừ các ý kiến còn lại, kể cả phiếu để trống và phiếu không thu về.
   - Có nút chọn nhanh cho tất cả tờ trình.
   - Ở màn Kiểm phiếu biểu quyết có nút chọn nhanh "tất cả Đồng ý / Không đồng ý / Không ý kiến". Bấm lại vào nút đang chọn để bỏ chọn.

Khác:
- Mục 40 ở 13_KIEM_SOAT báo đỏ khi bất kỳ cột kết quả nào bị âm, ví dụ mẫu số chốt quá nhỏ.
- Biên bản Word có thêm biến `{mau_so_chot}` và `{chot_luc}` trong vòng lặp `{#to_trinh}`.
- File cũ được nâng cấp tự động khi mở màn Tờ trình hoặc Kiểm phiếu biểu quyết. Tờ trình, phiếu và trạng thái đã nhập được giữ nguyên.
- Khởi tạo kỳ mới sẽ xóa mẫu số đã chốt.
## Một chỗ chọn "Kỳ này có bầu cử?" (v1.12.1)

- Chỉ chọn ở ô **B15** của 01_THONG_TIN (hoặc trên form Thiết lập).
- File nào còn 2 ô cũ **D9** (bầu HĐQT Có/Không) và **D10** (bầu BKS Có/Không): add-in đổi 2 ô này thành công thức **tự tính theo B15**. Ô có nền xám, bị khóa, không nhập tay nữa.
- Không xóa D9/D10, vì hai tên BAU_HDQT / BAU_BKS trỏ vào 2 ô này và đang được hơn 1.000 ô công thức (07, 08, 09A, 09B, 00_DASHBOARD…) cùng macro khóa nhóm sheet sử dụng.
- Nếu B15 vẫn để mặc định "Có – bầu HĐQT và BKS" trong khi D9/D10 đã chọn "Không", add-in lấy B15 theo lựa chọn cũ ở D9/D10.
- Việc chuyển đổi chạy khi mở Tổng quan, Thiết lập hoặc Kiểm soát. Có ghi nhật ký. Nhớ Lưu (Ctrl+S).
## Kiểm soát theo kỳ bầu cử và tờ trình (v1.12)

Lần đầu mở màn **Kiểm soát**, add-in tự nâng cấp công thức sheet **13_KIEM_SOAT**. Sau đó nhớ **Lưu (Ctrl+S)**. Công thức nằm ngay trong sheet, nên file vẫn tính đúng khi không mở add-in.

- **Theo "Kỳ này có bầu cử?" (01_THONG_TIN!B15):** các mục của nhóm không bầu hiện **KHÔNG ÁP DỤNG** (màu xám) và không tính vào tổng hợp.
  - Chỉ bầu HĐQT: các mục BKS không áp dụng.
  - Chỉ bầu BKS: các mục HĐQT không áp dụng.
  - Không bầu cử: mọi mục ứng viên, cấu hình phiếu bầu, HĐQT, BKS không áp dụng.
- **Phần mới "IV. BIỂU QUYẾT TỜ TRÌNH"** (khi file có sheet tờ trình), gồm 5 mục:
  - 38: phiếu biểu quyết bị lỗi;
  - 39: số tờ đã nhập khớp số Ban kiểm phiếu đếm (15_TO_TRINH!C4);
  - 40: tờ trình có tổng ý kiến vượt mẫu số (cộng lại quá 100%);
  - 41: tờ trình chưa đặt tỷ lệ thông qua;
  - 42: đã kết thúc nhập phiếu biểu quyết.

  Khi chưa có tờ trình nào, cả 5 mục hiện KHÔNG ÁP DỤNG.
- Phần chốt kết quả thành **V** (mục 43, 44). Điều kiện "Không chốt khi còn lỗi" chỉ xét nhóm có bầu, và xét thêm kết quả tờ trình.
- Sửa lỗi có sẵn trong file mẫu: mục 33 ghi nhầm "Bằng phiếu… cần bầu lại", nay ghi đúng "Đã kết thúc nhập phiếu" (BKS, 01_THONG_TIN!B32).
## Sức chứa theo danh sách cổ đông và phiếu "Không tính" (v1.11)

**Sức chứa tự động theo danh sách cổ đông từng năm**
- Add-in tự dò số dòng của các sheet 02_CO_DONG, 02B_CHECKIN, 04_DANG_KY, 05/06 (phiếu bầu), 09A/09B (bầu lại), 16_KP_TO_TRINH. Không còn cố định 615 / 300 dòng.
- Khi mở **Tổng quan**, **Danh sách cổ đông** hoặc **Check-in**: nếu số cổ đông lớn hơn sức chứa, add-in tự thêm dòng cho tất cả các sheet trên. Số dòng = số cổ đông + ít nhất 20, làm tròn lên bội số 50 (VD 615 cổ đông → 650 dòng; 700 → 750).
- Khi **nhập danh sách mới** đông hơn sức chứa, add-in mở rộng trước rồi mới ghi danh sách.
- Chỉ thêm dòng, không xóa và không đổi dữ liệu cũ. Công thức, định dạng, ô nhập, danh sách chọn ở dòng mới giống dòng trên. Mỗi lần mở rộng được ghi vào 14_NHAT_KY.
- Khi kết quả **ĐÃ CHỐT** hoặc kỳ đang **khóa**: add-in không mở rộng, chỉ báo để mở chốt trước.
- Sau khi mở rộng nhớ bấm **Lưu (Ctrl+S)**.

**Phiếu biểu quyết: ô "Không tính" (cổ đông có lợi ích liên quan)**
- Màn **Kiểm phiếu biểu quyết**: dưới mỗi tờ trình có ô tích **"Không tính – cổ đông có lợi ích liên quan"**.
- Tích ô này thì sheet ghi ký hiệu **"-"**. Số CP của phiếu đó:
  - không cộng vào Đồng ý / Không đồng ý / Không ý kiến / Không hợp lệ;
  - tự trừ khỏi **mẫu số** của tờ trình đó (15_TO_TRINH cột G).
- Có thể nhập trực tiếp trên sheet 16_KP_TO_TRINH: 1, 2, 3, X hoặc **-**.
- Cột F ở 15_TO_TRINH ("CP không được BQ – nhập thêm") giữ lại cho CP không có phiếu. Thường để trống.
- File đã có sheet tờ trình từ bản cũ: lần đầu mở màn Tờ trình hoặc Kiểm phiếu biểu quyết, add-in tự nâng cấp công thức. Nhớ Lưu (Ctrl+S).
## Giao diện mới và sửa lỗi nghiệp vụ (v1.10)

- Giao diện mới:
  - Thanh tiêu đề màu xanh đậm; thẻ, nút và danh sách bo góc, có đổ bóng nhẹ.
  - Ô tìm kiếm dạng viên, có biểu tượng kính lúp.
  - Nút chọn dạng nhóm; ô số liệu to, dễ đọc.
  - Cửa sổ lớn có menu bên trái kiểu phần mềm.
- Check-in:
  - Sửa lại check-in thì **giữ nguyên giờ check-in ban đầu**, vì báo cáo khai mạc 02C tính theo giờ này.
  - Mỗi lần sửa được ghi vào 14_NHAT_KY.
- Hủy check-in: **không cho hủy** nếu cổ đông đã có phiếu bầu hoặc phiếu biểu quyết được nhập. Phải xóa phiếu trước.
- Chốt:
  - Điều kiện chốt theo ô "Kỳ này có bầu cử?". Kỳ không bầu cử vẫn chốt được.
  - Thêm điều kiện: tờ trình phải có kết quả chính thức.
- Bản rà soát nghiệp vụ và các đề xuất tiếp theo: xem DANH_GIA_NGHIEP_VU.md.
## Kỳ này có bầu cử? (v1.9)

- Màn **Thiết lập đại hội** có thêm ô **"Kỳ này có bầu cử HĐQT / BKS?"** (01_THONG_TIN!B15). Lần đầu mở màn này, add-in tự thêm dòng đó vào sheet.
- Các lựa chọn:
  - **Có – bầu HĐQT và BKS**: hiện đủ các màn.
  - **Chỉ bầu HĐQT** / **Chỉ bầu BKS**: Kiểm phiếu và Kết quả chỉ hiện nhóm được bầu; Tổng quan ẩn khối còn lại.
  - **Không bầu cử**: ẩn các màn Ứng viên, Phát phiếu, Kiểm phiếu, Kết quả, Công bố & biên bản; Tổng quan ẩn khối HĐQT/BKS.
- Lưu xong là menu đổi ngay. Nhớ Ctrl+S để lưu file.

## Danh sách cổ đông (v1.9)

- Trong danh sách không còn ô tick LK. Thay vào đó là biểu tượng:
  - ô **xanh "✔ LK"** = đã lưu ký;
  - ô **xám "LK" gạch ngang** = chưa lưu ký.
- Đổi trạng thái lưu ký trong form chi tiết → *Sửa thông tin*.
- Số cổ phần hiện màu xanh đậm.

## Ribbon "ĐHĐCĐ – File" trong file .xlsm

Tab này nằm trong file Excel (macro), hiện ngay khi mở file, không cần Internet hay khung add-in.

- **Đi tới**: mở nhanh các sheet.
- **In phiếu đã dựng**: mở hộp thoại in của sheet IN_TAM. **Xuất PDF**: báo cáo tham dự, kết quả tờ trình, biên bản HĐQT / BKS, công bố; lưu vào thư mục `DHCD_2026_XUAT_PDF` cạnh file đang mở. **Xuất tất cả** tự bỏ biên bản bầu cử khi kỳ không bầu cử.
- **Sao lưu ngay**: chép nguyên file, gồm cả thay đổi chưa bấm Lưu, vào thư mục `DHCD_2026_SAO_LUU` cạnh file đang mở. Năm trong tên thư mục lấy theo ngày họp ở 01_THONG_TIN!B5; chưa nhập ngày họp thì lấy năm hiện tại. **Mở thư mục**: mở nhanh hai thư mục này. **Xem kỳ trước**: mở sheet 17_LUU_TRU_KY.
- Check-in, kiểm phiếu, chốt, xóa dữ liệu vẫn làm trong add-in.

Mã nguồn: thư mục `Ribbon_File`.

## Tự mở khung add-in – lưu ý quan trọng

- Cài bằng nút **Cài / cập nhật** trên ribbon thì Excel tự nạp, không cần mục này. Với cách cài cũ (CaiDat.cmd, add-in nằm ở mục **Developer Add-ins**), Excel **không tự nạp** add-in khi mới khởi động. Vì vậy file mở ra chưa có khung, chưa có tab ĐHĐCĐ.
- Cách dùng: mỗi lần khởi động Excel, bấm **Home → Add-ins → DHD Check-in** một lần. Từ đó, các file đã bật "Tự mở khung add-in" sẽ tự hiện khung khi mở.
## Danh sách cổ đông: ĐKSH, SĐT, địa chỉ, lưu ký (v1.8)

- Lần đầu mở màn **Danh sách cổ đông**, add-in tự thêm 4 cột vào `02_CO_DONG`. Sau đó nhớ **Lưu file (Ctrl+S)**.
  - **J – Số ĐKSH**: CCCD, ID hoặc Passport.
  - **K – Số điện thoại**.
  - **L – Địa chỉ**.
  - **M – Lưu ký**: ghi `x` nếu cổ đông đã lưu ký.
  - Cột J và K để dạng chữ nên không mất số 0 ở đầu.
- Tìm kiếm ở màn Danh sách cổ đông và màn Check-in:
  - tìm được theo tên, mã CĐ, **số ĐKSH**, **SĐT** và STT;
  - **không** tìm theo địa chỉ;
  - gõ 5 chữ số trở lên là tìm được, không cần gõ đủ.
- Danh sách hiện **toàn bộ** cổ đông và **cuộn** được. Có thêm bộ lọc *Đã lưu ký* / *Chưa lưu ký*.
- Danh sách chỉ hiện thông tin cần khi đại hội: tên, **số ĐKSH**, **số CP**, đã dự họp. Bấm vào một dòng để mở **form xem chi tiết** (mã CĐ, ĐKSH, SĐT, địa chỉ, lưu ký, CP, hình thức tham dự, kiểm tra, ghi chú). Trong form có nút *Sửa thông tin*; ở màn Check-in có link *Xem chi tiết*. Đóng form bằng ✕ hoặc phím Esc (v1.8.1).
- Ô **LK** ở mỗi dòng: tick là ghi nhận cổ đông đã lưu ký ngay, và nhật ký có ghi lại.
- Bấm vào một dòng để sửa ĐKSH, SĐT, địa chỉ, lưu ký.
- Bổ sung hàng loạt: trong Excel chọn các cột **Mã CĐ | Số ĐKSH | SĐT | Địa chỉ | Lưu ký**, Ctrl+C, rồi dán vào mục *Cập nhật … theo mã cổ đông*.
  - Dùng được cả khi đã check-in.
  - Ô để trống không xóa dữ liệu cũ.
## Cửa sổ lớn – giao diện dạng phần mềm (mới ở v1.7)

- Trên thanh tiêu đề của taskpane, bấm **⧉** để mở **cửa sổ lớn**, chiếm gần toàn màn hình:
  - menu chức năng cố định bên trái,
  - các ô nhập xếp **nhiều cột**, chữ và ô nhập to hơn.
- Cửa sổ lớn và taskpane dùng **chung chức năng và dữ liệu**. Tùy công việc, bạn chọn kiểu hiển thị:
  - **Taskpane**: vừa nhập vừa nhìn sheet Excel.
  - **Cửa sổ lớn**: nhập liệu nhiều, chẳng hạn kiểm phiếu, check-in, thiết lập.
- **Phải giữ taskpane mở** trong khi dùng cửa sổ lớn. Cửa sổ lớn không tự đọc/ghi Excel mà nhờ taskpane làm cầu nối. Khi cửa sổ lớn mở, taskpane hiện dòng màu xanh "Cửa sổ lớn đang mở".
- Đóng cửa sổ lớn: bấm **✕** ở góc trên cửa sổ lớn, hoặc "Đóng cửa sổ lớn" trên taskpane.
- Cần Microsoft 365 hoặc Excel 2021 trở lên.

## Ô nhập số (v1.7.1)

Các ô số tự định dạng kiểu Việt Nam khi gõ: dấu chấm phân cách hàng nghìn, dấu phẩy phần thập phân (ví dụ `1.245.000`, `51,5`). Phím `.` trên bàn phím số được hiểu là dấu thập phân `,`.

## Tiện ích trên thanh "Người thao tác"

- **A− / A+**: thu nhỏ hoặc phóng to toàn bộ khung add-in. Máy nhớ lựa chọn này.
- **Theo sheet** (mặc định bật): mở chức năng nào thì Excel tự chuyển sang sheet tương ứng, ví dụ Check-in → `02B_CHECKIN`, Kiểm phiếu BKS → `06_KP_BKS`. Bỏ tích nếu không muốn Excel nhảy sheet.

## Bản sao tự động khi chốt (mới ở v1.6)

- Khi bấm **CHỐT KẾT QUẢ & KHÓA**, sau khi khóa xong, add-in **tự tải bản sao** của file về thư mục **Downloads**. Tên theo dạng:
  `DHCD_<mã kỳ>_v<phiên bản>_DA_CHOT_<yyyymmdd_hhmm>.xlsm`, ví dụ `DHCD_2027_v1_DA_CHOT_20270404_1130.xlsm` (file không có macro thì đuôi `.xlsx`).
- **Phiên bản** tăng mỗi lần chốt lại cùng một kỳ (mở chốt để sửa → chốt lại → v2, v3…). Tên bản sao được ghi vào nhật ký.
- Không cần tự "Save a Copy" và chọn "Đã lưu" ở B44 nữa: add-in tự điền.
- Nút **Tải bản sao ngay** dùng được bất kỳ lúc nào.
  - Trước khi chốt, tên có chữ `NHAP`.
  - Sau khi chốt, tên có chữ `DA_CHOT_BANSAO`.
- Khi mở một bản sao tự động, thanh trên cùng hiện **💾 BẢN LƯU <kỳ> v<n>**. Add-in không cho "Khởi tạo kỳ mới" trên bản lưu, để tránh xóa nhầm hồ sơ.
- Muốn bản sao về thẳng thư mục lưu trữ: chuyển file từ Downloads sang thư mục đó. Add-in chạy trên nền web nên không tự chọn được thư mục.

## Lưu trữ kết quả các kỳ (mới ở v1.5)

- Khi **Chốt kỳ** (Kết thúc → Chốt & nhật ký), add-in tự ghi kết quả kỳ vào sheet **17_LUU_TRU_KY**. Mỗi dòng có cột Mã kỳ, Phần, …; các phần gồm:
  - TỔNG QUAN: ngày họp, số CĐ / CP dự họp, tỷ lệ
  - HĐQT, BKS: từng ứng viên, số phiếu, tỷ lệ, kết quả
  - TỜ TRÌNH: CP và tỷ lệ Đồng ý / Không đồng ý / Không ý kiến, kết quả
  - DỰ HỌP (tùy chọn): danh sách cổ đông dự họp
  - CHECK-IN (v1.27, cùng tùy chọn trên): từng lượt check-in, hình thức, người được ủy quyền, giấy ủy quyền, giờ
  - PHIẾU BIỂU QUYẾT, PHIẾU HĐQT, PHIẾU BKS (v1.27): ý kiến hoặc số phiếu bầu trên từng tờ phiếu
- Từ v1.27, khi **xóa dữ liệu để sang kỳ mới** mà kỳ cũ chưa chốt, add-in cũng ghi kỳ cũ vào sheet này và đánh dấu "chưa chốt".
- Sheet này **cộng dồn qua các kỳ**: tạo kỳ mới không xóa nó. Nếu mở chốt rồi chốt lại cùng một kỳ, dòng cũ của kỳ đó được thay bằng dòng mới.
- Sheet khóa bằng **mật khẩu lưu trữ** riêng:
  - Đặt ở lần chốt đầu tiên. Để trống thì dùng luôn mật khẩu khóa kỳ.
  - Các kỳ sau phải nhập đúng mật khẩu này mới chốt được.
  - Muốn sửa tay trên sheet: Review → Unprotect Sheet và nhập mật khẩu lưu trữ.
- Màn **Tra cứu kỳ trước** (Kết thúc → Tra cứu kỳ trước) có:
  - Bảng so sánh các kỳ: CĐ, CP dự họp, tỷ lệ, số trúng cử, số tờ trình thông qua.
  - Chi tiết từng kỳ, kèm ô **Tra cứu theo cổ đông**: gõ mã, tên hoặc tên người được ủy quyền để xem check-in và ý kiến từng phiếu. Đánh dấu **Tìm ở mọi kỳ** để xem cùng một cổ đông qua các năm.
- Không lưu số CCCD vào sheet lưu trữ. Kỳ đã lưu trước v1.27 không có phần CHECK-IN và PHIẾU; xem trong file của kỳ đó.

## Biểu quyết tờ trình (menu ☰ → Biểu quyết tờ trình) – mới ở v1.4

1. **Tờ trình & kết quả** → bấm **Tạo sheet tờ trình** (chỉ làm 1 lần/file). Add-in thêm 2 sheet sau `09B_KP_BL_BKS`:
   - `15_TO_TRINH`: danh sách tờ trình số 1, 2, 3… (tối đa 30) và bảng kết quả tự tính bằng công thức.
   - `16_KP_TO_TRINH`: mỗi tờ phiếu biểu quyết 1 dòng (tối đa 300). Ký hiệu: **1** Đồng ý · **2** Không đồng ý · **3** Không ý kiến · **X** Không hợp lệ.
2. **+ Thêm tờ trình**: nhập nội dung, chọn loại nghị quyết. Tỷ lệ được điền sẵn và sửa được:
   - Thông thường: **trên 50%**
   - Đặc biệt (Điều lệ Đ21.1): **từ 65%**
   - Khác: tự nhập tỷ lệ
   - Nếu có cổ đông liên quan không được biểu quyết, nhập số CP của họ để trừ khỏi mẫu số.
3. **Kiểm phiếu biểu quyết**:
   - Gõ số phiếu (= STT cổ đông, mã BQ-xxxx, khớp HĐ-xxxx ở 04_DANG_KY) rồi Enter.
   - Chọn ý kiến cho từng tờ trình. Nút "Tất cả Đồng ý" chọn nhanh cho cả phiếu.
   - Lưu.
   - Muốn sửa hoặc xóa một phiếu: gõ lại số phiếu đó.
4. Phiếu bị gắn LỖI khi mã không có trong 04_DANG_KY, trùng phiếu, ký hiệu sai, hoặc thiếu ý kiến cho một tờ trình.
5. **Cách tính:**
   - Mẫu số = CP có quyền biểu quyết dự họp (`01_THONG_TIN!B11`) trừ CP không được biểu quyết.
   - Tỷ lệ của từng ý kiến = số CP của ý kiến đó / mẫu số.
   - Phần không có phiếu thu về được hiện ở dòng "Không biểu quyết / chưa thu".
6. **Kết thúc nhập**: chọn "Đã nhập xong" và nhập số tờ Ban kiểm phiếu đếm. Kết quả chuyển từ "TẠM TÍNH" sang **THÔNG QUA / KHÔNG THÔNG QUA** khi đủ 3 điều kiện:
   - Trạng thái là "Đã nhập xong".
   - Không còn phiếu lỗi.
   - Số tờ đã nhập khớp số tờ đếm.
7. Xuất biên bản bằng mẫu **Biên bản kiểm phiếu biểu quyết tờ trình** (màn Xuất Word). Biến trong mẫu:
   - `{tt_so_phieu}`, `{tt_so_phieu_hop_le}`, `{tt_so_thong_qua}`, `{tt_ban_nhap}`
   - Vòng lặp `{#to_trinh}…{/to_trinh}` với các biến: `{so}` `{noi_dung}` `{loai}` `{nguong}` `{mau_so}` `{cp_loai_tru}` `{mau_so_chot}` `{chot_luc}` `{dong_y}` `{tl_dong_y}` `{khong_dong_y}` `{tl_khong_dong_y}` `{khong_y_kien}` `{tl_khong_y_kien}` `{khong_hop_le}` `{tl_khong_hop_le}` `{khong_bieu_quyet}` `{tl_khong_bieu_quyet}` `{ket_qua}`
8. Chốt kỳ sẽ khóa cả 2 sheet này. Khi tạo kỳ mới:
   - Phiếu biểu quyết luôn bị xóa.
   - Danh sách tờ trình bị xóa, trừ khi tích "giữ".

## Xuất biên bản ra Word (menu ☰ → Kết thúc → Xuất biên bản Word)

- **Mẫu có sẵn:** Biên bản kiểm phiếu HĐQT và BKS. Bấm **Xuất Word**, file .docx sẽ lưu vào thư mục Tải về (Downloads).
- **Mẫu riêng:** bấm **Tải mẫu về để sửa**, hoặc lấy trong thư mục `Mau_Word`. Sửa bằng Word theo ý (font, logo, câu chữ) nhưng **giữ nguyên các `{biến}`**. Sau đó vào **Thêm mẫu .docx của bạn**, bấm **Lưu mẫu vào file**, rồi **Ctrl+S**. Mẫu được lưu ngay trong file Excel nên mang sang máy khác vẫn dùng được (tổng dung lượng mẫu tối đa khoảng 1,2 MB).
- **Danh sách biến:** bấm **Hiện** để xem tên biến kèm giá trị hiện tại.

| Cú pháp | Ý nghĩa |
|---|---|
| `{cong_ty}`, `{ngay_dh}`, `{dia_diem}`, `{cp_du_hop}`, `{ty_le_du_hop}`… | Giá trị đơn |
| `{hdqt_phieu_phat}`, `{hdqt_cp_hop_le}`, `{hdqt_tl_hop_le}`, `{hdqt_ket_luan}`… | Số liệu HĐQT. BKS dùng tiền tố `bks_` |
| Một dòng bảng: `{#hdqt_ds}{hang}` · `{ma}` · `{ho_ten}` · `{so_phieu}` · `{ty_le}` · `{ket_qua}{/hdqt_ds}` | Dòng bảng nhân lên theo số ứng viên |
| `{#hdqt_trung_cu}{stt}. {ho_ten}{/hdqt_trung_cu}` | Danh sách người trúng cử |
| `{#ban_kiem_phieu}{stt}. {ho_ten} – {chuc_vu}{/ban_kiem_phieu}` | Danh sách Ban kiểm phiếu |
| `{#doan_chu_tich}{stt}. {ho_ten} – {chuc_vu}{/doan_chu_tich}` | Danh sách Đoàn chủ tịch (Chủ tọa + B59:B64) |
| `{#ban_thu_ky}{stt}. {ho_ten} – {chuc_vu}{/ban_thu_ky}` | Danh sách Ban thư ký (Thư ký + B65:B66) |
| `{#hdqt_ban_nhap}{hdqt_ban_nhap}{/hdqt_ban_nhap}` | Chỉ hiện khi kết quả còn là bản nháp |

## Chốt và khóa kỳ đại hội

1. Vào **Chốt & nhật ký**. Khi đủ điều kiện, nhập **mã kỳ** (ví dụ 2027), tên kỳ và **mật khẩu khóa** (nhập 2 lần), rồi bấm **CHỐT KẾT QUẢ & KHÓA**, sau đó **Ctrl+S**.
   - Mọi ô nhập liệu trên các sheet bị **khóa bằng mật khẩu**, kể cả khi gõ trực tiếp trên sheet.
   - **Mất mật khẩu thì không mở được.** Hãy ghi mật khẩu vào nơi an toàn.
2. Muốn sửa lại: bấm **Mở chốt**, nhập mật khẩu và lý do. Việc mở chốt được ghi vào nhật ký.

## Kết thúc kỳ và xóa dữ liệu nhập (menu ☰ → Kết thúc → Kỳ đại hội) – v1.32

1. Nên **chốt** kỳ cũ trước. Nếu chưa chốt, bước xóa tự lưu kỳ cũ vào 17_LUU_TRU_KY: nhập mã kỳ, tên kỳ cũ và mật khẩu lưu trữ. Lưu không được thì add-in dừng, chưa xóa gì. Chỉ khi là dữ liệu tập dượt mới đánh dấu **không lưu trữ**.
2. Vào **Kỳ đại hội**, bấm **Kết thúc kỳ, xóa dữ liệu nhập…**. Kỳ cũ đã khóa thì nhập mật khẩu khóa. Không cần thông tin kỳ mới.
3. Đánh dấu những phần muốn giữ: cổ đông, nội dung tờ trình, ứng viên, thành phần ký.
4. **Bước 1 – Tải bản sao**, mở thử, đánh dấu xác nhận.
5. **Bước 2** – gõ `XOA`, bấm nút xóa 2 lần. Sau đó File → Save As, đặt **tên file mới**.
6. Khi nào chuẩn bị đại hội mới: mở file đó, vào **Kỳ đại hội**, bấm **Tạo kỳ mới**.

**Luôn giữ:** tỷ lệ tiến hành đại hội lần 1/2/3 và tỷ lệ thông qua (00_DIEU_LE); loại nghị quyết, tỷ lệ, cách so sánh, cách tính phiếu trống và phần còn lại của tờ trình (15_TO_TRINH cột C:E, S, ô L3:L4); tiêu chí phiếu bầu, ngưỡng trúng cử, cách chia phiếu (01_THONG_TIN); thông tin công ty; mọi công thức và mẫu in; 17_LUU_TRU_KY. Add-in đọc lại các ô quy tắc sau khi xóa và báo nếu có ô bị khác.

**Luôn xóa:** check-in, phiếu bầu, phiếu biểu quyết, mẫu số đã chốt, nhật ký, sổ in 18_IN_AN, sheet IN_TAM.

Mở nhầm hoặc cần quay lại: mở bản sao, vào Kỳ đại hội, bấm **Dùng bản lưu này làm file chính**.
## Cài trên máy khác (bộ cài `Bo_Cai_Dat`)

1. Chép nguyên thư mục `Bo_Cai_Dat` sang máy cần dùng.
2. Đóng hết Excel, bấm đúp `CaiDat.cmd`. Không cần quyền Administrator và không cần thư mục chia sẻ.
3. Mở Excel, tab **ĐHĐCĐ** sẽ hiện. Nếu chưa thấy: Insert → My Add-ins → DEVELOPER ADD-INS → DHD Check-in.

Gỡ: bấm đúp `GoCaiDat.cmd`. Máy dùng add-in cần có Internet vì giao diện được tải từ GitHub Pages.

**Tự mở cùng file:** vào **Tổng quan → Gắn add-in với file này**, tích chọn rồi bấm Ctrl+S. Từ đó, máy nào đã cài add-in chỉ cần mở file là khung add-in tự hiện.

Khi đổi manifest: sửa `manifest.xml` trong thư mục `DHD_Checkin_Addin`, chép đè sang `Bo_Cai_Dat\manifest.xml`, rồi chạy lại `CaiDat.cmd` trên từng máy (đóng hết Excel trước).

## Điều hướng

| Nút / phím | Tác dụng |
|---|---|
| **←** trên thanh tiêu đề (Alt+←) | Quay lại màn hình trước |
| **⌂** (Alt+Home) | Về Tổng quan |
| **☰** | Danh sách tất cả chức năng (bấm ra ngoài hoặc Esc để đóng) |
| **Alt+PageUp / Alt+PageDown** | Sang bước trước hoặc sau theo quy trình |
| Nút cuối trang | Sang bước trước/sau (có ghi tên bước) và ↑ lên đầu trang |

Add-in này dùng cho file `DHD_Kiem_Soat_Bau_Cu_HDQT_BKS_DA_CAP_NHAT.xlsx`. Nó **chỉ là giao diện nhập liệu**: dữ liệu và mọi công thức (kết luận phiếu, kết quả, kiểm soát) vẫn nằm trong file Excel. Add-in ghi vào đúng các ô nhập (nền vàng, không khóa) và đọc lại kết quả do công thức tính.

## Nút trên Ribbon (tab ĐHĐCĐ)

Xem bảng 13 nút ở mục **Ribbon "ĐHĐCĐ"** đầu tài liệu. Màn hình nào cũng có menu ☰ để chuyển sang màn hình khác.

## Các màn hình và sheet tương ứng

| Màn hình | Sheet | Chức năng |
|---|---|---|
| Tổng quan | 00_DASHBOARD | Số liệu tham dự, tình hình HĐQT/BKS, trạng thái kiểm soát, quy trình 11 bước |
| Thiết lập đại hội | 01_THONG_TIN | Thông tin đại hội, số ghế, tiêu chí phiếu, ngưỡng trúng cử, cách chia đều, Ban kiểm phiếu. Danh sách chọn giống hệt trong Excel |
| Danh sách cổ đông | 02_CO_DONG | Tìm kiếm, sửa từng dòng; nhập cả danh sách bằng cách dán 3 cột (chỉ khi chưa check-in và chưa có phiếu) |
| Ứng viên | 03_UNG_VIEN | Thêm, sửa, xóa ứng viên; sắp xếp ABC tiếng Việt (theo tên, rồi họ, rồi tên đệm). Tự khóa khi đã có phiếu để tránh lệch cột |
| Check-in | 02B_CHECKIN | Trực tiếp, ủy quyền cho cổ đông, ủy quyền cho người ngoài; có ô CP ủy quyền một phần; hủy check-in |
| Báo cáo tham dự | 02C_BC_THAM_DU | Lần triệu tập, giờ chốt số liệu, điều kiện tiến hành (Đ19) |
| Phát phiếu & thu phiếu | 04_DANG_KY | Tra mã phiếu HĐ-/BK-, lọc phiếu chưa thu |
| Kiểm phiếu | 05 / 06 / 09A / 09B | Gõ số phiếu rồi Enter, ghi số phiếu bầu hoặc đánh dấu x, đánh dấu lỗi hình thức. Hiện ngay cảnh báo vượt quyền bầu, quá số ghế… Sau khi lưu, hiện kết luận do Excel tính. Có sửa/xóa phiếu và kết thúc nhập (B31–B34, 09_BAU_LAI B6/B28, D6/D28) |
| Kết quả & bầu lại | 07 / 08 / 09_BAU_LAI | Xếp hạng, trúng cử, thông số kiểm phiếu, bảng bầu lại |
| Kiểm soát | 13_KIEM_SOAT | 39 kiểm tra; lọc các mục cần xử lý; bấm vào một mục để tới đúng chỗ sửa |
| Công bố & biên bản | 12 / 10 / 11 | Văn bản công bố (có nút sao chép), trạng thái BẢN NHÁP, mở nhanh các sheet cần in |
| Chốt & nhật ký | 01_THONG_TIN B44:B47, 14_NHAT_KY | Kiểm tra điều kiện rồi chốt; mở chốt phải ghi lý do; ghi nhật ký |
| Tờ trình & kết quả | 15_TO_TRINH | Danh sách tờ trình, tỷ lệ thông qua, kết quả và tỷ lệ từng ý kiến, kết thúc nhập |
| Kiểm phiếu biểu quyết | 16_KP_TO_TRINH | Nhập phiếu Đồng ý / Không đồng ý / Không ý kiến / Không hợp lệ cho từng tờ trình |

## Quy tắc an toàn

- Phải nhập **Người thao tác** (nút 👤 trên thanh tiêu đề) thì mới ghi được. Tên này được ghi vào cột người check-in, người nhập phiếu, người chốt và nhật ký.
- Sau khi **ĐÃ CHỐT**, add-in chặn mọi thao tác sửa dữ liệu.
- Các thao tác quan trọng được tự ghi vào `14_NHAT_KY`: sửa thiết lập, sửa hoặc nhập danh sách cổ đông, thêm/xóa/sắp xếp ứng viên, hủy check-in, sửa/xóa phiếu, đổi trạng thái nhập phiếu, chốt và mở chốt.
- Ghi bằng add-in **không** đi qua Data Validation của Excel, vì vậy add-in tự kiểm tra lại các quy tắc: số phiếu có trong 04_DANG_KY và không trùng, số phiếu bầu là số nguyên ≥ 0, không vừa ghi số vừa đánh x, đủ điều kiện mới cho chốt.
- Nhiều máy dùng cùng lúc: để file trên OneDrive/SharePoint và mọi máy mở **cùng một file**.

## Cập nhật lên GitHub (repository addin_codong)

Tải toàn bộ nội dung thư mục `web` lên, **giữ nguyên thư mục con `pages`**:

```
taskpane.html  app.css  core.js
icon-16/32/80.png  home-16/32/80.png  vote-16/32/80.png
pages/  (home.js, setup.js, codong.js, ungvien.js, checkin.js, thamdu.js,
         phieu.js, kiemphieu.js, ketqua.js, kiemsoat.js, bienban.js, chot.js)
```

Ngoài các file trên còn các biểu tượng ribbon `setup`, `codong`, `thamdu`, `kph`, `kpb`, `ketqua`, `totrinh`, `kpbq`, `kiemsoat`, `word`, `chot` (mỗi cái 3 cỡ `-16/-32/-80.png`). Đổi manifest thì cài lại bằng `Bo_Cai_Dat\CaiDat.cmd`.

Lần sau sửa mã: tăng số `?v=1.1.0` trong `taskpane.html` để Excel không dùng bản cũ còn lưu trong bộ nhớ đệm.

## Mới ở v1.23: check-in bằng điện thoại
Xem HUONG_DAN_TRAM_GOOGLE.md. Điện thoại gửi mã qua trạm Google, add-in trên máy tính ghi vào 02B_CHECKIN. Trước khi ghi, cả điện thoại lẫn bàn check-in đều đọc lại dòng của cổ đông: đã có dữ liệu mới thì không ghi đè.

## Mới ở v1.24: check-in điện thoại nhanh hơn
Điện thoại tải sẵn danh sách cổ đông khi mở trang nên quét là hiện tên ngay. Bấm Đúng người – Check-in xong quét tiếp được luôn, việc ghi chạy ngầm và hiện ở danh sách bên dưới: xanh = Excel đã ghi, tím = đang ghi, vàng/đỏ = cần xem lại (bấm Đã xem để bỏ). Mọi lệnh ghi nhiều ô của add-in chỉ làm Excel tính lại một lần.

## Mới ở v1.25: duyệt điện thoại, khóa trạm
Điện thoại mới phải được bấm Cho phép (đối chiếu mã 4 số) mới nhận danh sách và check-in được; chặn được từng máy. Mã kết nối tự ẩn. Trang quét báo rõ lượt nào đã lên trạm (tắt được) và lượt nào chưa gửi. Trạm Google bản 2 chỉ nhận lệnh mở phiên từ máy tính đã khóa. Xem HUONG_DAN_TRAM_GOOGLE.md.
