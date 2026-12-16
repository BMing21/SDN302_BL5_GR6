// controllers/review.controller.js - Quản lý đánh giá sách
// Người phụ trách: Người 3
const mongoose = require('mongoose');
const Review = require('../models/review.model');
const Book = require('../models/book.model');
const Borrow = require('../models/borrow.model');

const recalculateBookRating = async (bookId) => {
    const reviews = await Review.find({ bookId });
    const avgRating = reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : null;
    await Book.findByIdAndUpdate(bookId, { rating: avgRating });
    return avgRating;
};

// [GET] /api/reviews?bookId=...&rating=...&sort=newest|highest|lowest
exports.getReviews = async (req, resp, next) => {
    try {
        const { bookId, rating, sort } = req.query;
        const filter = {};

        if (bookId) {
            if (!mongoose.Types.ObjectId.isValid(bookId)) {
                return resp.status(400).json({ error: `Invalid bookId: ${bookId}` });
            }
            filter.bookId = bookId;
        }

        if (rating !== undefined && rating !== '') {
            const numericRating = Number(rating);
            if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
                return resp.status(400).json({ error: 'Số sao lọc phải từ 1 đến 5' });
            }
            filter.rating = numericRating;
        }

        const sortOption = sort === 'highest'
            ? { rating: -1, createdAt: -1 }
            : sort === 'lowest'
                ? { rating: 1, createdAt: -1 }
                : { createdAt: -1 };

        const reviews = await Review.find(filter)
            .populate('userId', 'name email avatar')
            .sort(sortOption);

        const formatted = reviews.map((r) => {
            const obj = r.toObject();
            return {
                ...obj,
                userName: obj.userName || obj.userId?.name || 'Bạn đọc',
            };
        });

        return resp.status(200).json(formatted);
    } catch (error) {
        next(error);
    }
};

// [POST] /api/reviews - Viết đánh giá (chỉ khi đã mượn sách)
exports.createReview = async (req, resp, next) => {
    try {
        const { bookId, rating, comment } = req.body;
        const userId = req.user?.id;

        if (!userId) {
            return resp.status(401).json({ error: 'Bạn chưa đăng nhập' });
        }
        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return resp.status(400).json({ error: 'ID sách không hợp lệ' });
        }

        const numericRating = Number(rating);
        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            return resp.status(400).json({ error: 'Đánh giá phải là số nguyên từ 1 đến 5 sao' });
        }
        if (!comment || !comment.trim()) {
            return resp.status(400).json({ error: 'Vui lòng nhập nội dung đánh giá' });
        }

        const book = await Book.findById(bookId);
        if (!book) {
            return resp.status(404).json({ error: 'Không tìm thấy sách cần đánh giá' });
        }

        // Quy tắc: Độc giả chỉ được viết đánh giá khi đã từng mượn sách này
        const hasBorrowed = await Borrow.findOne({
            userId: { $in: [userId, String(userId)] },
            bookId: { $in: [bookId, String(bookId)] },
            status: { $in: ['borrowed', 'returned', 'overdue'] },
        });

        if (!hasBorrowed) {
            return resp.status(403).json({
                error: 'Bạn chỉ có thể đánh giá sách sau khi đã mượn cuốn sách này.',
            });
        }

        // Lưu hoặc cập nhật đánh giá của user
        const review = await Review.findOneAndUpdate(
            { bookId, userId },
            {
                bookId,
                userId,
                userName: req.user.name,
                rating: numericRating,
                comment: comment.trim(),
            },
            { returnDocument: 'after', upsert: true, runValidators: true }
        );

        await recalculateBookRating(bookId);

        return resp.status(201).json({
            ...review.toObject(),
            userName: req.user.name,
        });
    } catch (error) {
        next(error);
    }
};

// [PUT] /api/reviews/:id - Sửa đánh giá (chỉ chính chủ)
exports.updateReview = async (req, resp, next) => {
    try {
        const { id } = req.params;
        const { rating, comment } = req.body;
        const userId = req.user?.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid reviewId: ${id}` });
        }

        const numericRating = Number(rating);
        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            return resp.status(400).json({ error: 'Đánh giá phải là số nguyên từ 1 đến 5 sao' });
        }
        if (!comment || !comment.trim()) {
            return resp.status(400).json({ error: 'Vui lòng nhập nội dung đánh giá' });
        }

        const review = await Review.findById(id);
        if (!review) {
            return resp.status(404).json({ error: 'Không tìm thấy đánh giá cần sửa' });
        }

        if (review.userId.toString() !== String(userId)) {
            return resp.status(403).json({ error: 'Bạn chỉ có thể sửa đánh giá của chính mình' });
        }

        review.rating = numericRating;
        review.comment = comment.trim();
        review.userName = req.user.name || review.userName;
        await review.save();

        await recalculateBookRating(review.bookId);

        return resp.status(200).json({
            ...review.toObject(),
            userName: review.userName,
        });
    } catch (error) {
        next(error);
    }
};

// [DELETE] /api/reviews/:id - Xóa đánh giá
exports.deleteReview = async (req, resp, next) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const userRole = req.user?.role;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid reviewId: ${id}` });
        }

        const review = await Review.findById(id);
        if (!review) {
            return resp.status(404).json({ error: 'Không tìm thấy đánh giá cần xóa' });
        }

        // Chỉ chủ đánh giá hoặc admin/thủ thư mới có quyền xóa
        if (review.userId.toString() !== String(userId) && !['admin', 'librarian'].includes(userRole)) {
            return resp.status(403).json({ error: 'Bạn không có quyền xóa đánh giá này' });
        }

        const bookId = review.bookId;
        await Review.findByIdAndDelete(id);
        await recalculateBookRating(bookId);

        return resp.status(200).json({ message: 'Đã xóa đánh giá thành công' });
    } catch (error) {
        next(error);
    }
};
