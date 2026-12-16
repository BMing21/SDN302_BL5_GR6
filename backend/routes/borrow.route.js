const express = require('express');
const router = express.Router();
const {
    requestBorrow,
    cancelRequest,
} = require('../controllers/borrow.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// [POST] /api/borrows/request
router.post(
    '/request',
    authenticate,
    authorize('member'),
    asyncHandler(requestBorrow)
);

// [DELETE] /api/borrows/:id
router.delete(
    '/:id',
    authenticate,
    authorize('member'),
    asyncHandler(cancelRequest)
);

module.exports = router;