# Tổng hợp cập nhật khi tích hợp các nhánh

## Nhánh đã tích hợp

- `origin/main`: gồm các thay đổi đã được hợp nhất từ `Thien` (PR #1–#4), hoàn thiện yêu cầu mượn trực tuyến, hủy yêu cầu, duyệt/từ chối, lập phiếu tại quầy, trả sách, tính và thu tiền phạt, gia hạn phiếu.
- `origin/minh`: cập nhật giao diện một số màn hình; bổ sung dữ liệu seed; kiểm tra tồn kho sách; sửa logic danh mục và đánh giá.
- `origin/KienNT`: tìm kiếm danh mục, đếm sách theo danh mục, tránh regex đầu vào gây lỗi; thêm cập nhật đánh giá, lọc theo số sao và sắp xếp đánh giá.
- `origin/nguoi5-dashboard`: kiểm tra định dạng email, số điện thoại, MSSV/mã nhân viên và chặn email/MSSV bị trùng.
- `origin/Thien` đã nằm trong lịch sử `origin/main`, nên không cần hợp nhất lần thứ hai.

## Xử lý xung đột và đồng bộ API

- Hợp nhất luồng mượn/trả theo phiên bản mới hơn, đồng thời giữ tùy chọn hạn trả và ghi chú khi thủ thư lập phiếu.
- Bổ sung lại `GET /api/borrows` và `GET /api/borrows/my` để khớp với các màn hình danh sách và dashboard; kiểm tra quyền truy cập theo vai trò.
- Gửi phương thức thanh toán tiền phạt trong request body, đúng với API backend.
- Khi duyệt yêu cầu mượn, loại chính yêu cầu đang duyệt khỏi số lượng phiếu đang hoạt động để không tự chặn yêu cầu ở ngưỡng tối đa.
- Dùng tìm kiếm tên danh mục không phân biệt hoa thường và ký tự regex; đồng bộ tên danh mục sang sách sau khi lưu danh mục thành công.
- Giữ các thay đổi giao diện hiện có trong working tree; các sửa đổi ban đầu đã được lưu tạm và khôi phục.

## Cấu hình và tránh dữ liệu nhạy cảm hard-code

- Quy tắc mượn (tiền phạt/ngày, số phiếu tối đa, thời hạn mượn, số ngày gia hạn) có thể cấu hình qua `FINE_PER_DAY`, `MAX_ACTIVE_BORROWS`, `BORROW_DAYS`, `RENEWAL_DAYS` ở backend và biến `VITE_*` tương ứng ở frontend. Cần đặt các giá trị frontend/backend đồng nhất. Giá trị mặc định để giữ tương thích nằm trong các file `.env.example`.
- Seed đầy đủ tài khoản mẫu yêu cầu `SEED_PASSWORD` do người chạy tự đặt (ít nhất 6 ký tự); không có mật khẩu mẫu mặc định hoặc nút điền sẵn thông tin đăng nhập. Dùng `node scripts/seed.js --books-only` để chỉ nạp sách và danh mục mà không cần mật khẩu seed.
- Tạo tài khoản thành viên yêu cầu mật khẩu ban đầu tối thiểu 6 ký tự.
- Dữ liệu sách/tài khoản trong seed và `sampleData.js` vẫn là dữ liệu minh họa, không phải thông tin đăng nhập production.

## Kiểm tra

- `frontend`: `npm run lint` thành công; còn cảnh báo về hooks/purity ở một số màn hình.
- `frontend`: `npm run build` thành công; Vite cảnh báo bundle JavaScript lớn hơn 500 kB.
- `backend`: `node --check` thành công với controller, route và script đã cập nhật; kiểm tra export của các endpoint mượn/trả và thử cấu hình policy bằng biến môi trường thành công.
- Chạy thử thực tế: backend kết nối MongoDB và `/api` trả HTTP 200; frontend tại `http://localhost:5173/` trả HTTP 200 và tải được danh mục sách thật. Hai endpoint mượn trả HTTP 401 khi chưa đăng nhập như mong đợi.
- Trong lúc khởi động, phát hiện route mượn dùng tên middleware không tồn tại; đã đổi sang `verifyToken` đúng với middleware hiện có.

Các nhánh đã được tích hợp cục bộ trên `main`; chưa push lên GitHub.
