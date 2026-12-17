// Người phụ trách: Người 1
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const STAFF_ROLES = User.ROLES.filter((role) => role !== 'member');

// Các trường được phép sửa (không cho sửa email, password qua API này)
const pickProfile = ({ name, phone, studentId }) => ({ name, phone, studentId });

// ===== Kiểm tra dữ liệu nhập (Người 5) =====
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9}$/;               // 10 số, bắt đầu bằng 0
const STUDENT_ID_REGEX = /^[A-Z0-9-]{2,20}$/; // VD: SE170001, LIB-01

// Bỏ khoảng trắng 2 đầu; chuỗi rỗng -> undefined (không lưu vào CSDL)
const clean = (value) => {
    if (value === undefined || value === null) return undefined;
    const text = String(value).trim();
    return text === '' ? undefined : text;
};

// Trả về câu báo lỗi đầu tiên, hoặc null nếu dữ liệu hợp lệ
const validateProfile = ({ name, email, phone, studentId }, { requireEmail = false } = {}) => {
    if (!name || name.length < 2 || name.length > 100) return 'Họ tên phải từ 2 đến 100 ký tự';
    if (requireEmail && !email) return 'Vui lòng nhập email';
    if (email && !EMAIL_REGEX.test(email)) return 'Email không hợp lệ';
    if (phone && !PHONE_REGEX.test(phone)) return 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0';
    if (studentId && !STUDENT_ID_REGEX.test(studentId)) {
        return 'MSSV / Mã NV chỉ gồm chữ, số, dấu gạch ngang (2–20 ký tự)';
    }
    return null;
};

// MSSV đã có người khác dùng chưa (excludeId: bỏ qua chính người đang sửa)
const isStudentIdTaken = async (studentId, excludeId = null) => {
    if (!studentId) return false;
    const filter = { studentId };
    if (excludeId) filter._id = { $ne: excludeId };
    return Boolean(await User.exists(filter));
};

// [GET] /api/users?role=member&keyword=nam
// admin: xem tất cả · librarian: chỉ xem độc giả (để lập phiếu mượn, cấp thẻ)
exports.getUsers = async (req, resp, next) => {
    try {
        const { role, keyword } = req.query;
        const filter = {};

        if (req.user.role === 'librarian') {
            filter.role = 'member';
        } else if (role && role !== 'all') {
            filter.role = role;
        }
        if (keyword && keyword.trim() !== '') {
            const regex = { $regex: keyword.trim(), $options: 'i' };
            filter.$or = [{ name: regex }, { email: regex }, { studentId: regex }];
        }

        const users = await User.find(filter).select('-password -__v').sort({ createdAt: 1 });
        return resp.status(200).json(users);
    } catch (error) {
        next(error);
    }
};

// [GET] /api/users/:id (admin)
exports.getUserById = async (req, resp, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid userId: ${id}` });
        }

        const user = await User.findById(id).select('-password -__v');
        if (!user) {
            return resp.status(404).json({ error: 'Không tìm thấy thành viên' });
        }

        return resp.status(200).json(user);
    } catch (error) {
        next(error);
    }
};

// [POST] /api/users (admin) - chỉ tạo tài khoản nhân viên; độc giả tự đăng ký
exports.createUser = async (req, resp, next) => {
    try {
        const name = clean(req.body.name);
        const email = clean(req.body.email)?.toLowerCase();
        const phone = clean(req.body.phone);
        const studentId = clean(req.body.studentId)?.toUpperCase();
        const { password, role } = req.body;

        if (!STAFF_ROLES.includes(role)) {
            return resp.status(400).json({
                error: 'Admin chỉ có thể tạo tài khoản nhân viên; độc giả phải tự đăng ký',
            });
        }

        const invalid = validateProfile({ name, email, phone, studentId }, { requireEmail: true });
        if (invalid) {
            return resp.status(400).json({ error: invalid });
        }
        if (typeof password !== 'string' || password.length < 6) {
            return resp.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' });
        }

        if (await User.exists({ email })) {
            return resp.status(400).json({ error: `Email ${email} đã được sử dụng` });
        }
        if (await isStudentIdTaken(studentId)) {
            return resp.status(400).json({ error: `MSSV / Mã NV ${studentId} đã được sử dụng` });
        }

        const user = await User.create({
            name,
            email,
            phone,
            studentId,
            role,
            password: await bcrypt.hash(password, 10),
        });

        const result = user.toObject();
        delete result.password;
        return resp.status(201).json(result);
    } catch (error) {
        next(error);
    }
};

// [PATCH] /api/users/:id/role (admin) - đổi vai trò. Body: { role }
// Admin KHÔNG được sửa thông tin cá nhân (họ tên, SĐT, MSSV) - chỉ chủ tài khoản tự sửa qua /me
exports.updateUserRole = async (req, resp, next) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid userId: ${id}` });
        }
        if (!User.ROLES.includes(role)) {
            return resp.status(400).json({ error: `Vai trò không hợp lệ: ${role}` });
        }
        if (role === 'member') {
            return resp.status(400).json({
                error: 'Admin không thể đổi vai trò thành độc giả; độc giả phải tự đăng ký',
            });
        }
        if (id === req.user.id) {
            return resp.status(400).json({ error: 'Không thể tự đổi vai trò của mình' });
        }

        const user = await User.findById(id);
        if (!user) {
            return resp.status(404).json({ error: 'Không tìm thấy thành viên' });
        }

        user.role = role;
        await user.save();

        return resp.status(200).json({ _id: user._id, name: user.name, role: user.role });
    } catch (error) {
        next(error);
    }
};

// [PATCH] /api/users/:id/status (admin) - khóa / mở tài khoản. Body: { status: 'active' | 'locked' }
exports.updateUserStatus = async (req, resp, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid userId: ${id}` });
        }
        if (status !== 'active' && status !== 'locked') {
            return resp.status(400).json({ error: `Trạng thái không hợp lệ: ${status}` });
        }
        if (id === req.user.id) {
            return resp.status(400).json({ error: 'Không thể tự khóa tài khoản của mình' });
        }

        const user = await User.findById(id);
        if (!user) {
            return resp.status(404).json({ error: 'Không tìm thấy thành viên' });
        }

        user.status = status;
        await user.save();

        return resp.status(200).json({ _id: user._id, name: user.name, status: user.status });
    } catch (error) {
        next(error);
    }
};

// [GET] /api/users/me - hồ sơ của người đang đăng nhập
exports.getMe = async (req, resp, next) => {
    try {
        const user = await User.findById(req.user.id).select('-password -__v');
        if (!user) {
            return resp.status(404).json({ error: 'Không tìm thấy tài khoản' });
        }

        return resp.status(200).json(user);
    } catch (error) {
        next(error);
    }
};

// [PUT] /api/users/me - tự sửa hồ sơ (họ tên, điện thoại, MSSV)
exports.updateMe = async (req, resp, next) => {
    try {
        const { name } = req.body;

        if (!name || name.trim() === '') {
            return resp.status(400).json({ error: 'Họ tên không được để trống' });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return resp.status(404).json({ error: 'Không tìm thấy tài khoản' });
        }

        Object.assign(user, pickProfile(req.body));
        await user.save();

        const result = user.toObject();
        delete result.password;
        return resp.status(200).json(result);
    } catch (error) {
        next(error);
    }
};
