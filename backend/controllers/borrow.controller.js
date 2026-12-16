const mongoose = require('mongoose');
const Borrow = require('../models/borrow.model');
const Book = require('../models/book.model');
const User = require('../models/user.model');
const Card = require('../models/card.model');

// ==============================
// CONFIGURATION
// ==============================

const FINE_PER_DAY = 5000;
const MAX_ACTIVE_BORROWS = 5;
const ACTIVE_BORROW_STATUSES = ['pending', 'borrowed', 'overdue'];
const MS_PER_DAY = 86400000;

// ==============================
// HELPER FUNCTIONS
// ==============================

// Lấy ngày hiện tại theo múi giờ Việt Nam
// Format: YYYY-MM-DD
const today = () => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());

    const year = parts.find(item => item.type === 'year')?.value;
    const month = parts.find(item => item.type === 'month')?.value;
    const day = parts.find(item => item.type === 'day')?.value;

    return `${year}-${month}-${day}`;
};

// Kiểm tra ngày hợp lệ
const isValidDate = (value) => {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime())
        && date.toISOString().slice(0, 10) === value;
};

// Tính số ngày chênh lệch
const daysBetween = (from, to) => {
    const fromTime = Date.parse(`${from}T00:00:00.000Z`);
    const toTime = Date.parse(`${to}T00:00:00.000Z`);

    if (Number.isNaN(fromTime) || Number.isNaN(toTime)) {
        return 0;
    }

    return Math.max(0, Math.round((toTime - fromTime) / MS_PER_DAY));
};

// Kiểm tra phiếu mượn quá hạn
const isLate = (borrow, date = today()) => {
    return borrow.status !== 'returned'
        && Boolean(borrow.dueDate)
        && borrow.dueDate < date;
};

// Chuẩn hóa dữ liệu phiếu mượn trả về
const toBorrowResponse = (borrow) => {
    const record = borrow && typeof borrow.toObject === 'function'
        ? borrow.toObject()
        : { ...borrow };

    delete record.__v;

    const currentDate = today();

    if (isLate(record, currentDate)) {
        const lateDays = daysBetween(record.dueDate, currentDate);
        const finePaid = Boolean(record.finePaid);

        return {
            ...record,
            status: 'overdue',
            fine: finePaid ? (record.fine || 0) : lateDays * FINE_PER_DAY,
            finePaid,
        };
    }

    return record;
};

// Kiểm tra độc giả có đủ điều kiện mượn sách không
const getBorrowingBlock = async (userId, excludeBorrowId = null) => {
    const currentDate = today();

    const activeFilter = {
        userId,
        status: { $in: ACTIVE_BORROW_STATUSES },
    };

    // Loại trừ phiếu hiện tại nếu cần
    // Sử dụng ở Commit 3 khi thủ thư duyệt phiếu
    if (excludeBorrowId) {
        activeFilter._id = { $ne: excludeBorrowId };
    }

    // 1 - 4. Kiểm tra thẻ, tiền phạt, phiếu quá hạn và số phiếu đang hoạt động
    const [card, unpaidFine, overdueBorrows, activeCount] = await Promise.all([
        Card.findOne({ userId }).lean(),
        Borrow.exists({
            userId,
            fine: { $gt: 0 },
            finePaid: { $ne: true },
        }),
        Borrow.find({
            userId,
            status: { $in: ['borrowed', 'overdue'] },
            dueDate: { $lt: currentDate },
        }).lean(),
        Borrow.countDocuments(activeFilter),
    ]);

    if (!card || card.currentStatus !== 'active') {
        return 'Thẻ thư viện không còn hiệu lực, vui lòng liên hệ quầy thủ thư';
    }

    if (unpaidFine) {
        return 'Độc giả còn tiền phạt chưa nộp, không thể mượn sách mới';
    }

    const hasOverdue = overdueBorrows.some(item => isLate(item, currentDate));
    if (hasOverdue) {
        return 'Độc giả còn phiếu quá hạn, không thể mượn sách mới';
    }

    if (activeCount >= MAX_ACTIVE_BORROWS) {
        return `Mỗi độc giả chỉ được mượn tối đa ${MAX_ACTIVE_BORROWS} cuốn, tính cả yêu cầu đang chờ`;
    }

    return null;
};

// ==============================
// COMMIT 2: REQUEST BORROW
// ==============================

// [POST] /api/borrows/request
// Độc giả gửi yêu cầu mượn sách
exports.requestBorrow = async (req, resp, next) => {
    try {
        const { bookId } = req.body;
        const userId = req.user.id;

        // 1. Kiểm tra bookId
        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return resp.status(400).json({
                error: 'Vui lòng chọn sách hợp lệ',
            });
        }

        // 2. Tìm độc giả và sách
        const [user, book] = await Promise.all([
            User.findById(userId).lean(),
            Book.findById(bookId).lean(),
        ]);

        if (!user || user.role !== 'member') {
            return resp.status(404).json({
                error: 'Không tìm thấy độc giả',
            });
        }

        if (!book) {
            return resp.status(404).json({
                error: 'Không tìm thấy sách',
            });
        }

        // 3. Kiểm tra số lượng sách còn
        if (book.availableCopies < 1) {
            return resp.status(400).json({
                error: `Sách "${book.title}" đã hết, không thể đặt mượn`,
            });
        }

        // 4. Kiểm tra điều kiện mượn sách và phiếu trùng lặp
        const [block, existingBorrow] = await Promise.all([
            getBorrowingBlock(userId),
            Borrow.findOne({
                userId,
                bookId,
                status: { $in: ACTIVE_BORROW_STATUSES },
            }).lean(),
        ]);

        if (block) {
            return resp.status(400).json({
                error: block,
            });
        }

        if (existingBorrow) {
            return resp.status(409).json({
                error: 'Bạn đã có yêu cầu hoặc đang mượn cuốn sách này',
            });
        }

        // 5. Tạo phiếu yêu cầu mượn
        const borrow = await Borrow.create({
            userId,
            userName: user.name,
            bookId,
            bookTitle: book.title,
            requestDate: today(),
            status: 'pending',
        });

        // 6. Trả kết quả
        return resp.status(201).json({
            message: 'Gửi yêu cầu mượn sách thành công, vui lòng chờ thủ thư duyệt',
            data: toBorrowResponse(borrow),
        });
    } catch (error) {
        next(error);
    }
};

// ==============================
// COMMIT 2: CANCEL REQUEST
// ==============================

// [DELETE] /api/borrows/:id
// Độc giả hủy yêu cầu mượn sách
exports.cancelRequest = async (req, resp, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // 1. Kiểm tra ID phiếu mượn
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({
                error: `Invalid borrowId: ${id}`,
            });
        }

        // 2. Tìm và xóa phiếu
        // Chỉ hủy phiếu của chính mình và đang pending
        const cancelled = await Borrow.findOneAndDelete({
            _id: id,
            userId,
            status: 'pending',
        });

        // 3. Không tìm thấy phiếu phù hợp
        if (!cancelled) {
            return resp.status(404).json({
                error: 'Không tìm thấy yêu cầu đang chờ để hủy',
            });
        }

        // 4. Trả kết quả
        return resp.status(200).json({
            message: 'Đã hủy yêu cầu mượn sách thành công',
            data: cancelled,
        });
    } catch (error) {
        next(error);
    }
};

// ==============================
// EXPORT HELPER FUNCTIONS
// ==============================

// Giữ các hàm hỗ trợ để sử dụng trong controller
exports.today = today;
exports.isValidDate = isValidDate;
exports.daysBetween = daysBetween;
exports.isLate = isLate;
exports.toBorrowResponse = toBorrowResponse;
exports.getBorrowingBlock = getBorrowingBlock;
exports.FINE_PER_DAY = FINE_PER_DAY;
exports.MAX_ACTIVE_BORROWS = MAX_ACTIVE_BORROWS;