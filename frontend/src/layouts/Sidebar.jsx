import { Link, NavLink } from 'react-router-dom';
import { IconBook2, IconClock, IconX } from '@tabler/icons-react';
import { MENU } from '../constants/menu';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const role = user.role;
  const items = MENU.filter((m) => m.roles.includes(role));

  return (
    <>
      <aside className={`app-sidebar${open ? ' is-open' : ''}`} aria-label="Điều hướng chính">
        <div className="app-sidebar-head">
          <Link to="/dashboard" className="app-brand" onClick={onClose}>
            <span className="app-brand-mark"><IconBook2 size={22} stroke={1.8} /></span>
            <span className="app-brand-copy">FU Library<span>Không gian tri thức</span></span>
          </Link>
          <button type="button" className="sidebar-close" onClick={onClose} aria-label="Đóng menu">
            <IconX size={20} />
            </button>
        </div>

        <div className="app-nav-label">Không gian làm việc</div>
        <nav className="app-nav">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              to={to}
              key={to + label}
              end={to === '/dashboard'}
              onClick={onClose}
              className={({ isActive }) => `app-nav-link${isActive ? ' active' : ''}`}
            >
              <Icon size={19} stroke={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="app-sidebar-spacer" />
        <div className="app-sidebar-note">
          <div className="sidebar-note-icon"><IconClock size={18} /></div>
          <div>
            <strong>Thư viện luôn sẵn sàng</strong>
            <span>Tra cứu sách mọi lúc, mọi nơi.</span>
          </div>
        </div>
        <div className="app-sidebar-foot">
          <span className="sidebar-live-dot" />
          Đang hoạt động
          <span className="sidebar-version">FU Library</span>
        </div>
      </aside>
      {open && <button type="button" className="sidebar-backdrop" onClick={onClose} aria-label="Đóng menu điều hướng" />}
    </>
  );
}
