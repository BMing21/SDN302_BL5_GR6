// Người phụ trách: Phần xác thực
import { Outlet, Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Khung đăng nhập và đăng ký dùng bố cục Bootstrap cơ bản.
export default function AuthLayout() {
  const { user } = useAuth();
  const location = useLocation();

  // Đã đăng nhập (hoặc vừa đăng nhập / đăng ký xong) -> chuyển vào trong.
  // Nếu trước đó bị bắt đăng nhập khi vào 1 trang nào đó thì quay lại đúng trang đó.
  if (user) return <Navigate to={location.state?.from || '/dashboard'} replace />;

  return (
    <main className="container min-vh-100 d-flex align-items-center justify-content-center py-4">
      <div className="row w-100 justify-content-center">
        <div className="col-12 col-md-8 col-lg-5 col-xl-4">
          <div className="mb-3"><Link to="/" className="navbar-brand">FU Library</Link></div>
          <div className="card">
            <div className="card-body p-4">
              <Outlet />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
