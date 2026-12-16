# Danh sách rà soát logic và lộ trình nâng cấp

> Tài liệu tổng hợp các vấn đề đã được rà soát trong mã nguồn và giao diện tính đến ngày 16/12/2026. Đây là backlog để xử lý theo từng đợt, không phải xác nhận rằng ứng dụng không còn lỗi nào khác. Chưa có mục nào trong tài liệu này được sửa trong lần rà soát.

## Cách cập nhật

- Mỗi mục có mã riêng để tiện trao đổi: `FLOW-*` là lỗi/điểm chưa hợp lý, `POLICY-*` là quy tắc cần thống nhất, `FEAT-*` là đề xuất tính năng.
- Cập nhật trạng thái từ **Chưa sửa** sang **Đang làm** hoặc **Đã xong** sau mỗi đợt.
- Với mục chính sách, chốt quy tắc nghiệp vụ trước khi triển khai.
- Sau khi sửa lỗi luồng, bổ sung kiểm thử hồi quy cho các trường hợp nêu trong tiêu chí hoàn tất.

## Actor và quyền hiện tại

| Actor | Chức năng hiện có |
|---|---|
| Khách (guest) | Xem landing page, đăng ký/đăng nhập; API sách, danh mục và đánh giá cho phép đọc công khai. Các trang kho sách trong giao diện vẫn yêu cầu đăng nhập. |
| Độc giả (member) | Xem/tìm sách; gửi hoặc hủy yêu cầu mượn; xem phiếu của mình, gia hạn theo điều kiện; xem thẻ của mình, sửa hồ sơ; viết/sửa đánh giá sau khi đã mượn và xóa đánh giá của chính mình. |
| Thủ thư (librarian) | Thêm/sửa/xóa sách và danh mục; quản lý thẻ; xem danh sách độc giả; lập phiếu, duyệt/từ chối yêu cầu, nhận trả sách và ghi nhận thu phạt; xóa đánh giá khi cần kiểm duyệt. |
| Quản trị viên (admin) | Xem danh sách/chi tiết tài khoản, tạo tài khoản, đổi vai trò và khóa/mở tài khoản. Backend hiện cũng cho admin tạo phiếu, duyệt/từ chối, nhận trả và ghi nhận thu phạt, nhưng giao diện chưa có trang nghiệp vụ tương ứng. |
| Quản lý (manager) | Xem kho sách và dashboard/báo cáo sách, độc giả, mượn-trả, quá hạn; không có quyền sửa nghiệp vụ thư viện. |

**Lưu ý kiểm soát:** quyền API và quyền giao diện không hoàn toàn đồng nhất ở các thao tác mượn/trả của admin. Các quyền ghi dữ liệu phải tiếp tục được kiểm tra ở backend, không chỉ dựa vào việc ẩn menu.

## Bổ sung dữ liệu sách

Đợt này bổ sung 20 đầu sách vào dữ liệu seed, thuộc các nhóm công nghệ, kỹ năng, tài chính, phát triển cá nhân, tâm lý, lịch sử, khoa học và văn học/truyện:

1. `9780735619678` — Code Complete
2. `9780201835953` — The Mythical Man-Month
3. `9780134757599` — Refactoring
4. `9781593279509` — Eloquent JavaScript
5. `9780262046305` — Introduction to Algorithms
6. `9780134685991` — Effective Java
7. `9780857197689` — The Psychology of Money
8. `9781455586691` — Deep Work
9. `9780374533557` — Thinking, Fast and Slow
10. `9780062316097` — Sapiens: A Brief History of Humankind
11. `9780156012195` — The Little Prince
12. `9780061120084` — To Kill a Mockingbird
13. `9780451524935` — 1984
14. `9780547928227` — The Hobbit
15. `9781594631931` — The Kite Runner
16. `9780735211292` — Atomic Habits
17. `9781473695986` — Brief Answers to the Big Questions
18. `9780375704024` — Norwegian Wood
19. `9780596517748` — JavaScript: The Good Parts
20. `9780596009762` — SQL Cookbook

Ảnh bìa được lưu theo URL trong trường `coverImageUrl` và dùng ảnh Open Library; không tải ảnh vào repository. Form quản lý sách cho phép thủ thư cập nhật URL. Seed chỉ điền URL nếu sách chưa có ảnh, không ghi đè URL ảnh đã được chỉnh thủ công. Điểm sách được tính từ đánh giá trong ứng dụng; sách chưa có đánh giá sẽ không bị gán điểm mẫu. Dữ liệu seed là bổ sung cho 6 đầu sách mẫu đang có.

Để chỉ nạp sách và danh mục, chạy `node scripts/seed.js --books-only` trong thư mục `backend`; chế độ này chỉ ghi collection sách/danh mục và không cần `SEED_PASSWORD`. Seed đầy đủ các tài khoản/dữ liệu mẫu bằng `node scripts/seed.js` vẫn yêu cầu cấu hình `SEED_PASSWORD`.

## 1. Lỗi logic và vận hành đã ghi nhận

### FLOW-01 — Dashboard thủ thư hiển thị dữ liệu mẫu

- **Mức độ:** Cao — ảnh hưởng độ tin cậy của số liệu vận hành.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Trang thủ thư dùng `BOOKS`, `BORROWS`, `TODAY` từ dữ liệu mẫu; một số thống kê còn hard-code. `attention.length - 1` có thể cho số âm.
- **Tham khảo:** [LibrarianHomePage.jsx](../frontend/src/pages/dashboard/LibrarianHomePage.jsx#L11), [LibrarianHomePage.jsx](../frontend/src/pages/dashboard/LibrarianHomePage.jsx#L20).
- **Hướng xử lý:** Lấy dữ liệu từ API báo cáo/phiếu mượn và tính số liệu từ cùng một nguồn dữ liệu thật.
- **Hoàn tất khi:** Thống kê khớp với danh sách phiếu trong cùng khoảng thời gian; không có số âm khi không có dữ liệu.

### FLOW-02 — Không duyệt được phiếu cuối khi chạm giới hạn 5 cuốn

- **Mức độ:** Cao — chặn sai một luồng mượn hợp lệ.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Hàm kiểm tra giới hạn đếm cả phiếu `pending`. Khi duyệt phiếu pending thứ 5, chính phiếu đó đã được tính vào tổng nên có thể bị chặn dù sau khi duyệt số sách đang mượn vẫn là 5.
- **Tham khảo:** [borrow.controller.js](../backend/controllers/borrow.controller.js#L53), [borrow.controller.js](../backend/controllers/borrow.controller.js#L161).
- **Hướng xử lý:** Khi duyệt, loại phiếu hiện tại khỏi phép đếm hoặc kiểm tra hạn mức theo trạng thái sau chuyển đổi.
- **Hoàn tất khi:** Được duyệt đến đúng hạn mức; yêu cầu tiếp theo bị chặn; các phiếu đang quá hạn/nợ phạt vẫn tuân thủ chính sách đã chốt.

### FLOW-03 — Một độc giả có thể gửi yêu cầu trùng cùng một sách

- **Mức độ:** Cao.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Giao diện chỉ nhớ yêu cầu trong state của trang; tải lại trang hoặc dùng thiết bị khác có thể gửi lại. API chưa kiểm tra phiếu đang hoạt động cùng `userId` và `bookId`.
- **Tham khảo:** [BookDetailPage.jsx](../frontend/src/pages/books/BookDetailPage.jsx#L18), [BookDetailPage.jsx](../frontend/src/pages/books/BookDetailPage.jsx#L56), [borrow.controller.js](../backend/controllers/borrow.controller.js#L87).
- **Hướng xử lý:** Chặn trùng ở backend cho các trạng thái còn hiệu lực; giao diện tải trạng thái yêu cầu hiện có và cho phép xem/hủy nếu phù hợp.
- **Hoàn tất khi:** Gửi lặp cùng sách không tạo thêm phiếu; sau khi phiếu kết thúc theo chính sách, độc giả có thể gửi yêu cầu mới.

### FLOW-04 — Sửa/xóa sách có thể lệch với các phiếu chưa trả

- **Mức độ:** Cao — sai tồn kho và mất liên kết với đầu sách.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Sửa số bản chỉ kiểm tra `availableCopies <= totalCopies`, chưa đối chiếu bản đang được mượn. Xóa sách không kiểm tra phiếu đang hoạt động; luồng trả chỉ tăng tồn kho nếu tìm thấy sách.
- **Tham khảo:** [book.controller.js](../backend/controllers/book.controller.js#L148), [book.controller.js](../backend/controllers/book.controller.js#L170), [borrow.controller.js](../backend/controllers/borrow.controller.js#L330).
- **Hướng xử lý:** Không cho giảm tồn dưới số bản chưa trả; không xóa cứng khi còn phiếu hoạt động. Cân nhắc ngừng lưu hành/ẩn sách thay vì xóa.
- **Hoàn tất khi:** Không thể tạo tồn kho âm hoặc làm mất bản ghi đang mượn; trả sách sau khi ngừng lưu hành vẫn được ghi nhận đúng.

### FLOW-05 — Ngày UTC có thể lệch ngày nghiệp vụ tại Việt Nam

- **Mức độ:** Cao — có thể ảnh hưởng hạn trả, quá hạn và tiền phạt quanh nửa đêm.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Backend lấy ngày bằng `toISOString()` (UTC), trong khi giao diện tính ngày địa phương. Ở Việt Nam, từ 00:00 đến trước 07:00, ngày lịch địa phương có thể khác ngày UTC.
- **Tham khảo:** [borrow.controller.js](../backend/controllers/borrow.controller.js#L7), [report.controller.js](../backend/controllers/report.controller.js#L14), [BorrowListPage.jsx](../frontend/src/pages/borrows/BorrowListPage.jsx#L9).
- **Hướng xử lý:** Thống nhất múi giờ nghiệp vụ `Asia/Ho_Chi_Minh` cho ngày mượn, hạn trả, ngày trả, báo cáo và tiền phạt.
- **Hoàn tất khi:** Kiểm thử sát 00:00 và 07:00 giờ Việt Nam cho kết quả đồng nhất giữa API, giao diện và báo cáo.

### FLOW-06 — Khóa tài khoản/đổi quyền chưa có hiệu lực với token đang dùng

- **Mức độ:** Cao.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Đăng nhập mới bị từ chối nếu tài khoản khóa, nhưng middleware xác thực token mà không tải lại trạng thái/vai trò từ cơ sở dữ liệu. Token cũ có thể tiếp tục được chấp nhận đến khi hết hạn; thay đổi vai trò cũng có thể chưa áp dụng ngay.
- **Tham khảo:** [auth.middleware.js](../backend/middlewares/auth.middleware.js#L16), [auth.controller.js](../backend/controllers/auth.controller.js#L44), [user.controller.js](../backend/controllers/user.controller.js#L140).
- **Hướng xử lý:** Xác thực trạng thái và quyền hiện tại ở backend hoặc có cơ chế thu hồi/phiên bản hóa token. Đảm bảo người bị khóa vẫn có thể thực hiện các thao tác cần thiết như trả sách qua nhân viên.
- **Hoàn tất khi:** Khóa tài khoản và thay đổi quyền có hiệu lực theo thời hạn đã chọn; không làm mất dữ liệu/khả năng xử lý các khoản mượn đang mở.

### FLOW-07 — Hủy yêu cầu làm mất lịch sử

- **Mức độ:** Trung bình — khó tra soát và thống kê.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Hủy yêu cầu đang xóa hẳn phiếu khỏi cơ sở dữ liệu thay vì lưu trạng thái đã hủy.
- **Tham khảo:** [borrow.controller.js](../backend/controllers/borrow.controller.js#L135).
- **Hướng xử lý:** Lưu trạng thái `cancelled`, thời điểm hủy và bên thực hiện; xác định có cần lý do hủy hay không.
- **Hoàn tất khi:** Độc giả/thủ thư xem được lịch sử phù hợp; báo cáo có thể phân biệt yêu cầu bị hủy với yêu cầu bị từ chối.

### FLOW-08 — Tài khoản nhân viên tạo có thể dùng mật khẩu mặc định chung

- **Mức độ:** Cao — rủi ro vận hành khi cấp tài khoản thật.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Nếu bỏ trống mật khẩu ban đầu, backend gán cùng một mật khẩu mặc định cho tài khoản mới.
- **Tham khảo:** [user.controller.js](../backend/controllers/user.controller.js#L77), [MemberFormModal.jsx](../frontend/src/pages/members/MemberFormModal.jsx#L83).
- **Hướng xử lý:** Dùng lời mời đặt mật khẩu hoặc mật khẩu tạm thời riêng; yêu cầu đặt mật khẩu mới khi đăng nhập lần đầu.
- **Hoàn tất khi:** Không tạo được tài khoản mới bằng thông tin xác thực dùng chung; người nhận có quy trình thiết lập mật khẩu rõ ràng.

### FLOW-09 — Sách chưa có đánh giá có thể hiển thị 5 sao

- **Mức độ:** Trung bình — thông tin hiển thị gây hiểu nhầm.
- **Trạng thái:** Đã sửa trong code; chạy seed để đồng bộ lại điểm của các sách mẫu đã tồn tại.
- **Hiện trạng:** Model đặt mặc định rating là 5; trang chi tiết cũng dùng giá trị 5 khi rating rỗng. Khi xóa đánh giá cuối cùng, backend cũng đặt rating về 5.
- **Tham khảo:** [book.model.js](../backend/models/book.model.js#L31), [BookDetailPage.jsx](../frontend/src/pages/books/BookDetailPage.jsx#L115), [review.controller.js](../backend/controllers/review.controller.js#L8).
- **Hoàn tất khi:** Sách không có review hiện “Chưa có đánh giá”; điểm trung bình được tính từ review còn tồn tại. Seed tính lại điểm của các sách mẫu dựa trên review hiện có.

### FLOW-10 — Giờ mở cửa “hôm nay” đang cố định

- **Mức độ:** Thấp — nội dung công khai có thể chỉ sai ngày cuối tuần.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Trang luôn ghi “Mở cửa hôm nay 7:30–21:00”, trong khi footer ghi thứ Bảy–Chủ Nhật 8:00–17:00.
- **Tham khảo:** [LandingPage.jsx](../frontend/src/pages/landing/LandingPage.jsx#L117), [LandingPage.jsx](../frontend/src/pages/landing/LandingPage.jsx#L221).
- **Hướng xử lý:** Hiển thị theo ngày hiện tại hoặc đổi nhãn thành “Giờ ngày thường”; đưa lịch nghỉ/lễ vào cấu hình nếu cần.
- **Hoàn tất khi:** Giờ hiển thị nhất quán ở trang chủ và footer vào ngày thường, cuối tuần, ngày nghỉ.

### FLOW-11 — Lỗi tải thẻ bị hiển thị như chưa được cấp thẻ

- **Mức độ:** Trung bình — người dùng có thể nhận hướng dẫn sai khi API lỗi.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Mọi lỗi tải thẻ đều chuyển thành `null`, sau đó giao diện báo người đọc chưa có thẻ.
- **Tham khảo:** [ReaderHomePage.jsx](../frontend/src/pages/dashboard/ReaderHomePage.jsx#L31), [ReaderHomePage.jsx](../frontend/src/pages/dashboard/ReaderHomePage.jsx#L93).
- **Hướng xử lý:** Phân biệt phản hồi 404 “chưa có thẻ” với lỗi mạng/server; hiển thị trạng thái lỗi và nút thử lại.
- **Hoàn tất khi:** Lỗi API không còn bị trình bày như dữ liệu nghiệp vụ “chưa có thẻ”.

### FLOW-12 — Lời chào dashboard luôn là buổi sáng

- **Mức độ:** Thấp — lỗi nội dung giao diện.
- **Trạng thái:** Chưa sửa.
- **Hiện trạng:** Lời chào không thay đổi theo thời gian.
- **Tham khảo:** [DashboardPage.jsx](../frontend/src/pages/dashboard/DashboardPage.jsx#L25).
- **Hướng xử lý:** Dùng lời chào trung tính hoặc phân loại theo giờ địa phương.
- **Hoàn tất khi:** Lời chào phù hợp thời điểm hoặc không gây sai lệch.

## 2. Quy tắc nghiệp vụ cần thống nhất trước khi sửa

### POLICY-01 — Duyệt yêu cầu có đồng nghĩa với đã giao sách không?

- **Trạng thái:** Cần chốt.
- Nếu thủ thư duyệt trước khi độc giả đến nhận, cần trạng thái giữ sách và hạn nhận.
- Nếu chỉ duyệt tại quầy sau khi giao sách, cần thể hiện rõ bước xác nhận giao sách.
- **Tham khảo:** [approveRequest](../backend/controllers/borrow.controller.js#L149).

### POLICY-02 — Xếp hàng sách khan hiếm theo quy tắc nào?

- **Trạng thái:** Cần chốt.
- Hiện có thể có nhiều yêu cầu pending cho một bản sách; danh sách phiếu mới nhất được trả trước.
- Chốt FIFO, ưu tiên nhóm bạn đọc, hay không đảm bảo giữ sách; sau đó thể hiện chính sách trên giao diện.
- **Tham khảo:** [requestBorrow](../backend/controllers/borrow.controller.js#L110), [getBorrows](../backend/controllers/borrow.controller.js#L69).

### POLICY-03 — Thời hạn mượn có cố định 14 ngày không?

- **Trạng thái:** Cần chốt.
- Luồng duyệt dùng 14 ngày; thủ thư lập phiếu có thể gửi ngày tương lai dài hơn. Quyết định có cho phép ngoại lệ, nhóm nào được quyền và có cần lưu lý do không.
- **Tham khảo:** [borrow.controller.js](../backend/controllers/borrow.controller.js#L240), [borrow.controller.js](../backend/controllers/borrow.controller.js#L275).

### POLICY-04 — Chỉ sinh viên FU được đăng ký/cấp thẻ?

- **Trạng thái:** Cần chốt.
- Nội dung nói “Miễn phí cho sinh viên”, nhưng MSSV không bắt buộc và backend không xác minh email/MSSV. Nếu có cả nhân viên hoặc bạn đọc ngoài trường, cần định nghĩa rõ loại thành viên thay vì mặc định chỉ sinh viên.
- **Tham khảo:** [RegisterPage.jsx](../frontend/src/pages/auth/RegisterPage.jsx#L45), [RegisterPage.jsx](../frontend/src/pages/auth/RegisterPage.jsx#L57), [auth.controller.js](../backend/controllers/auth.controller.js#L60).

### POLICY-05 — Cách tính phạt, ngày nghỉ và thời điểm bắt đầu phạt

- **Trạng thái:** Cần chốt.
- Mức phạt hiện được khai báo cố định 5.000đ/ngày. Cần xác nhận tính ngày lịch hay ngày làm việc, có thời gian ân hạn không, và hạn trả có tính đến giờ đóng cửa/ngày nghỉ không.
- **Tham khảo:** [borrow.controller.js](../backend/controllers/borrow.controller.js#L8), [borrow.controller.js](../backend/controllers/borrow.controller.js#L316).

## 3. Tính năng nâng cấp đề xuất

### FEAT-01 — Quy trình giữ chỗ và nhận sách

- **Ưu tiên:** Cao.
- Các trạng thái gợi ý: `pending` → `ready_for_pickup` → `borrowed` → `returned`; có thêm `cancelled`/`expired` khi phù hợp.
- Quy định hạn đến nhận; tự giải phóng bản sách và chuyển lượt cho người kế tiếp khi hết hạn.

### FEAT-02 — Thông báo cho bạn đọc và nhân viên

- **Ưu tiên:** Cao.
- Nhắc hạn trả, quá hạn, yêu cầu được duyệt/từ chối, sách giữ chỗ sắp hết hạn và thẻ sắp hết hạn.
- Bắt đầu bằng thông báo trong ứng dụng; email/SMS có thể triển khai sau khi chốt hạ tầng và quyền riêng tư.

### FEAT-03 — Quản lý từng bản sách bằng mã vạch/QR

- **Ưu tiên:** Cao khi số đầu sách và số bản tăng.
- Mỗi bản vật lý có mã riêng, vị trí kệ và trạng thái như sẵn sàng, đang mượn, hỏng, mất hoặc thanh lý.
- Giúp thủ thư biết chính xác bản nào được giao/nhận, thay vì chỉ tăng giảm tổng số lượng.

### FEAT-04 — Cấu hình chính sách thư viện

- **Ưu tiên:** Trung bình.
- Cấu hình số bản tối đa, thời hạn mượn, số lần gia hạn, mức phạt và thời gian ân hạn theo loại bạn đọc/tài liệu.
- Lưu lịch sử thay đổi để biết chính sách nào áp dụng tại thời điểm lập phiếu.

### FEAT-05 — Sổ thu phạt và biên nhận

- **Ưu tiên:** Trung bình.
- Ghi số tiền thực thu, thời gian, nhân viên thu, phương thức, mã biên nhận và các lần miễn/giảm có lý do.
- Thay trạng thái Boolean “đã/chưa thu” bằng lịch sử giao dịch nếu thư viện cần đối soát tiền.

### FEAT-06 — Nhật ký thao tác

- **Ưu tiên:** Trung bình.
- Lưu ai đã duyệt/từ chối/trả sách/thu phạt, ai sửa tồn kho hoặc khóa thẻ, thời gian và giá trị trước/sau.
- Hữu ích khi có khiếu nại hoặc cần truy vết sai lệch số liệu.

### FEAT-07 — Xác minh loại thành viên và quy trình cấp thẻ

- **Ưu tiên:** Theo chính sách đã chốt.
- Phân biệt sinh viên, nhân viên và nhóm khác; xác minh mã thành viên/email; quản lý ngày hiệu lực và ngày hết hạn thẻ.
- Có thể bổ sung quy trình mời tài khoản và đặt mật khẩu lần đầu.

### FEAT-08 — Tìm kiếm và báo cáo khi dữ liệu lớn

- **Ưu tiên:** Sau khi luồng cốt lõi ổn định.
- Thêm phân trang, lọc ngày/trạng thái/danh mục, xuất CSV/Excel và giới hạn số dòng báo cáo.
- Kiểm tra hiệu năng khi dữ liệu sách, bạn đọc và phiếu mượn tăng.

## 4. Gợi ý chia thành các đợt sửa

### Đợt 1 — Đúng dữ liệu và không chặn sai luồng

- [ ] FLOW-02: Sửa kiểm tra hạn mức khi duyệt.
- [ ] FLOW-03: Chặn yêu cầu trùng.
- [ ] FLOW-04: Bảo vệ tồn kho khi sửa/xóa sách.
- [ ] FLOW-05: Thống nhất ngày/múi giờ.
- [ ] FLOW-06: Làm cho khóa tài khoản/đổi quyền có hiệu lực đúng chính sách.
- [ ] Thêm kiểm thử hồi quy cho mượn, duyệt, trả và tính phạt.

### Đợt 2 — Chuẩn hóa vòng đời phiếu

- [ ] Chốt POLICY-01, POLICY-02, POLICY-03.
- [ ] Triển khai FEAT-01: giữ chỗ, hạn nhận và hàng đợi.
- [ ] FLOW-07: Lưu trạng thái hủy thay vì xóa lịch sử.
- [ ] Chốt quy tắc gia hạn và tình huống sách có người chờ.

### Đợt 3 — Hoàn thiện vận hành tại quầy

- [ ] FLOW-08: Bỏ mật khẩu mặc định dùng chung.
- [ ] FEAT-03: Theo dõi bản sách vật lý/barcode.
- [ ] FEAT-05: Lịch sử thu phạt và biên nhận.
- [ ] FEAT-06: Nhật ký thao tác.

### Đợt 4 — Thông tin, thông báo và mở rộng

- [ ] FLOW-01, FLOW-09, FLOW-10, FLOW-11, FLOW-12: Sửa dashboard và nội dung giao diện.
- [ ] Chốt POLICY-04 và POLICY-05.
- [ ] FEAT-02: Thông báo tự động.
- [ ] FEAT-04, FEAT-07, FEAT-08: Cấu hình, xác minh thành viên và mở rộng báo cáo.

## 5. Trình tự đề xuất

Ưu tiên xử lý **Đợt 1** trước vì các mục này ảnh hưởng trực tiếp đến số sách, quyền mượn, hạn trả và tiền phạt. Sau đó chốt quy trình “duyệt/giữ sách/nhận sách” trước khi xây thông báo hoặc barcode để tránh phải thay đổi lại luồng dữ liệu.
