// Người phụ trách: Người 1 (Thành viên & thẻ thư viện)
import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import MemberFormModal from './MemberFormModal';
import RoleFormModal from './RoleFormModal';
import userApi from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, USER_STATUS } from '../../constants/sampleData';

export default function MemberListPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0); // tăng lên 1 để tải lại danh sách
  const [showCreate, setShowCreate] = useState(false); // form thêm thành viên
  const [roleUser, setRoleUser] = useState(null);       // người đang đổi vai trò

  // Tải danh sách mỗi khi đổi tab vai trò / gõ tìm kiếm (chờ 300ms sau khi gõ xong)
  useEffect(() => {
    const timer = setTimeout(() => {
      userApi.getAll({ role, keyword })
        .then((data) => {
          setUsers(data);
          setError('');
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [role, keyword, refresh]);

  const handleToggleLock = async (u) => {
    const newStatus = u.status === 'locked' ? 'active' : 'locked';
    const action = newStatus === 'locked' ? 'Khóa' : 'Mở khóa';
    if (!window.confirm(`${action} tài khoản của ${u.name}?`)) return;

    try {
      await userApi.updateStatus(u._id, newStatus);
      setUsers(users.map((item) => (item._id === u._id ? { ...item, status: newStatus } : item)));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaved = () => {
    setShowCreate(false);
    setRoleUser(null);
    setRefresh(refresh + 1);
  };

  return (
    <>
      <PageHeader
        title="Thành viên"
        subtitle={loading ? 'Đang tải…' : `${users.length} tài khoản`}
        actions={
          <button className="btn btn-primary" type="button" onClick={() => setShowCreate(true)}>Tạo tài khoản nhân viên</button>
        }
      />
      <div className="py-3">
        <div className="container-xl">
          <div className="row g-3 align-items-end mb-3">
            <div className="col-12 col-md-4">
              <label className="form-label" htmlFor="member-role">Vai trò</label>
              <select id="member-role" className="form-select" value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="all">Tất cả</option>
                {Object.entries(ROLE_LABELS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-8">
              <label className="form-label" htmlFor="member-search">Tìm thành viên</label>
              <input id="member-search" className="form-control" placeholder="Tên, email, MSSV…" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
            </div>
          </div>

          {error && <div className="alert alert-danger" role="alert">{error}</div>}

          <div className="card">
            <div className="table-responsive">
              <table className="table table-striped table-hover mb-0">
                <thead>
                  <tr><th>Thành viên</th><th>Mã số</th><th>Điện thoại</th><th>Vai trò</th><th>Trạng thái</th><th className="w-1" /></tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          <div className="lh-sm">
                            <div className="fw-bold">{u.name}</div>
                            <div className="small text-secondary">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-secondary">{u.studentId || '—'}</td>
                      <td className="text-secondary">{u.phone || '—'}</td>
                      <td><StatusBadge value={u.role} map={ROLE_LABELS} /></td>
                      <td><StatusBadge value={u.status || 'active'} map={USER_STATUS} /></td>
                      <td>
                        {/* Không tự đổi vai trò / tự khóa chính mình */}
                        {u._id !== currentUser._id && (
                          <div className="d-flex">
                            <button className="btn btn-sm btn-outline-secondary me-1" type="button" onClick={() => setRoleUser(u)}>Đổi vai trò</button>
                            <button className="btn btn-sm btn-outline-secondary" type="button" onClick={() => handleToggleLock(u)}>{u.status === 'locked' ? 'Mở khóa' : 'Khóa'}</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!loading && users.length === 0 && (
                    <tr><td colSpan={6} className="text-center text-secondary py-5">Không tìm thấy thành viên nào</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {showCreate && <MemberFormModal onClose={() => setShowCreate(false)} onSaved={handleSaved} />}
      {roleUser && <RoleFormModal user={roleUser} onClose={() => setRoleUser(null)} onSaved={handleSaved} />}
    </>
  );
}
