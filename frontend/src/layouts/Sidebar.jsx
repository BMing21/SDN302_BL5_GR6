import { NavLink, Link } from 'react-router-dom';
import { MENU } from '../constants/menu';
import { useAuth } from '../context/AuthContext';

// Mỗi vai trò thấy menu riêng (lọc theo roles trong constants/menu.js)
export default function Sidebar() {
  const { role } = useAuth().user;
  const items = MENU.filter((m) => m.roles.includes(role));

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light border-bottom">
      <div className="container-fluid">
        <Link to="/dashboard" className="navbar-brand">FU Library</Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#main-menu" aria-controls="main-menu" aria-expanded="false" aria-label="Mở menu">
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="main-menu">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            {items.map(({ to, label }) => (
              <li className="nav-item" key={to + label}>
                <NavLink to={to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>{label}</NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
}
