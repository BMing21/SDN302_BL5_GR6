// Người phụ trách: Người 1 (Thành viên & thẻ thư viện)
// Admin đổi vai trò. Thông tin cá nhân chỉ hiển thị – admin không được sửa (bảo vệ dữ liệu người dùng)
import { useState } from 'react';
import Modal from '../../components/common/Modal';
import userApi from '../../api/userApi';
import { ROLE_LABELS } from '../../constants/sampleData';

export default function RoleFormModal({ user, onClose, onSaved }) {
  const roleOptions = Object.entries(ROLE_LABELS).filter(([key]) => key !== 'member' || key === user.role);
  const [role, setRole] = useState(user.role);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setLoading(true);
      await userApi.updateRole(user._id, role);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const info = [
    ['Email', user.email],
    ['MSSV / Mã NV', user.studentId || '—'],
    ['Điện thoại', user.phone || '—'],
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title="Đổi vai trò"
      width={480}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="role-form" className="btn btn-primary" disabled={loading || role === user.role}>
            {loading ? 'Đang lưu…' : 'Lưu vai trò'}
          </button>
        </>
      }
    >
      <form id="role-form" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}

        {/* Thông tin cá nhân: chỉ xem */}
        <h2 className="h5 mb-3">{user.name}</h2>
        <div className="row g-2 mb-4">
          {info.map(([label, value]) => (
            <div key={label} className="col-12 d-flex justify-content-between small">
              <span className="text-secondary">{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>

        <label className="form-label">Vai trò</label>
        <select className="form-select" value={role} onChange={(event) => setRole(event.target.value)}>
          {roleOptions.map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
        </select>
        <div className="form-text">Admin không thể đổi vai trò sang độc giả; độc giả tự đăng ký tài khoản.</div>
      </form>
    </Modal>
  );
}
