# FU Library – Quản lý thư viện
Đồ án SDN302 · Node.js, Express, MongoDB (Mongoose) · React (Vite)

## Chạy dự án
Cần: Node.js 20+, MongoDB ở `127.0.0.1:27017` đã import dữ liệu mẫu (gửi riêng) vào database `management_library`.

```bash
cd backend
npm install
cp .env.example .env
npm start            # http://localhost:5000/api
```

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Tài khoản mẫu được tạo bằng `SEED_PASSWORD` trong `backend/.env`; không có mật khẩu mẫu mặc định. Chỉ chạy seed với mật khẩu bạn tự đặt (ít nhất 6 ký tự).

## Cấu hình khi deploy

Frontend khi chạy production không được gọi `localhost`. Trên nền tảng deploy frontend (ví dụ Vercel), đặt biến môi trường `VITE_API_URL` thành URL API đầy đủ, có hậu tố `/api`, ví dụ `https://<backend-domain>/api`, sau đó chạy deploy lại để Vite đưa giá trị vào bản build. `frontend/.env.example` chỉ dùng cho phát triển local.

Trên backend (ví dụ Render), đặt `CLIENT_URL` bằng domain frontend, không có dấu `/` ở cuối. Nếu frontend có nhiều domain, phân tách bằng dấu phẩy. Đảm bảo `MONGO_URI` trỏ tới MongoDB có thể truy cập từ backend.

Kiểm tra URL `https://<backend-domain>/api` trả HTTP 200 trước khi kiểm tra đăng nhập trên frontend.

Các quy tắc mượn sách có thể cấu hình qua biến môi trường: `FINE_PER_DAY`, `MAX_ACTIVE_BORROWS`, `BORROW_DAYS`, `RENEWAL_DAYS` ở backend và các biến `VITE_*` tương ứng ở frontend. Giá trị mẫu nằm trong `.env.example`.

## Cấu trúc
```text
backend/
├── DAL/database.js     # kết nối MongoDB
├── models/             # xxx.model.js
├── controllers/        # xxx.controller.js
├── routes/             # xxx.route.js + index.js
├── middlewares/        # auth (JWT), error
└── server.js

frontend/src/
├── api/                # gọi backend (axiosClient + xxxApi.js)
├── layouts/            # khung trang: sidebar, topbar
├── components/common/  # component dùng chung
├── pages/              # mỗi màn hình 1 thư mục
├── routes/             # khai báo đường dẫn
├── constants/          # menu, dữ liệu mẫu (xóa khi nối API)
└── styles/app.css      # giao diện
```
