// Khởi tạo dữ liệu mẫu cho FU Library.
// Chạy trong thư mục backend: node scripts/seed.js
// Dữ liệu được upsert; script không xóa các collection hiện có.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDb, disconnectDb } = require('../DAL/database');
const User = require('../models/user.model');
const Category = require('../models/category.model');
const Book = require('../models/book.model');
const Card = require('../models/card.model');
const Borrow = require('../models/borrow.model');
const Review = require('../models/review.model');

const users = [
  { name: 'Nguyễn Văn Quản Trị', email: 'admin@library.edu.vn', role: 'admin', phone: '0901234567', studentId: 'ADMIN-01' },
  { name: 'Trần Thị Thủ Thư', email: 'librarian@library.edu.vn', role: 'librarian', phone: '0912345678', studentId: 'LIB-01' },
  { name: 'Lê Hoàng Nam', email: 'namlh@fpt.edu.vn', role: 'member', phone: '0983112233', studentId: 'SE170001' },
  { name: 'Phạm Minh Anh', email: 'anhpm@fpt.edu.vn', role: 'member', phone: '0984223344', studentId: 'SE170002' },
  { name: 'Đặng Tuấn Kiệt', email: 'kietdt@fpt.edu.vn', role: 'member', phone: '0985334455', studentId: 'SE170003' },
  { name: 'Võ Thị Quản Lý', email: 'manager@library.edu.vn', role: 'manager', phone: '0906789012', studentId: 'MGR-01' },
];

const books = [
  { title: 'Clean Code', author: 'Robert C. Martin', isbn: '978-0132350884', category: 'Công nghệ thông tin', publishedYear: 2008, publisher: 'Prentice Hall', pages: 431, totalCopies: 5, availableCopies: 3, rating: 4.8, description: 'Cuốn sách kinh điển giúp bạn viết mã nguồn sạch, dễ đọc và dễ bảo trì.' },
  { title: 'Design Patterns', author: 'Erich Gamma và cộng sự', isbn: '978-0201633610', category: 'Kiến trúc phần mềm', publishedYear: 1994, publisher: 'Addison-Wesley', pages: 395, totalCopies: 4, availableCopies: 2, rating: 4.6, description: '23 mẫu thiết kế kinh điển giải quyết các bài toán hướng đối tượng.' },
  { title: 'The Pragmatic Programmer', author: 'David Thomas, Andrew Hunt', isbn: '978-0135957059', category: 'Kỹ năng lập trình', publishedYear: 2019, publisher: 'Addison-Wesley', pages: 352, totalCopies: 6, availableCopies: 6, rating: 4.7, description: 'Hành trình từ lập trình viên nghiệp dư trở thành kỹ sư thực thụ.' },
  { title: 'Node.js Web Development', author: 'David Herron', isbn: '978-1838987381', category: 'Công nghệ thông tin', publishedYear: 2020, publisher: 'Packt', pages: 760, totalCopies: 3, availableCopies: 0, rating: 4.2, description: 'Phát triển server-side với Node.js, Express và MongoDB.' },
  { title: 'Nhà Giả Kim', author: 'Paulo Coelho', isbn: '978-0062315007', category: 'Văn học', publishedYear: 1988, publisher: 'NXB Hội Nhà Văn', pages: 228, totalCopies: 8, availableCopies: 7, rating: 4.9, description: 'Hành trình theo đuổi ước mơ của chàng chăn cừu Santiago.' },
  { title: 'Kinh Tế Học Hài Hước', author: 'Steven D. Levitt', isbn: '978-0060731335', category: 'Kinh tế', publishedYear: 2005, publisher: 'NXB Trẻ', pages: 320, totalCopies: 4, availableCopies: 4, rating: 4.3, description: 'Góc nhìn kinh tế học thú vị về những hiện tượng đời thường.' },
];

const today = new Date().toISOString().slice(0, 10);
const date = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

(async () => {
  const seedPassword = process.env.SEED_PASSWORD;
  if (!seedPassword || seedPassword.length < 6) {
    throw new Error('SEED_PASSWORD must contain at least 6 characters');
  }

  await connectDb();
  const password = await bcrypt.hash(seedPassword, 10);
  const userByEmail = {};
  for (const item of users) {
    const user = await User.findOneAndUpdate(
      { email: item.email },
      { $setOnInsert: { ...item, password, status: 'active' } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    userByEmail[item.email] = user;
  }

  const categories = [
    ['Công nghệ thông tin', 'Lập trình, mạng, cơ sở dữ liệu'],
    ['Kiến trúc phần mềm', 'Design pattern, kiến trúc hệ thống'],
    ['Kỹ năng lập trình', 'Clean code, kỹ năng nghề'],
    ['Kinh tế', 'Kinh tế học, tài chính'],
    ['Văn học', 'Tiểu thuyết, truyện ngắn'],
  ];
  for (const [name, description] of categories) {
    await Category.updateOne({ name }, { $setOnInsert: { description } }, { upsert: true });
  }

  const bookByTitle = {};
  for (const item of books) {
    bookByTitle[item.title] = await Book.findOneAndUpdate(
      { isbn: item.isbn }, { $setOnInsert: item },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const cardRows = [
    ['namlh@fpt.edu.vn', `LIB-${new Date().getFullYear()}-0003`, -308, 57],
    ['anhpm@fpt.edu.vn', `LIB-${new Date().getFullYear()}-0004`, -298, 67],
    ['kietdt@fpt.edu.vn', 'LIB-2025-0019', -654, -289],
  ];
  for (const [email, cardCode, issuedAgo, expiresIn] of cardRows) {
    await Card.updateOne(
      { userId: userByEmail[email]._id },
      { $setOnInsert: { cardCode, issueDate: new Date(Date.now() + issuedAgo * 86400000), expiryDate: new Date(Date.now() + expiresIn * 86400000), status: expiresIn < 0 ? 'expired' : 'active' } },
      { upsert: true },
    );
  }

  const borrowRows = [
    ['namlh@fpt.edu.vn', 'Clean Code', -56, -42, null, 'borrowed', 0, false],
    ['anhpm@fpt.edu.vn', 'Design Patterns', -48, -34, null, 'borrowed', 0, false],
    ['kietdt@fpt.edu.vn', 'Nhà Giả Kim', -75, -61, -58, 'returned', 15000, false],
    ['namlh@fpt.edu.vn', 'Node.js Web Development', -7, 7, null, 'borrowed', 0, false],
    ['namlh@fpt.edu.vn', 'The Pragmatic Programmer', -104, -90, -87, 'returned', 15000, true],
    ['namlh@fpt.edu.vn', 'Design Patterns', -1, null, null, 'pending', 0, false],
    ['anhpm@fpt.edu.vn', 'The Pragmatic Programmer', 0, null, null, 'pending', 0, false],
    ['kietdt@fpt.edu.vn', 'Clean Code', -2, null, null, 'rejected', 0, false],
  ];
  for (const [email, title, borrowOffset, dueOffset, returnedOffset, status, fine, finePaid] of borrowRows) {
    const user = userByEmail[email];
    const book = bookByTitle[title];
    const requestDate = date(borrowOffset - 1);
    const borrowDate = status === 'pending' || status === 'rejected' ? null : date(borrowOffset);
    const dueDate = dueOffset === null ? null : date(dueOffset);
    const returnDate = returnedOffset === null ? null : date(returnedOffset);
    await Borrow.updateOne(
      { userId: String(user._id), bookId: String(book._id), requestDate },
      { $setOnInsert: { userName: user.name, bookTitle: book.title, requestDate, borrowDate, dueDate, returnDate, status, fine, finePaid, finePaidAt: finePaid ? today : null, rejectReason: status === 'rejected' ? 'Thẻ thư viện đã hết hạn' : undefined } },
      { upsert: true },
    );
  }

  const reviewRows = [
    ['namlh@fpt.edu.vn', 'Clean Code', 5, 'Sách rất hay, đọc xong code sạch hẳn!'],
    ['anhpm@fpt.edu.vn', 'Design Patterns', 4, 'Nội dung tốt, hơi khó với người mới.'],
  ];
  for (const [email, title, rating, comment] of reviewRows) {
    const user = userByEmail[email];
    const book = bookByTitle[title];
    await Review.updateOne(
      { userId: user._id, bookId: book._id },
      { $setOnInsert: { userName: user.name, rating, comment } },
      { upsert: true },
    );
  }

  console.log(`Đã khởi tạo dữ liệu mẫu trong database "${require('mongoose').connection.name}".`);
  console.log('Tài khoản mẫu đã được tạo; mật khẩu lấy từ SEED_PASSWORD.');
  await disconnectDb();
})().catch(async (error) => {
  console.error('Không thể tạo dữ liệu mẫu:', error.message);
  await disconnectDb();
  process.exit(1);
});
