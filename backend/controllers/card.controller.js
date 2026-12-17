// Người phụ trách: Người 1
const mongoose = require('mongoose');
const Card = require('../models/card.model');
const CardRequest = require('../models/cardRequest.model');
const User = require('../models/user.model');

const USER_FIELDS = 'name email studentId phone';

// Cộng thêm 1 năm cho một ngày
const addOneYear = (date) => {
    const result = new Date(date);
    result.setFullYear(result.getFullYear() + 1);
    return result;
};

// Sinh mã thẻ không trùng: LIB-2026-0001, LIB-2026-0002, ...
const generateCardCode = async () => {
    const prefix = `LIB-${new Date().getFullYear()}-`;
    let number = await Card.countDocuments({ cardCode: { $regex: `^${prefix}` } });
    let code;
    do {
        number += 1;
        code = prefix + String(number).padStart(4, '0');
    } while (await Card.exists({ cardCode: code }));
    return code;
};

// [GET] /api/cards?status=active&keyword=nam (librarian)
exports.getCards = async (req, resp, next) => {
    try {
        const { status, keyword } = req.query;

        const cards = await Card.find().populate('userId', USER_FIELDS).sort({ createdAt: -1 });

        let result = cards;
        if (status && status !== 'all') {
            result = result.filter((c) => c.currentStatus === status);
        }
        if (keyword && keyword.trim() !== '') {
            const kw = keyword.trim().toLowerCase();
            result = result.filter((c) =>
                [c.cardCode, c.userId?.name, c.userId?.studentId].some((v) => v && v.toLowerCase().includes(kw))
            );
        }

        return resp.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

// [GET] /api/cards/me - thẻ của người đang đăng nhập
exports.getMyCard = async (req, resp, next) => {
    try {
        const card = await Card.findOne({ userId: req.user.id }).populate('userId', USER_FIELDS);
        if (card) {
            return resp.status(200).json(card);
        }

        const request = await CardRequest.findOne({ userId: req.user.id });
        if (request) {
            return resp.status(200).json({
                _id: request._id,
                status: 'pending',
                requestDate: request.createdAt,
            });
        }

        return resp.status(404).json({ error: 'Bạn chưa có thẻ thư viện hoặc yêu cầu cấp thẻ' });
    } catch (error) {
        next(error);
    }
};

// [POST] /api/cards/request (member) - gửi yêu cầu cấp thẻ
exports.requestCard = async (req, resp, next) => {
    try {
        const user = await User.findById(req.user.id).select('_id role');
        if (!user || user.role !== 'member') {
            return resp.status(404).json({ error: 'Không tìm thấy độc giả hợp lệ' });
        }

        const [card, existingRequest] = await Promise.all([
            Card.findOne({ userId: user._id }),
            CardRequest.findOne({ userId: user._id }),
        ]);

        if (card) {
            return resp.status(409).json({ error: 'Bạn đã có thẻ thư viện' });
        }
        if (existingRequest) {
            return resp.status(409).json({ error: 'Yêu cầu cấp thẻ của bạn đang chờ thủ thư xử lý' });
        }

        const request = await CardRequest.create({ userId: user._id });
        return resp.status(201).json({
            _id: request._id,
            status: 'pending',
            requestDate: request.createdAt,
        });
    } catch (error) {
        next(error);
    }
};

// [GET] /api/cards/requests (librarian) - danh sách yêu cầu đang chờ cấp
exports.getCardRequests = async (req, resp, next) => {
    try {
        const requests = await CardRequest.find()
            .populate('userId', USER_FIELDS)
            .sort({ createdAt: 1 });
        return resp.status(200).json(requests);
    } catch (error) {
        next(error);
    }
};

// [GET] /api/cards/:id (librarian)
exports.getCardById = async (req, resp, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid cardId: ${id}` });
        }

        const card = await Card.findById(id).populate('userId', USER_FIELDS);
        if (!card) {
            return resp.status(404).json({ error: 'Không tìm thấy thẻ' });
        }

        return resp.status(200).json(card);
    } catch (error) {
        next(error);
    }
};

// [PATCH] /api/cards/requests/:id/issue (librarian) - duyệt yêu cầu và cấp thẻ
exports.issueCardRequest = async (req, resp, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid cardRequestId: ${id}` });
        }

        const request = await CardRequest.findById(id).populate('userId', USER_FIELDS);
        if (!request) {
            return resp.status(404).json({ error: 'Không tìm thấy yêu cầu cấp thẻ đang chờ' });
        }
        const user = request.userId
            ? await User.findById(request.userId._id).select('_id role')
            : null;
        if (!user || user.role !== 'member') {
            return resp.status(400).json({ error: 'Yêu cầu không thuộc về một độc giả hợp lệ' });
        }
        if (await Card.exists({ userId: user._id })) {
            return resp.status(409).json({ error: 'Độc giả này đã có thẻ thư viện' });
        }

        const issueDate = new Date();
        const card = await Card.create({
            userId: user._id,
            cardCode: await generateCardCode(),
            issueDate,
            expiryDate: addOneYear(issueDate),
            status: 'active',
        });

        await CardRequest.deleteOne({ _id: request._id });
        await card.populate('userId', USER_FIELDS);
        return resp.status(201).json(card);
    } catch (error) {
        next(error);
    }
};

// [PATCH] /api/cards/:id/status (librarian) - khóa / mở thẻ. Body: { status: 'active' | 'locked' }
exports.updateCardStatus = async (req, resp, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid cardId: ${id}` });
        }
        if (status !== 'active' && status !== 'locked') {
            return resp.status(400).json({ error: `Trạng thái không hợp lệ: ${status}` });
        }

        const card = await Card.findById(id).populate('userId', USER_FIELDS);
        if (!card) {
            return resp.status(404).json({ error: 'Không tìm thấy thẻ' });
        }

        card.status = status;
        await card.save();

        return resp.status(200).json(card);
    } catch (error) {
        next(error);
    }
};

// [PATCH] /api/cards/:id/renew (librarian) - gia hạn thêm 1 năm
exports.renewCard = async (req, resp, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid cardId: ${id}` });
        }

        const card = await Card.findById(id).populate('userId', USER_FIELDS);
        if (!card) {
            return resp.status(404).json({ error: 'Không tìm thấy thẻ' });
        }
        if (card.status === 'locked') {
            return resp.status(400).json({ error: 'Thẻ đang bị khóa, hãy mở khóa trước khi gia hạn' });
        }

        // Còn hạn: cộng tiếp từ ngày hết hạn · Đã hết hạn: tính 1 năm từ hôm nay
        const from = card.expiryDate > new Date() ? card.expiryDate : new Date();
        card.expiryDate = addOneYear(from);
        card.status = 'active';
        await card.save();

        return resp.status(200).json(card);
    } catch (error) {
        next(error);
    }
};
