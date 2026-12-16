// scripts/seed-late-returns.js - Thêm dữ liệu mẫu: độc giả trả sách muộn / đang quá hạn
// Chạy trong thư mục backend:  node scripts/seed-late-returns.js
// Chạy lại nhiều lần không bị trùng: độc giả nào đã có (theo email) thì bỏ qua.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDb, disconnectDb } = require('../DAL/database');
const User = require('../models/user.model');
const Card = require('../models/card.model');
const Book = require('../models/book.model');
const Borrow = require('../models/borrow.model');
const { finePerDay: FINE_PER_DAY } = require('../config/libraryPolicy');
const PASSWORD = process.env.SEED_PASSWORD;

// Ngày dạng YYYY-MM-DD, lệch so với hôm nay `offset` ngày (âm = trong quá khứ)
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

// Mỗi phiếu: sách (tìm theo tên), ngày mượn, hạn trả, ngày trả (null = chưa trả)...
// Muốn thêm trường hợp khác (đang quá hạn chưa trả, đã nộp phạt...) thì thêm phần tử vào mảng này
const READERS = [
    {
        name: 'Nguyễn Thị Mai', email: 'maint@fpt.edu.vn', studentId: 'SE170011', phone: '0901000011',
        note: 'Đã trả trễ 4 ngày, bị phạt 20.000đ, chưa nộp',
        // mượn cách đây 30 ngày, hạn trả cách đây 16 ngày, trả cách đây 12 ngày -> trễ 4 ngày
        borrows: [{ book: 'Design Patterns', borrow: -30, due: -16, returned: -12 }],
    },
];

const generateCardCode = async () => {
    const prefix = `LIB-${new Date().getFullYear()}-`;
    let number = await Card.countDocuments({ cardCode: { $regex: `^${prefix}` } });
    let code;
    do {
        number += 1;
        code = `${prefix}${String(number).padStart(4, '0')}`;
    } while (await Card.exists({ cardCode: code }));
    return code;
};

(async () => {
    if (!PASSWORD || PASSWORD.length < 6) {
        throw new Error('SEED_PASSWORD must contain at least 6 characters');
    }

    await connectDb();
    const hashed = await bcrypt.hash(PASSWORD, 10);

    for (const r of READERS) {
        if (await User.exists({ email: r.email })) {
            console.log(`- Bỏ qua ${r.email}: đã có trong CSDL`);
            continue;
        }

        const user = await User.create({
            name: r.name, email: r.email, password: hashed, role: 'member',
            studentId: r.studentId, phone: r.phone, status: 'active',
        });

        const card = await Card.create({
            userId: user._id,
            cardCode: await generateCardCode(),
            issueDate: new Date(Date.now() - 60 * 86400000),
            expiryDate: new Date(Date.now() + 305 * 86400000),
            status: 'active',
        });

        for (const b of r.borrows) {
            const book = await Book.findOne({ title: { $regex: b.book, $options: 'i' } });
            if (!book) {
                console.log(`  ! Không tìm thấy sách "${b.book}", bỏ qua phiếu này`);
                continue;
            }
            const isReturned = b.returned !== undefined;
            if (!isReturned && book.availableCopies < 1) {
                console.log(`  ! Sách "${book.title}" đã hết trên kệ, bỏ qua phiếu này`);
                continue;
            }

            const lateDays = isReturned ? b.returned - b.due : 0;
            await Borrow.create({
                userId: String(user._id),
                userName: user.name,
                bookId: String(book._id),
                bookTitle: book.title,
                requestDate: day(b.borrow - 1),
                borrowDate: day(b.borrow),
                dueDate: day(b.due),
                returnDate: isReturned ? day(b.returned) : null,
                status: isReturned ? 'returned' : 'borrowed', // quá hạn do server tự tính khi trả dữ liệu
                renewalCount: b.renewed ? 1 : 0,
                fine: isReturned ? lateDays * FINE_PER_DAY : 0,
                finePaid: Boolean(b.paid),
                finePaidAt: b.paid ? day(b.returned) : null,
            });

            // Sách chưa trả thì đang nằm ở nhà độc giả -> trừ 1 cuốn trên kệ
            if (!isReturned) await Book.updateOne({ _id: book._id }, { $inc: { availableCopies: -1 } });
        }

        console.log(`+ ${r.name} (${r.email}) · thẻ ${card.cardCode} · ${r.note}`);
    }

    await disconnectDb();
})().catch(async (err) => {
    console.error('Lỗi:', err.message);
    await disconnectDb();
    process.exit(1);
});
