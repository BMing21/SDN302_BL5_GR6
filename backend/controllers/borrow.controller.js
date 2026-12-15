const mongoose = require('mongoose');
const Borrow = require('../models/borrow.model');
const Book = require('../models/book.model');
const User = require('../models/user.model');
const Card = require('../models/card.model');

const FINE_PER_DAY = 5000;
const MAX_ACTIVE_BORROWS = 5;

const getBorrowingBlock = async (userId, excludeBorrowId = null) => {
    const card = await Card.findOne({ userId });

    if (!card || card.currentStatus !== 'active') {
        return 'Thẻ thư viện không còn hiệu lực, vui lòng liên hệ quầy thủ thư';
    }

    const borrows = await Borrow.find({ userId });

    const hasUnpaidFine = borrows.some(
        (b) => Number(b.fine) > 0 && b.finePaid === false
    );

    if (hasUnpaidFine) {
        return 'Độc giả còn tiền phạt chưa nộp, không thể mượn sách mới';
    }

    const activeStatuses = ['pending', 'borrowed', 'overdue'];
    const currentDate = today();

    const hasOverdueBorrow = borrows.some(
        (b) =>
            (b.status === 'borrowed' || b.status === 'overdue') &&
            b.dueDate < currentDate
    );

    if (hasOverdueBorrow) {
        return 'Độc giả còn phiếu quá hạn, không thể mượn sách';
    }

    const activeBorrows = borrows.filter((b) => {
        const isTargetStatus = activeStatuses.includes(b.status);
        const isExcluded =
            excludeBorrowId && String(b._id) === String(excludeBorrowId);

        return isTargetStatus && !isExcluded;
    });

    const activeCount = activeBorrows.length;

    if (activeCount >= MAX_ACTIVE_BORROWS) {
        return `Mỗi độc giả chỉ được mượn tối đa ${MAX_ACTIVE_BORROWS} cuốn, tính cả yêu cầu đang chờ`;
    }

    return null;
};