
const mongoose = require("mongoose");
const Borrow = require("../models/borrow.model");
const Book = require("../models/book.model");
const User = require("../models/user.model");
const Card = require("../models/card.model");
const {
    finePerDay: FINE_PER_DAY,
    maxActiveBorrows: MAX_ACTIVE_BORROWS,
    borrowDays: BORROW_DAYS,
    renewalDays: RENEWAL_DAYS,
} = require("../config/libraryPolicy");

const ACTIVE_BORROW_STATUSES = ["pending", "borrowed", "overdue"];
const BORROW_STATUSES = [...ACTIVE_BORROW_STATUSES, "returned", "rejected"];
const MS_PER_DAY = 86400000;

const today = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Ho_Chi_Minh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const year = parts.find(item => item.type === "year")?.value;
    const month = parts.find(item => item.type === "month")?.value;
    const day = parts.find(item => item.type === "day")?.value;

    return `${year}-${month}-${day}`;
};

const isValidDate = (value) => {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
};

const daysBetween = (from, to) => {
    if (!isValidDate(from) || !isValidDate(to)) {
        return 0;
    }

    const fromTime = Date.parse(`${from}T00:00:00.000Z`);
    const toTime = Date.parse(`${to}T00:00:00.000Z`);

    return Math.max(
        0,
        Math.round((toTime - fromTime) / MS_PER_DAY)
    );
};

const addDays = (date, days) => {
    if (!isValidDate(date)) {
        throw new Error("Ngày không hợp lệ");
    }

    const result = new Date(`${date}T00:00:00.000Z`);
    result.setUTCDate(result.getUTCDate() + days);

    return result.toISOString().slice(0, 10);
};

const isLate = (borrow, date = today()) => {
    return (
        borrow.status !== "returned" &&
        Boolean(borrow.dueDate) &&
        borrow.dueDate < date
    );
};

const toBorrowResponse = (borrow) => {
    const record =
        borrow && typeof borrow.toObject === "function"
            ? borrow.toObject()
            : { ...borrow };

    delete record.__v;

    const currentDate = today();

    if (isLate(record, currentDate)) {
        const lateDays = daysBetween(record.dueDate, currentDate);
        const finePaid = Boolean(record.finePaid);

        return {
            ...record,
            status: "overdue",
            fine: finePaid
                ? record.fine || 0
                : lateDays * FINE_PER_DAY,
            finePaid,
        };
    }

    return record;
};

const getBorrowingBlock = async (
    userId,
    excludeBorrowId = null
) => {
    const currentDate = today();

    const activeFilter = {
        userId,
        status: { $in: ACTIVE_BORROW_STATUSES },
    };

    if (excludeBorrowId) {
        activeFilter._id = { $ne: excludeBorrowId };
    }

    const [card, unpaidFine, overdueBorrows, activeCount] =
        await Promise.all([
            Card.findOne({ userId }),

            Borrow.exists({
                userId,
                fine: { $gt: 0 },
                finePaid: { $ne: true },
            }),

            Borrow.find({
                userId,
                status: { $in: ["borrowed", "overdue"] },
                dueDate: { $lt: currentDate },
            }).lean(),

            Borrow.countDocuments(activeFilter),
        ]);

    if (!card || card.currentStatus !== "active") {
        return "Thẻ thư viện không còn hiệu lực, vui lòng liên hệ quầy thủ thư";
    }

    if (unpaidFine) {
        return "Độc giả còn tiền phạt chưa nộp, không thể mượn sách mới";
    }

    const hasOverdue = overdueBorrows.some(
        item => isLate(item, currentDate)
    );

    if (hasOverdue) {
        return "Độc giả còn phiếu quá hạn, không thể mượn sách mới";
    }

    if (activeCount >= MAX_ACTIVE_BORROWS) {
        return `Mỗi độc giả chỉ được mượn tối đa ${MAX_ACTIVE_BORROWS} cuốn, tính cả yêu cầu đang chờ`;
    }

    return null;
};

exports.getBorrows = async (req, res, next) => {
    try {
        const { status } = req.query;
        if (
            status !== undefined &&
            (typeof status !== "string" ||
                (status !== "All" && !BORROW_STATUSES.includes(status)))
        ) {
            return res.status(400).json({
                error: "Trạng thái phiếu mượn không hợp lệ",
            });
        }

        const filter = status && status !== "All" && status !== "overdue"
            ? { status }
            : {};

        const borrows = await Borrow.find(filter).sort({ createdAt: -1 });
        const results = borrows
            .map(toBorrowResponse)
            .filter(borrow => !status || status === "All" || borrow.status === status);

        return res.status(200).json(results);
    } catch (error) {
        next(error);
    }
};

exports.getMyBorrows = async (req, res, next) => {
    try {
        const borrows = await Borrow.find({ userId: req.user.id })
            .sort({ createdAt: -1 });

        return res.status(200).json(borrows.map(toBorrowResponse));
    } catch (error) {
        next(error);
    }
};

exports.requestBorrow = async (req, res, next) => {
    try {
        const { bookId } = req.body;
        const userId = req.user.id;

        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(400).json({
                error: "Vui lòng chọn sách hợp lệ",
            });
        }

        const [user, book] = await Promise.all([
            User.findById(userId).lean(),
            Book.findById(bookId).lean(),
        ]);

        if (!user || user.role !== "member") {
            return res.status(404).json({
                error: "Không tìm thấy độc giả",
            });
        }

        if (!book) {
            return res.status(404).json({
                error: "Không tìm thấy sách",
            });
        }

        if (book.availableCopies < 1) {
            return res.status(400).json({
                error: `Sách "${book.title}" đã hết, không thể đặt mượn`,
            });
        }

        const [block, existingBorrow] = await Promise.all([
            getBorrowingBlock(userId),

            Borrow.findOne({
                userId,
                bookId,
                status: { $in: ACTIVE_BORROW_STATUSES },
            }).lean(),
        ]);

        if (block) {
            return res.status(400).json({
                error: block,
            });
        }

        if (existingBorrow) {
            return res.status(409).json({
                error: "Bạn đã có yêu cầu hoặc đang mượn cuốn sách này",
            });
        }

        const borrow = await Borrow.create({
            userId,
            userName: user.name,
            bookId,
            bookTitle: book.title,
            requestDate: today(),
            status: "pending",
        });

        return res.status(201).json({
            message: "Gửi yêu cầu mượn sách thành công, vui lòng chờ thủ thư duyệt",
            data: toBorrowResponse(borrow),
        });
    } catch (error) {
        next(error);
    }
};

exports.cancelRequest = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Borrow ID không hợp lệ",
            });
        }

        const cancelled = await Borrow.findOneAndDelete({
            _id: id,
            userId,
            status: "pending",
        });

        if (!cancelled) {
            return res.status(404).json({
                error: "Không tìm thấy yêu cầu đang chờ để hủy",
            });
        }

        return res.status(200).json({
            message: "Đã hủy yêu cầu mượn sách thành công",
            data: cancelled,
        });
    } catch (error) {
        next(error);
    }
};

exports.approveRequest = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Borrow ID không hợp lệ",
            });
        }

        const borrow = await Borrow.findOne({
            _id: id,
            status: "pending",
        });

        if (!borrow) {
            return res.status(404).json({
                error: "Không tìm thấy yêu cầu mượn đang chờ duyệt",
            });
        }

        const [user, book] = await Promise.all([
            User.findById(borrow.userId).lean(),
            Book.findById(borrow.bookId).lean(),
        ]);

        if (!user || user.role !== "member") {
            return res.status(404).json({
                error: "Không tìm thấy độc giả hợp lệ",
            });
        }

        if (!book) {
            return res.status(404).json({
                error: "Không tìm thấy sách",
            });
        }

        const block = await getBorrowingBlock(
            borrow.userId,
            borrow._id
        );

        if (block) {
            return res.status(400).json({
                error: block,
            });
        }

        const existingBorrow = await Borrow.findOne({
            _id: { $ne: borrow._id },
            userId: borrow.userId,
            bookId: borrow.bookId,
            status: { $in: ACTIVE_BORROW_STATUSES },
        }).lean();

        if (existingBorrow) {
            return res.status(409).json({
                error: "Độc giả đã có yêu cầu hoặc đang mượn cuốn sách này",
            });
        }

        const borrowDate = today();
        const dueDate = addDays(borrowDate, BORROW_DAYS);

        const updatedBook = await Book.findOneAndUpdate(
            {
                _id: borrow.bookId,
                availableCopies: { $gte: 1 },
            },
            {
                $inc: {
                    availableCopies: -1,
                },
            },
            {
                new: true,
            }
        );

        if (!updatedBook) {
            return res.status(400).json({
                error: "Sách đã hết, không thể duyệt yêu cầu mượn",
            });
        }

        let approvedBorrow;

        try {
            approvedBorrow = await Borrow.findOneAndUpdate(
                {
                    _id: id,
                    status: "pending",
                },
                {
                    $set: {
                        status: "borrowed",
                        borrowDate,
                        dueDate,
                    },
                },
                {
                    new: true,
                    runValidators: true,
                }
            );

            if (!approvedBorrow) {
                await Book.updateOne(
                    { _id: borrow.bookId },
                    {
                        $inc: {
                            availableCopies: 1,
                        },
                    }
                );

                return res.status(409).json({
                    error: "Yêu cầu đã được xử lý trước đó",
                });
            }
        } catch (error) {
            await Book.updateOne(
                { _id: borrow.bookId },
                {
                    $inc: {
                        availableCopies: 1,
                    },
                }
            );

            throw error;
        }

        return res.status(200).json({
            message: "Duyệt yêu cầu mượn sách thành công",
            data: toBorrowResponse(approvedBorrow),
        });
    } catch (error) {
        next(error);
    }
};

exports.rejectRequest = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { rejectReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Borrow ID không hợp lệ",
            });
        }

        if (
            rejectReason !== undefined &&
            typeof rejectReason !== "string"
        ) {
            return res.status(400).json({
                error: "Lý do từ chối phải là chuỗi",
            });
        }

        const rejectedBorrow = await Borrow.findOneAndUpdate(
            {
                _id: id,
                status: "pending",
            },
            {
                $set: {
                    status: "rejected",
                    rejectReason:
                        rejectReason?.trim() ||
                        "Không đáp ứng điều kiện mượn sách",
                },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!rejectedBorrow) {
            return res.status(404).json({
                error: "Không tìm thấy yêu cầu đang chờ để từ chối",
            });
        }

        return res.status(200).json({
            message: "Từ chối yêu cầu mượn sách thành công",
            data: rejectedBorrow,
        });
    } catch (error) {
        next(error);
    }
};

exports.borrowBook = async (req, res, next) => {
    try {
        const { userId, bookId, dueDate: requestedDueDate, notes } = req.body;

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                error: "User ID không hợp lệ",
            });
        }

        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(400).json({
                error: "Book ID không hợp lệ",
            });
        }

        if (
            requestedDueDate !== undefined &&
            (!isValidDate(requestedDueDate) || requestedDueDate < today())
        ) {
            return res.status(400).json({
                error: "Hạn trả phải là ngày hợp lệ và không được trước hôm nay",
            });
        }

        if (
            notes !== undefined &&
            (typeof notes !== "string" || notes.length > 500)
        ) {
            return res.status(400).json({
                error: "Ghi chú không được vượt quá 500 ký tự",
            });
        }

        const [user, book] = await Promise.all([
            User.findById(userId).lean(),
            Book.findById(bookId).lean(),
        ]);

        if (!user || user.role !== "member") {
            return res.status(404).json({
                error: "Không tìm thấy độc giả hợp lệ",
            });
        }

        if (!book) {
            return res.status(404).json({
                error: "Không tìm thấy sách",
            });
        }

        const [block, existingBorrow] = await Promise.all([
            getBorrowingBlock(userId),

            Borrow.findOne({
                userId,
                bookId,
                status: { $in: ACTIVE_BORROW_STATUSES },
            }).lean(),
        ]);

        if (block) {
            return res.status(400).json({
                error: block,
            });
        }

        if (existingBorrow) {
            return res.status(409).json({
                error: "Độc giả đã có yêu cầu hoặc đang mượn cuốn sách này",
            });
        }

        const borrowDate = today();
        const dueDate = requestedDueDate || addDays(borrowDate, BORROW_DAYS);

        const updatedBook = await Book.findOneAndUpdate(
            {
                _id: bookId,
                availableCopies: { $gte: 1 },
            },
            {
                $inc: {
                    availableCopies: -1,
                },
            },
            {
                new: true,
            }
        );

        if (!updatedBook) {
            return res.status(400).json({
                error: "Sách đã hết, không thể cho mượn",
            });
        }

        let borrow;

        try {
            borrow = await Borrow.create({
                userId,
                userName: user.name,
                bookId,
                bookTitle: book.title,
                requestDate: borrowDate,
                borrowDate,
                dueDate,
                returnDate: null,
                status: "borrowed",
                fine: 0,
                finePaid: false,
                renewalCount: 0,
                notes: typeof notes === "string" ? notes.trim() : "",
            });
        } catch (error) {
            await Book.updateOne(
                { _id: bookId },
                {
                    $inc: {
                        availableCopies: 1,
                    },
                }
            );

            throw error;
        }

        return res.status(201).json({
            message: "Cho độc giả mượn sách thành công",
            data: toBorrowResponse(borrow),
        });
    } catch (error) {
        next(error);
    }
};


exports.returnBook = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Borrow ID không hợp lệ",
            });
        }

        const borrow = await Borrow.findOne({
            _id: id,
            status: { $in: ["borrowed", "overdue"] },
        });

        if (!borrow) {
            return res.status(404).json({
                error: "Không tìm thấy phiếu đang mượn để trả sách",
            });
        }

        if (!isValidDate(borrow.dueDate)) {
            return res.status(400).json({
                error: "Ngày phải trả của phiếu không hợp lệ",
            });
        }

        const book = await Book.findById(borrow.bookId).lean();

        if (!book) {
            return res.status(404).json({
                error: "Không tìm thấy sách trong hệ thống",
            });
        }

        const returnDate = today();
        const lateDays = daysBetween(borrow.dueDate, returnDate);
        const fine = lateDays * FINE_PER_DAY;

        const returnedBorrow = await Borrow.findOneAndUpdate(
            {
                _id: id,
                status: { $in: ["borrowed", "overdue"] },
            },
            {
                $set: {
                    status: "returned",
                    returnDate,
                    fine,
                    finePaid: fine === 0,
                    finePaidAt: null,
                },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!returnedBorrow) {
            return res.status(409).json({
                error: "Phiếu mượn đã được xử lý trả sách trước đó",
            });
        }

        try {
            const updatedBook = await Book.findByIdAndUpdate(
                returnedBorrow.bookId,
                {
                    $inc: {
                        availableCopies: 1,
                    },
                },
                {
                    new: true,
                }
            );

            if (!updatedBook) {
                await Borrow.updateOne(
                    {
                        _id: id,
                        status: "returned",
                        returnDate,
                    },
                    {
                        $set: {
                            status: borrow.status,
                            returnDate: null,
                            fine: 0,
                            finePaid: false,
                            finePaidAt: null,
                        },
                    }
                );

                return res.status(404).json({
                    error: "Không thể cập nhật số lượng sách trong kho",
                });
            }

            return res.status(200).json({
                message: "Trả sách thành công",
                data: {
                    borrow: toBorrowResponse(returnedBorrow),
                    lateDays,
                    fine,
                    availableCopies: updatedBook.availableCopies,
                },
            });
        } catch (error) {
            await Borrow.updateOne(
                {
                    _id: id,
                    status: "returned",
                    returnDate,
                },
                {
                    $set: {
                        status: borrow.status,
                        returnDate: null,
                        fine: 0,
                        finePaid: false,
                        finePaidAt: null,
                    },
                }
            );

            throw error;
        }
    } catch (error) {
        next(error);
    }
};


exports.extendBorrow = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const currentDate = today();

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Borrow ID không hợp lệ",
            });
        }

        const borrow = await Borrow.findOne({
            _id: id,
            userId,
            status: "borrowed",
        });

        if (!borrow) {
            return res.status(404).json({
                error: "Không tìm thấy phiếu mượn hợp lệ của bạn",
            });
        }

        if (!isValidDate(borrow.dueDate)) {
            return res.status(400).json({
                error: "Ngày phải trả của phiếu không hợp lệ",
            });
        }

        if (borrow.dueDate < currentDate) {
            return res.status(400).json({
                error: "Sách đã quá hạn, không thể gia hạn",
            });
        }

        if (borrow.renewalCount >= 1) {
            return res.status(400).json({
                error: "Mỗi phiếu chỉ được gia hạn một lần",
            });
        }

        const newDueDate = addDays(
            borrow.dueDate,
            RENEWAL_DAYS
        );

        const renewedBorrow = await Borrow.findOneAndUpdate(
            {
                _id: id,
                userId,
                status: "borrowed",
                dueDate: borrow.dueDate,
                renewalCount: { $lt: 1 },
            },
            {
                $set: {
                    dueDate: newDueDate,
                },
                $inc: {
                    renewalCount: 1,
                },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!renewedBorrow) {
            return res.status(409).json({
                error: "Phiếu đã được gia hạn hoặc thay đổi trước đó",
            });
        }

        return res.status(200).json({
            message: "Gia hạn sách thành công",
            data: toBorrowResponse(renewedBorrow),
        });
    } catch (error) {
        next(error);
    }
};


exports.payFine = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { paymentMethod } = req.body;
        const collectorId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Borrow ID không hợp lệ",
            });
        }

        if (
            typeof paymentMethod !== "string" ||
            !paymentMethod.trim()
        ) {
            return res.status(400).json({
                error: "Vui lòng cung cấp phương thức thanh toán",
            });
        }

        const borrow = await Borrow.findById(id);

        if (!borrow) {
            return res.status(404).json({
                error: "Không tìm thấy phiếu mượn",
            });
        }

        if (borrow.status !== "returned") {
            return res.status(400).json({
                error: "Chỉ được thanh toán tiền phạt sau khi đã trả sách",
            });
        }

        if (borrow.fine <= 0) {
            return res.status(400).json({
                error: "Phiếu mượn không có tiền phạt cần thanh toán",
            });
        }

        if (borrow.finePaid) {
            return res.status(409).json({
                error: "Tiền phạt của phiếu này đã được thanh toán",
            });
        }

        const paidBorrow = await Borrow.findOneAndUpdate(
            {
                _id: id,
                status: "returned",
                fine: { $gt: 0 },
                finePaid: { $ne: true },
            },
            {
                $set: {
                    finePaid: true,
                    finePaidAt: new Date().toISOString(),
                    finePaidBy: collectorId,
                    paymentMethod: paymentMethod.trim(),
                },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!paidBorrow) {
            return res.status(409).json({
                error: "Khoản tiền phạt đã được thanh toán hoặc thay đổi trước đó",
            });
        }

        return res.status(200).json({
            message: "Thanh toán tiền phạt thành công",
            data: {
                borrowId: paidBorrow._id,
                userId: paidBorrow.userId,
                userName: paidBorrow.userName,
                bookTitle: paidBorrow.bookTitle,
                fine: paidBorrow.fine,
                finePaid: paidBorrow.finePaid,
                finePaidAt: paidBorrow.finePaidAt,
                finePaidBy: paidBorrow.finePaidBy,
                paymentMethod: paidBorrow.paymentMethod,
            },
        });
    } catch (error) {
        next(error);
    }
};


exports.today = today;
exports.isValidDate = isValidDate;
exports.daysBetween = daysBetween;
exports.isLate = isLate;
exports.toBorrowResponse = toBorrowResponse;
exports.getBorrowingBlock = getBorrowingBlock;
exports.FINE_PER_DAY = FINE_PER_DAY;
exports.MAX_ACTIVE_BORROWS = MAX_ACTIVE_BORROWS;
