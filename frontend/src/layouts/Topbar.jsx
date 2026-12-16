import { Link, useLocation, useNavigate } from 'react-router-dom';
import { IconLogout, IconMenu2, IconUserCircle } from '@tabler/icons-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../constants/sampleData';
import { MENU } from '../constants/menu';
import ThemeToggle from '../components/common/ThemeToggle';

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentPage = MENU.find((item) => item.to === pathname && item.roles.includes(user.role))
    || MENU.find((item) => item.to !== '/dashboard' && pathname.startsWith(`${item.to}/`));

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="app-topbar">
      <div className="app-topbar-inner">
        <button type="button" className="mobile-menu-button" onClick={onMenuClick} aria-label="Mở menu điều hướng">
          <IconMenu2 size={21} />
        </button>
        <div className="topbar-page">
          <span>FU LIBRARY <span className="topbar-divider">/</span> {ROLE_LABELS[user.role]?.label}</span>
          <strong>{currentPage?.label || 'Hồ sơ cá nhân'}</strong>
        </div>
        <div className="topbar-actions">
          <Link to="/" className="topbar-home-link">Trang giới thiệu</Link>
          <ThemeToggle />
          <span className="topbar-separator" />
          <Link to="/profile" className="topbar-user" aria-label="Mở hồ sơ cá nhân">
            <span className="topbar-avatar">{user.name?.trim().charAt(0)?.toUpperCase() || <IconUserCircle size={20} />}</span>
            <span className="topbar-user-copy">
              <strong>{user.name}</strong>
              <small>{ROLE_LABELS[user.role]?.label}</small>
            </span>
          </Link>
          <button type="button" className="topbar-logout" onClick={handleLogout} aria-label="Đăng xuất" title="Đăng xuất">
            <IconLogout size={19} />
          </button>
        </div>
      </div>
    </header>
  );
}
