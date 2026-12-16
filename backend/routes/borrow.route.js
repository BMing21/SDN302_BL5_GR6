const express = require('express');
const router = express.Router();
const {
    requestBorrow,
    cancelRequest,
    approveRequest,
    rejectRequest,
    borrowBook,
} = require('../controllers/borrow.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// [POST] /api/borrows
router.post(
    '/',
    authenticate,
    authorize('librarian', 'admin'),
    asyncHandler(borrowBook)
);

// [POST] /api/borrows/request
router.post(
    '/request',
    authenticate,
    authorize('member'),
    asyncHandler(requestBorrow)
);

// [PATCH] /api/borrows/:id/approve
router.patch(
    '/:id/approve',
    authenticate,
    authorize('librarian', 'admin'),
    asyncHandler(approveRequest)
);

// [PATCH] /api/borrows/:id/reject
router.patch(
    '/:id/reject',
    authenticate,
    authorize('librarian', 'admin'),
    asyncHandler(rejectRequest)
);

// [DELETE] /api/borrows/:id
router.delete(
    '/:id',
    authenticate,
    authorize('member'),
    asyncHandler(cancelRequest)
);

module.exports = router;