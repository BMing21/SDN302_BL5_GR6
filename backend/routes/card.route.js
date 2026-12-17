const {
    getCards,
    getMyCard,
    requestCard,
    getCardRequests,
    getCardById,
    issueCardRequest,
    updateCardStatus,
    renewCard,
} = require('../controllers/card.controller');
const { verifyToken, authorize } = require('../middlewares/auth.middleware');

const router = require('express').Router();

// Quy tắc: thẻ thư viện là nghiệp vụ của THỦ THƯ
const librarian = authorize('librarian');

// Tất cả route bên dưới đều phải đăng nhập
router.use(verifyToken);

// Thẻ của chính mình (độc giả) - khai báo TRƯỚC '/:id'
router.get('/me', getMyCard);
router.post('/request', authorize('member'), requestCard);

// Yêu cầu cấp thẻ: chỉ thủ thư
router.get('/requests', librarian, getCardRequests);
router.patch('/requests/:id/issue', librarian, issueCardRequest);

// Quản lý thẻ đã cấp: chỉ thủ thư
router.get('/', librarian, getCards);
router.get('/:id', librarian, getCardById);
router.patch('/:id/status', librarian, updateCardStatus);
router.patch('/:id/renew', librarian, renewCard);

module.exports = router;
