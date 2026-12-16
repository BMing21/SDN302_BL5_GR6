// Người phụ trách: Người 1 (Thành viên & thẻ thư viện)
// Admin tạo tài khoản mới (sau đó thông tin cá nhân do chính người dùng tự sửa trong Hồ sơ)
import { useState } from 'react';
import Modal from '../../components/common/Modal';
import userApi from '../../api/userApi';
import { ROLE_LABELS } from '../../constants/sampleData';

const EMPTY_FORM = { name: '', email: '', role: 'member', studentId: '', phone: '', password: '' };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9}$/;
const STUDENT_ID_REGEX = /^[A-Za-z0-9-]{2,20}$/;

// Giống quy tắc ở backend (user.controller.js) - trả về câu lỗi hoặc null
const validate = (form) => {
  const name = form.name.trim();
  const email = form.email.trim();
  const phone = form.phone.trim();
  const studentId = form.studentId.trim();

  if (name.length < 2 || name.length > 100) return 'Họ tên phải từ 2 đến 100 ký tự';
  if (!email) return 'Vui lòng nhập email';
  if (!EMAIL_REGEX.test(email)) return 'Email không hợp lệ';
  if (phone && !PHONE_REGEX.test(phone)) return 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0';
  if (studentId && !STUDENT_ID_REGEX.test(studentId)) return 'MSSV / Mã NV chỉ gồm chữ, số, dấu gạch ngang (2–20 ký tự)';
  if (form.password && form.password.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự';
  return null;
};

export default function MemberFormModal({ onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const invalid = validate(form);
    if (invalid) {
      setError(invalid);
      return;
    }

    try {
      setLoading(true);
      await userApi.create(form);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Thêm thành viên"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="member-form" className="btn btn-primary" disabled={loading}>
            {loading ? 'Đang lưu…' : 'Thêm'}
          </button>
        </>
      }
    >
      <form id="member-form" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label">Họ và tên</label>
            <input name="name" className="form-control" placeholder="Nguyễn Văn A" value={form.name} onChange={handleChange} />
          </div>
          <div className="col-md-7">
            <label className="form-label">Email</label>
            <input name="email" type="email" className="form-control" placeholder="ban@fpt.edu.vn" value={form.email} onChange={handleChange} />
          </div>
          <div className="col-md-5">
            <label className="form-label">Vai trò</label>
            <select className="form-select" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
              {Object.entries(ROLE_LABELS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label">MSSV / Mã NV</label>
            <input name="studentId" className="form-control" value={form.studentId} onChange={handleChange} />
          </div>
          <div className="col-md-6">
            <label className="form-label">Điện thoại</label>
            <input name="phone" className="form-control" value={form.phone} onChange={handleChange} />
          </div>
          <div className="col-12">
            <label className="form-label">Mật khẩu ban đầu</label>
            <input name="password" type="password" className="form-control" placeholder="Để trống = password123"
              value={form.password} onChange={handleChange} />
          </div>
        </div>
        <div className="form-text">Sau khi tạo, thông tin cá nhân do chính người dùng tự cập nhật trong Hồ sơ.</div>
      </form>
    </Modal>
  );
}
