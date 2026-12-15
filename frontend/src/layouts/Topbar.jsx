// Người phụ trách: Phần xác thực
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../constants/sampleData';

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="border-bottom py-2">
      <div className="container-fluid d-flex flex-wrap align-items-center gap-2">
        <Link to="/" className="link-secondary">Trang giới thiệu</Link>
        <span className="text-muted">|</span>
        <span>{user.name} ({ROLE_LABELS[user.role]?.label})</span>
        <div className="ms-auto d-flex gap-2">
          <Link to="/profile" className="btn btn-sm btn-outline-secondary">Hồ sơ cá nhân</Link>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={handleLogout}>Đăng xuất</button>
        </div>
      </div>
    </header>
  );
}
