import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LIBRARY_POLICY } from '../../constants/libraryPolicy';
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBook2,
  IconCheck,
  IconClock,
  IconSearch,
  IconSparkles,
} from '@tabler/icons-react';
import BookCover from '../../components/common/BookCover';
import { useAuth } from '../../context/AuthContext';
import { BOOKS } from '../../constants/sampleData';
import bookApi from '../../api/bookApi';

const BOOK_COLORS = ['#dce8c8', '#e9c987', '#c7d9de', '#e9b9a2', '#d2c4dd', '#c8ded2'];
const LIBRARY_FACTS = [
  { value: `${LIBRARY_POLICY.borrowDays} ngày`, label: 'thời hạn mượn' },
  { value: `${LIBRARY_POLICY.maxActiveBorrows} cuốn`, label: 'mỗi bạn đọc' },
  { value: '0đ', label: 'phí làm thẻ sinh viên' },
  { value: '7:30 – 21:00', label: 'giờ mở cửa ngày thường' },
];
const BORROW_STEPS = [
  { number: '01', title: 'Tìm cuốn sách', text: 'Tìm theo tên sách, tác giả hoặc chủ đề bạn đang quan tâm.' },
  { number: '02', title: 'Gửi yêu cầu mượn', text: 'Đăng nhập và gửi yêu cầu chỉ với vài thao tác đơn giản.' },
  { number: '03', title: 'Nhận sách tại quầy', text: 'Thủ thư duyệt yêu cầu, bạn đến thư viện nhận sách.' },
];

const bookPath = (book) => (
  /^[\da-f]{24}$/i.test(book._id || '') ? `/books/${book._id}` : '/books'
);

export default function LandingPage() {
  const { user } = useAuth();
  const [books, setBooks] = useState(BOOKS.slice(0, 6));
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    let active = true;
    bookApi.getAll({ limit: 6 })
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data?.books) ? data.books : Array.isArray(data) ? data : [];
        if (list.length > 0) setBooks(list.slice(0, 6));
      })
      .catch(() => {
        if (active) setCatalogError('Đang hiển thị danh sách tham khảo. Mở kho sách để xem dữ liệu mới nhất.');
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="public-site">
      <header className="site-nav">
        <div className="site-wrap site-nav-inner">
          <Link className="site-brand" to="/">
            <span className="site-brand-mark"><IconBook2 size={22} stroke={1.8} /></span>
            <span>FU Library</span>
          </Link>
          <nav className="site-nav-links" aria-label="Điều hướng trang chủ">
            <a href="#catalog">Khám phá sách</a>
            <a href="#borrow-steps">Cách mượn</a>
            <a href="#library-hours">Giờ mở cửa</a>
          </nav>
          <div className="site-nav-actions">
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">
                Vào thư viện <IconArrowUpRight size={17} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="site-login-link">Đăng nhập</Link>
                <Link to="/register" className="btn btn-primary">Tạo tài khoản <IconArrowRight size={16} /></Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="site-hero">
          <div className="site-wrap site-hero-grid">
            <div className="site-hero-copy">
              <span className="site-eyebrow"><span className="site-eyebrow-dot" /> Thư viện Đại học FPT</span>
              <h1>Chạm vào tri thức,<br />mở ra <em>chân trời mới.</em></h1>
              <p className="site-hero-description">
                Tìm cuốn sách tiếp theo, gửi yêu cầu mượn và theo dõi hạn trả — tất cả gọn gàng trong một không gian.
              </p>
              <div className="site-hero-actions">
                <Link to="/books" className="btn btn-primary btn-lg">
                  <IconSearch size={19} /> Khám phá kho sách
                </Link>
                <a href="#borrow-steps" className="site-secondary-action">Cách mượn sách <IconArrowRight size={17} /></a>
              </div>
              <div className="site-hero-promise">
                <span className="promise-icon"><IconCheck size={16} /></span>
                Miễn phí cho sinh viên · Mượn đến {LIBRARY_POLICY.maxActiveBorrows} cuốn cùng lúc
              </div>
            </div>

            <div className="site-hero-art" aria-label="Một vài cuốn sách nổi bật">
              <div className="hero-art-sun" />
              <div className="hero-art-ring hero-art-ring-one" />
              <div className="hero-art-ring hero-art-ring-two" />
              <div className="hero-cover hero-cover-back">
                <BookCover book={{ ...BOOKS[2], color: BOOK_COLORS[2], ink: '#183b3d' }} />
              </div>
              <div className="hero-cover hero-cover-middle">
                <BookCover book={{ ...BOOKS[1], color: BOOK_COLORS[1], ink: '#413522' }} />
              </div>
              <div className="hero-cover hero-cover-front">
                <BookCover book={{ ...BOOKS[0], color: BOOK_COLORS[0], ink: '#263d2d' }} />
              </div>
              <div className="hero-float-card hero-float-hours" id="library-hours">
                <span className="hero-float-icon"><IconClock size={18} /></span>
                <span><strong>Mở cửa hôm nay</strong><small>7:30 – 21:00</small></span>
              </div>
              <div className="hero-float-card hero-float-discover">
                <span className="hero-float-icon"><IconSparkles size={18} /></span>
                <span><strong>Ý tưởng mới</strong><small>Bắt đầu từ một trang sách</small></span>
              </div>
              <span className="hero-art-caption">Một góc nhỏ cho những ý tưởng lớn.</span>
            </div>
          </div>
        </section>

        <section className="site-wrap site-facts" aria-label="Thông tin thư viện">
          {LIBRARY_FACTS.map(({ value, label }) => (
            <div className="site-fact" key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </section>

        <section className="site-section site-catalog" id="catalog">
          <div className="site-wrap">
            <div className="site-section-heading">
              <div>
                <span className="site-section-kicker">GÓC KHÁM PHÁ</span>
                <h2>Có thể bạn sẽ thích</h2>
                <p>Một vài lựa chọn hay để bắt đầu hành trình đọc của bạn.</p>
              </div>
              <Link to="/books" className="site-text-link">Xem toàn bộ kho sách <IconArrowRight size={17} /></Link>
            </div>
            {catalogError && <p className="site-catalog-note" role="status">{catalogError}</p>}
            <div className="site-book-grid">
              {books.slice(0, 6).map((book, index) => (
                <article className="site-book-card" key={book._id || book.isbn || book.title}>
                  <Link to={bookPath(book)} className="site-book-visual" aria-label={`Xem ${book.title}`}>
                    <span className="site-book-category">{book.category?.name || book.category || 'Sách hay'}</span>
                    <div className="site-book-cover">
                      <BookCover book={{ ...book, color: BOOK_COLORS[index % BOOK_COLORS.length], ink: '#20362b' }} flat />
                    </div>
                    <span className={`site-stock ${book.availableCopies > 0 ? 'is-available' : 'is-unavailable'}`}>
                      <span />{book.availableCopies > 0 ? 'Còn sách' : 'Đang được mượn'}
                    </span>
                  </Link>
                  <div className="site-book-info">
                    <h3><Link to={bookPath(book)}>{book.title}</Link></h3>
                    <p>{book.author}</p>
                    {book.rating ? <span className="site-rating">★ <b>{book.rating}</b><span> / 5</span></span> : <span className="site-rating site-rating-muted">Được bạn đọc yêu thích</span>}
                  </div>
                </article>
              ))}
            </div>
            <div className="site-catalog-mobile-link">
              <Link to="/books" className="btn btn-outline-primary">Xem toàn bộ kho sách <IconArrowRight size={17} /></Link>
            </div>
          </div>
        </section>

        <section className="site-section site-steps-section" id="borrow-steps">
          <div className="site-wrap">
            <div className="site-section-heading site-steps-heading">
              <div>
                <span className="site-section-kicker">THẬT ĐƠN GIẢN</span>
                <h2>Mượn sách chỉ ba bước</h2>
                <p>Từ lúc tìm thấy sách đến khi cầm sách trên tay.</p>
              </div>
              <div className="site-steps-mark"><IconBook2 size={34} stroke={1.4} /></div>
            </div>
            <div className="site-step-grid">
              {BORROW_STEPS.map((step) => (
                <article className="site-step" key={step.number}>
                  <span className="site-step-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="site-wrap site-cta">
          <div className="site-cta-copy">
            <span className="site-section-kicker">BẮT ĐẦU HÔM NAY</span>
            <h2>Cuốn sách tiếp theo<br />đang chờ bạn.</h2>
            <p>Tạo tài khoản miễn phí và khám phá kho sách của FU Library.</p>
            <Link to={user ? '/books' : '/register'} className="btn btn-cta">
              {user ? 'Mở kho sách' : 'Tạo tài khoản miễn phí'} <IconArrowRight size={18} />
            </Link>
          </div>
          <div className="site-cta-art" aria-hidden="true">
            <div className="cta-book cta-book-one"><BookCover book={{ ...BOOKS[4], color: '#e9c987', ink: '#413522' }} /></div>
            <div className="cta-book cta-book-two"><BookCover book={{ ...BOOKS[0], color: '#dce8c8', ink: '#263d2d' }} /></div>
            <span className="cta-sparkle cta-sparkle-one">✳</span>
            <span className="cta-sparkle cta-sparkle-two">✦</span>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-wrap site-footer-inner">
          <Link className="site-brand" to="/">
            <span className="site-brand-mark"><IconBook2 size={20} /></span>
            <span>FU Library</span>
          </Link>
          <span>Thư viện Đại học FPT · Đọc để mở rộng thế giới.</span>
          <div className="site-footer-hours"><IconClock size={16} /> T2–T6: 7:30–21:00 <span>·</span> T7–CN: 8:00–17:00</div>
        </div>
      </footer>
    </div>
  );
}
