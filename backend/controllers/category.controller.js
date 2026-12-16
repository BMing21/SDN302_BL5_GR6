// Người phụ trách: Người 3 (Danh mục sách)
const mongoose = require('mongoose');
const Category = require('../models/category.model');
const Book = require('../models/book.model');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// [GET] /api/categories?search=... - Lấy danh sách danh mục kèm số lượng sách
exports.getCategories = async (req, resp, next) => {
    try {
        const search = req.query.search?.trim();
        const filter = search
            ? {
                  $or: [
                      { name: { $regex: escapeRegex(search), $options: 'i' } },
                      { description: { $regex: escapeRegex(search), $options: 'i' } },
                  ],
              }
            : {};

        const [categories, counts] = await Promise.all([
            Category.find(filter).sort({ name: 1 }),
            Book.aggregate([
                { $group: { _id: '$category', count: { $sum: 1 } } },
            ]),
        ]);

        const countMap = new Map(counts.map((item) => [item._id, item.count]));
        const categoriesWithCount = categories.map((cat) => ({
            ...cat.toObject(),
            bookCount: countMap.get(cat.name) || 0,
        }));

        return resp.status(200).json(categoriesWithCount);
    } catch (error) {
        next(error);
    }
};

// [POST] /api/categories - Thêm danh mục mới (thủ thư)
exports.createCategory = async (req, resp, next) => {
    try {
        const { name, description } = req.body;

        if (!name || name.trim() === '') {
            return resp.status(400).json({ error: 'Vui lòng nhập tên danh mục' });
        }

        const trimmedName = name.trim();
        const existing = await Category.findOne({
            name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
        });
        if (existing) {
            return resp.status(400).json({ error: `Danh mục "${trimmedName}" đã tồn tại` });
        }

        const category = await Category.create({
            name: trimmedName,
            description: description?.trim() || '',
        });

        return resp.status(201).json({
            ...category.toObject(),
            bookCount: 0,
        });
    } catch (error) {
        next(error);
    }
};

// [PUT] /api/categories/:id - Sửa danh mục (thủ thư)
exports.updateCategory = async (req, resp, next) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid categoryId: ${id}` });
        }

        const category = await Category.findById(id);
        if (!category) {
            return resp.status(404).json({ error: `Không tìm thấy danh mục với id = ${id}` });
        }

        const oldName = category.name;
        if (name !== undefined) {
            const trimmedName = String(name).trim();
            if (!trimmedName) {
                return resp.status(400).json({ error: 'Tên danh mục không được để trống' });
            }

            // Nếu đổi tên, kiểm tra tên mới có bị trùng không
            if (trimmedName.toLowerCase() !== oldName.toLowerCase()) {
                const duplicate = await Category.findOne({
                    _id: { $ne: id },
                    name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
                });
                if (duplicate) {
                    return resp.status(400).json({ error: `Danh mục "${trimmedName}" đã tồn tại` });
                }
            }
            category.name = trimmedName;
        }

        if (description !== undefined) {
            category.description = String(description).trim();
        }

        await category.save();

        // Đồng bộ tên danh mục mới sang các cuốn sách cũ sau khi lưu danh mục thành công
        if (category.name !== oldName) {
            await Book.updateMany({ category: oldName }, { category: category.name });
        }

        const bookCount = await Book.countDocuments({ category: category.name });
        return resp.status(200).json({
            ...category.toObject(),
            bookCount,
        });
    } catch (error) {
        next(error);
    }
};

// [DELETE] /api/categories/:id - Xóa danh mục (không xóa khi còn sách)
exports.deleteCategory = async (req, resp, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return resp.status(400).json({ error: `Invalid categoryId: ${id}` });
        }

        const category = await Category.findById(id);
        if (!category) {
            return resp.status(404).json({ error: `Không tìm thấy danh mục với id = ${id}` });
        }

        // Kiểm tra xem còn sách nào thuộc danh mục này không
        const bookCount = await Book.countDocuments({ category: category.name });
        if (bookCount > 0) {
            return resp.status(400).json({
                error: `Không thể xóa danh mục "${category.name}" vì vẫn còn ${bookCount} cuốn sách thuộc danh mục này.`,
            });
        }

        await Category.findByIdAndDelete(id);
        return resp.status(200).json({ message: `Đã xóa danh mục "${category.name}" thành công` });
    } catch (error) {
        next(error);
    }
};
