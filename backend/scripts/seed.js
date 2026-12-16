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
const seedBooksOnly = process.argv.includes('--books-only');

const users = [
  { name: 'Nguyễn Văn Quản Trị', email: 'admin@library.edu.vn', role: 'admin', phone: '0901234567', studentId: 'ADMIN-01' },
  { name: 'Trần Thị Thủ Thư', email: 'librarian@library.edu.vn', role: 'librarian', phone: '0912345678', studentId: 'LIB-01' },
  { name: 'Lê Hoàng Nam', email: 'namlh@fpt.edu.vn', role: 'member', phone: '0983112233', studentId: 'SE170001' },
  { name: 'Phạm Minh Anh', email: 'anhpm@fpt.edu.vn', role: 'member', phone: '0984223344', studentId: 'SE170002' },
  { name: 'Đặng Tuấn Kiệt', email: 'kietdt@fpt.edu.vn', role: 'member', phone: '0985334455', studentId: 'SE170003' },
  { name: 'Võ Thị Quản Lý', email: 'manager@library.edu.vn', role: 'manager', phone: '0906789012', studentId: 'MGR-01' },
];

const books = [
  { title: 'Clean Code', author: 'Robert C. Martin', isbn: '978-0132350884', category: 'Công nghệ thông tin', publishedYear: 2008, publisher: 'Prentice Hall', pages: 431, totalCopies: 5, availableCopies: 3, rating: 4.8, description: 'Cuốn sách kinh điển giúp bạn viết mã nguồn sạch, dễ đọc và dễ bảo trì.', coverImageUrl: 'https://covers.openlibrary.org/b/id/15615832-L.jpg' },
  { title: 'Design Patterns', author: 'Erich Gamma và cộng sự', isbn: '978-0201633610', category: 'Kiến trúc phần mềm', publishedYear: 1994, publisher: 'Addison-Wesley', pages: 395, totalCopies: 4, availableCopies: 2, rating: 4.6, description: '23 mẫu thiết kế kinh điển giải quyết các bài toán hướng đối tượng.', coverImageUrl: 'https://covers.openlibrary.org/b/id/10827044-L.jpg' },
  { title: 'The Pragmatic Programmer', author: 'David Thomas, Andrew Hunt', isbn: '978-0135957059', category: 'Kỹ năng lập trình', publishedYear: 2019, publisher: 'Addison-Wesley', pages: 352, totalCopies: 6, availableCopies: 6, rating: 4.7, description: 'Hành trình từ lập trình viên nghiệp dư trở thành kỹ sư thực thụ.', coverImageUrl: 'https://covers.openlibrary.org/b/id/10143650-L.jpg' },
  { title: 'Node.js Web Development', author: 'David Herron', isbn: '978-1838987381', category: 'Công nghệ thông tin', publishedYear: 2020, publisher: 'Packt', pages: 760, totalCopies: 3, availableCopies: 0, rating: 4.2, description: 'Phát triển server-side với Node.js, Express và MongoDB.', coverImageUrl: 'https://covers.openlibrary.org/b/id/8508790-L.jpg' },
  { title: 'Nhà Giả Kim', author: 'Paulo Coelho', isbn: '978-0062315007', category: 'Văn học', publishedYear: 1988, publisher: 'NXB Hội Nhà Văn', pages: 228, totalCopies: 8, availableCopies: 7, rating: 4.9, description: 'Hành trình theo đuổi ước mơ của chàng chăn cừu Santiago.', coverImageUrl: 'https://covers.openlibrary.org/b/id/15091614-L.jpg' },
  { title: 'Kinh Tế Học Hài Hước', author: 'Steven D. Levitt', isbn: '978-0060731335', category: 'Kinh tế', publishedYear: 2005, publisher: 'NXB Trẻ', pages: 320, totalCopies: 4, availableCopies: 4, rating: 4.3, description: 'Góc nhìn kinh tế học thú vị về những hiện tượng đời thường.', coverImageUrl: 'https://covers.openlibrary.org/b/id/7352393-L.jpg' },
  { title: 'Code Complete', author: 'Steve McConnell', isbn: '9780735619678', category: 'Công nghệ thông tin', publishedYear: 2004, publisher: 'Microsoft Press', pages: 914, totalCopies: 3, availableCopies: 3, rating: null, description: 'Cẩm nang thực hành về quy trình xây dựng phần mềm và kỹ thuật lập trình.', coverImageUrl: 'https://covers.openlibrary.org/b/id/461500-L.jpg' },
  { title: 'The Mythical Man-Month', author: 'Frederick P. Brooks', isbn: '9780201835953', category: 'Kiến trúc phần mềm', publishedYear: 1995, publisher: 'Addison-Wesley Professional', pages: 322, totalCopies: 3, availableCopies: 3, rating: null, description: 'Các bài học kinh điển về quản lý dự án phần mềm và phối hợp nhóm.', coverImageUrl: 'https://covers.openlibrary.org/b/id/10653425-L.jpg' },
  { title: 'Refactoring', author: 'Martin Fowler', isbn: '9780134757599', category: 'Kỹ năng lập trình', publishedYear: 2018, publisher: 'Addison-Wesley', pages: 448, totalCopies: 3, availableCopies: 3, rating: null, description: 'Giải thích các kỹ thuật cải thiện cấu trúc mã mà vẫn giữ nguyên hành vi.', coverImageUrl: 'https://covers.openlibrary.org/b/id/8507565-L.jpg' },
  { title: 'Eloquent JavaScript', author: 'Marijn Haverbeke', isbn: '9781593279509', category: 'Công nghệ thông tin', publishedYear: 2018, publisher: 'No Starch Press', pages: 472, totalCopies: 4, availableCopies: 4, rating: null, description: 'Giới thiệu JavaScript, lập trình hàm, cấu trúc dữ liệu và ứng dụng web.', coverImageUrl: 'https://covers.openlibrary.org/b/id/8508178-L.jpg' },
  { title: 'Introduction to Algorithms', author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', isbn: '9780262046305', category: 'Khoa học máy tính', publishedYear: 2022, publisher: 'MIT Press', pages: 1310, totalCopies: 2, availableCopies: 2, rating: null, description: 'Giáo trình toàn diện về thuật toán, phân tích độ phức tạp và cấu trúc dữ liệu.', coverImageUrl: 'https://covers.openlibrary.org/b/id/13768952-L.jpg' },
  { title: 'Effective Java', author: 'Joshua Bloch', isbn: '9780134685991', category: 'Kỹ năng lập trình', publishedYear: 2017, publisher: 'Addison-Wesley Professional', pages: 416, totalCopies: 3, availableCopies: 3, rating: null, description: 'Các thực hành tốt để thiết kế API và viết chương trình Java an toàn, rõ ràng.', coverImageUrl: 'https://covers.openlibrary.org/b/id/12420356-L.jpg' },
  { title: 'The Psychology of Money', author: 'Morgan Housel', isbn: '9780857197689', category: 'Tài chính cá nhân', publishedYear: 2020, publisher: 'Harriman House', pages: 250, totalCopies: 4, availableCopies: 4, rating: null, description: 'Những câu chuyện về hành vi, quyết định và mối quan hệ của con người với tiền bạc.', coverImageUrl: 'https://covers.openlibrary.org/b/id/15256769-L.jpg' },
  { title: 'Deep Work', author: 'Cal Newport', isbn: '9781455586691', category: 'Phát triển bản thân', publishedYear: 2016, publisher: 'Grand Central Publishing', pages: 295, totalCopies: 3, availableCopies: 3, rating: null, description: 'Phương pháp rèn luyện tập trung sâu để tạo ra công việc có giá trị cao.', coverImageUrl: 'https://covers.openlibrary.org/b/id/14859612-L.jpg' },
  { title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', isbn: '9780374533557', category: 'Tâm lý học', publishedYear: 2013, publisher: 'Farrar, Straus and Giroux', pages: 499, totalCopies: 3, availableCopies: 3, rating: null, description: 'Khám phá hai hệ thống tư duy và cách chúng ảnh hưởng đến phán đoán, lựa chọn.', coverImageUrl: 'https://covers.openlibrary.org/b/id/7889800-L.jpg' },
  { title: 'Sapiens: A Brief History of Humankind', author: 'Yuval Noah Harari', isbn: '9780062316097', category: 'Lịch sử', publishedYear: 2011, publisher: 'Harper', pages: 464, totalCopies: 3, availableCopies: 3, rating: null, description: 'Tổng quan lịch sử loài người qua các bước ngoặt xã hội và văn hóa lớn.', coverImageUrl: 'https://covers.openlibrary.org/b/id/14369194-L.jpg' },
  { title: 'The Little Prince', author: 'Antoine de Saint-Exupéry', isbn: '9780156012195', category: 'Văn học thiếu nhi', publishedYear: 2000, publisher: 'HMH Books for Young Readers', pages: 96, totalCopies: 4, availableCopies: 4, rating: null, description: 'Câu chuyện giàu chất thơ về tình bạn, trách nhiệm và cách nhìn thế giới.', coverImageUrl: 'https://covers.openlibrary.org/b/id/7268667-L.jpg' },
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', isbn: '9780061120084', category: 'Văn học', publishedYear: 2006, publisher: 'Harper Perennial Modern Classics', pages: 323, totalCopies: 3, availableCopies: 3, rating: null, description: 'Tiểu thuyết về công lý, lòng trắc ẩn và tuổi thơ ở miền Nam Hoa Kỳ.', coverImageUrl: 'https://covers.openlibrary.org/b/id/15162569-L.jpg' },
  { title: '1984', author: 'George Orwell', isbn: '9780451524935', category: 'Văn học', publishedYear: 1961, publisher: 'New American Library', totalCopies: 3, availableCopies: 3, rating: null, description: 'Tiểu thuyết phản địa đàng về quyền lực, giám sát và tự do cá nhân.', coverImageUrl: 'https://covers.openlibrary.org/b/id/15286255-L.jpg' },
  { title: 'The Hobbit', author: 'J. R. R. Tolkien', isbn: '9780547928227', category: 'Truyện giả tưởng', publishedYear: 2012, publisher: 'Mariner Books', pages: 300, totalCopies: 3, availableCopies: 3, rating: null, description: 'Bilbo Baggins bước vào chuyến phiêu lưu cùng nhóm người lùn để tìm kho báu.', coverImageUrl: 'https://covers.openlibrary.org/b/id/12003329-L.jpg' },
  { title: 'The Kite Runner', author: 'Khaled Hosseini', isbn: '9781594631931', category: 'Văn học', publishedYear: 2013, publisher: 'Riverhead Books', pages: 400, totalCopies: 3, availableCopies: 3, rating: null, description: 'Câu chuyện về tình bạn, gia đình và hành trình đối diện với quá khứ.', coverImageUrl: 'https://covers.openlibrary.org/b/id/12728870-L.jpg' },
  { title: 'Atomic Habits', author: 'James Clear', isbn: '9780735211292', category: 'Phát triển bản thân', publishedYear: 2018, publisher: 'Avery', totalCopies: 4, availableCopies: 4, rating: null, description: 'Hướng dẫn xây dựng thói quen tích cực bằng những thay đổi nhỏ và nhất quán.', coverImageUrl: 'https://covers.openlibrary.org/b/id/12539702-L.jpg' },
  { title: 'Brief Answers to the Big Questions', author: 'Stephen Hawking', isbn: '9781473695986', category: 'Khoa học phổ thông', publishedYear: 2018, publisher: 'Hodder & Stoughton', pages: 224, totalCopies: 3, availableCopies: 3, rating: null, description: 'Những suy ngẫm của Stephen Hawking về các câu hỏi lớn của khoa học và nhân loại.', coverImageUrl: 'https://covers.openlibrary.org/b/id/8815165-L.jpg' },
  { title: 'Norwegian Wood', author: 'Haruki Murakami', isbn: '9780375704024', category: 'Văn học', publishedYear: 1987, publisher: 'Kodansha', totalCopies: 3, availableCopies: 3, rating: null, description: 'Tiểu thuyết trưởng thành về ký ức, tình yêu và mất mát của tuổi trẻ.', coverImageUrl: 'https://covers.openlibrary.org/b/id/2237620-L.jpg' },
  { title: 'JavaScript: The Good Parts', author: 'Douglas Crockford', isbn: '9780596517748', category: 'Kỹ năng lập trình', publishedYear: 2008, publisher: "O'Reilly Media", pages: 250, totalCopies: 3, availableCopies: 3, rating: null, description: 'Tập trung vào những đặc tính hữu ích của JavaScript và cách sử dụng chúng hiệu quả.', coverImageUrl: 'https://covers.openlibrary.org/b/id/2536428-L.jpg' },
  { title: 'SQL Cookbook', author: 'Anthony Molinaro', isbn: '9780596009762', category: 'Cơ sở dữ liệu', publishedYear: 2005, publisher: "O'Reilly", pages: 628, totalCopies: 3, availableCopies: 3, rating: null, description: 'Các lời giải thực hành cho những truy vấn và tác vụ SQL thường gặp.', coverImageUrl: 'https://covers.openlibrary.org/b/id/13099143-L.jpg' },
];

const today = new Date().toISOString().slice(0, 10);
const date = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

(async () => {
  const seedPassword = process.env.SEED_PASSWORD;
  if (!seedBooksOnly && (!seedPassword || seedPassword.length < 6)) {
    throw new Error('SEED_PASSWORD must contain at least 6 characters');
  }

  await connectDb();
  const userByEmail = {};
  if (!seedBooksOnly) {
    const password = await bcrypt.hash(seedPassword, 10);
    for (const item of users) {
      const user = await User.findOneAndUpdate(
        { email: item.email },
        { $setOnInsert: { ...item, password, status: 'active' } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      userByEmail[item.email] = user;
    }
  }

  const categories = [
    ['Công nghệ thông tin', 'Lập trình, mạng, cơ sở dữ liệu'],
    ['Kiến trúc phần mềm', 'Design pattern, kiến trúc hệ thống'],
    ['Kỹ năng lập trình', 'Clean code, kỹ năng nghề'],
    ['Kinh tế', 'Kinh tế học, tài chính'],
    ['Văn học', 'Tiểu thuyết, truyện ngắn'],
    ['Khoa học máy tính', 'Thuật toán, cấu trúc dữ liệu và nền tảng máy tính'],
    ['Tài chính cá nhân', 'Tư duy và kỹ năng quản lý tài chính cá nhân'],
    ['Phát triển bản thân', 'Thói quen, tập trung và kỹ năng cá nhân'],
    ['Tâm lý học', 'Tâm lý, nhận thức và hành vi con người'],
    ['Lịch sử', 'Lịch sử thế giới và các nền văn minh'],
    ['Khoa học phổ thông', 'Khoa học và các câu hỏi lớn dành cho độc giả phổ thông'],
    ['Văn học thiếu nhi', 'Truyện và tác phẩm dành cho thiếu nhi, gia đình'],
    ['Truyện giả tưởng', 'Tiểu thuyết phiêu lưu và thế giới giả tưởng'],
    ['Cơ sở dữ liệu', 'SQL, thiết kế và khai thác cơ sở dữ liệu'],
  ];
  for (const [name, description] of categories) {
    await Category.updateOne({ name }, { $setOnInsert: { description } }, { upsert: true });
  }

  const bookByTitle = {};
  for (const item of books) {
    const book = await Book.findOneAndUpdate(
      { isbn: item.isbn }, { $setOnInsert: item },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (item.coverImageUrl) {
      await Book.updateOne(
        {
          _id: book._id,
          $or: [
            { coverImageUrl: { $exists: false } },
            { coverImageUrl: null },
            { coverImageUrl: '' },
          ],
        },
        { $set: { coverImageUrl: item.coverImageUrl } },
      );
    }
    bookByTitle[item.title] = book;
  }

  const updateBookRatings = async () => {
    for (const book of Object.values(bookByTitle)) {
      const reviews = await Review.find({ bookId: book._id }).select('rating');
      const rating = reviews.length
        ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1))
        : null;
      await Book.updateOne({ _id: book._id }, { $set: { rating } });
    }
  };

  if (seedBooksOnly) {
    await updateBookRatings();
    console.log(`Đã seed ${books.length} đầu sách và ${categories.length} danh mục vào database "${require('mongoose').connection.name}".`);
    await disconnectDb();
    return;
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

  await updateBookRatings();

  console.log(`Đã khởi tạo dữ liệu mẫu trong database "${require('mongoose').connection.name}".`);
  console.log('Tài khoản mẫu đã được tạo; mật khẩu lấy từ SEED_PASSWORD.');
  await disconnectDb();
})().catch(async (error) => {
  console.error('Không thể tạo dữ liệu mẫu:', error.message);
  await disconnectDb();
  process.exit(1);
});
