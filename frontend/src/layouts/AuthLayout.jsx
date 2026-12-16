// Người phụ trách: Phần xác thực
import { Outlet, Link, Navigate, useLocation } from 'react-router-dom';
import { IconBook2, IconClock, IconSparkles } from '@tabler/icons-react';
import BookCover from '../components/common/BookCover';
import { useAuth } from '../context/AuthContext';
import { BOOKS } from '../constants/sampleData';

export default function AuthLayout() {
  const { user } = useAuth();
  const location = useLocation();

  if (user) return <Navigate to={location.state?.from || '/dashboard'} replace />;

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <Link to="/" className="site-brand auth-brand">
          <span className="site-brand-mark"><IconBook2 size={22} /></span>
          <span>FU Library</span>
        </Link>
        <div className="auth-aside-art" aria-hidden="true">
          <div className="auth-art-glow" />
          <div className="auth-art-book"><BookCover book={{ ...BOOKS[1], color: '#e9c987', ink: '#233e32' }} size="lg" /></div>
          <div className="auth-art-card"><IconSparkles size={18} /><span>Tri thức trong tầm tay</span></div>
        </div>
        <div className="auth-aside-copy">
          <span className="auth-kicker"><IconClock size={16} /> Mở cửa mỗi ngày</span>
          <h2>Mỗi trang sách,<br />một chân trời mới.</h2>
          <p>Khám phá kho sách, gửi yêu cầu mượn và quản lý thẻ thư viện trong một nơi.</p>
        </div>
        <div className="auth-aside-hours">
          <span>Thứ Hai – Thứ Sáu</span><strong>7:30 – 21:00</strong>
          <span>Cuối tuần</span><strong>8:00 – 17:00</strong>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-main-top">
          <Link to="/" className="auth-back-link">← Về trang chủ</Link>
          <span>Thư viện Đại học FPT</span>
        </div>
        <div className="auth-card">
          <Outlet />
        </div>
        <p className="auth-footnote">Đăng nhập an toàn · Hỗ trợ bạn đọc mỗi ngày</p>
      </main>
    </div>
  );
}
