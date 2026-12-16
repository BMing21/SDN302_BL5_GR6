// Người phụ trách: Người 2 (Kho sách)
import { useEffect, useState } from 'react';
import { LIBRARY_POLICY } from '../../constants/libraryPolicy';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BOOKS } from '../../constants/sampleData';
import bookApi from '../../api/bookApi';

const STATS = [
  ['1.200+', 'đầu sách'],
  ['850', 'bạn đọc'],
  [`${LIBRARY_POLICY.borrowDays} ngày`, 'thời hạn mượn'],
  ['0đ', 'phí làm thẻ sinh viên'],
];

const STEPS = [
  'Đăng ký bằng email sinh viên để tạo tài khoản.',
  'Tìm sách trong kho và gửi yêu cầu mượn.',
  'Đến quầy nhận sách sau khi thủ thư duyệt.',
];

export default function LandingPage() {
  const { user } = useAuth();
  const [books, setBooks] = useState(BOOKS);

  useEffect(() => {
    let active = true;
    bookApi.getAll({ limit: 6 })
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data?.books) ? data.books : Array.isArray(data) ? data : [];
        if (list.length > 0) setBooks(list.slice(0, 6));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-light bg-light border-bottom">
        <div className="container">
          <Link className="navbar-brand" to="/">FU Library</Link>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#landing-menu" aria-controls="landing-menu" aria-expanded="false" aria-label="Mở menu">
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="landing-menu">
            <div className="navbar-nav me-auto">
              <a className="nav-link" href="#books">Kho sách</a>
              <a className="nav-link" href="#how-to-borrow">Cách mượn</a>
            </div>
            <div className="d-flex gap-2 py-2 py-lg-0">
              {user ? (
                <Link to="/dashboard" className="btn btn-primary">Vào thư viện</Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline-secondary">Đăng nhập</Link>
                  <Link to="/register" className="btn btn-primary">Đăng ký</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main>
        <section className="container py-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <h1 className="display-5">Thư viện FU Library</h1>
              <p className="lead">Tra cứu sách, gửi yêu cầu mượn và theo dõi hạn trả trực tuyến.</p>
              <Link to="/books" className="btn btn-primary">Xem kho sách</Link>
            </div>
            <div className="col-lg-4">
              <div className="card">
                <div className="card-body">
                  <h2 className="h5">Giờ mở cửa</h2>
                  <p className="mb-1">Thứ Hai – Thứ Sáu: 7:30 – 21:00</p>
                  <p className="mb-0">Thứ Bảy – Chủ Nhật: 8:00 – 17:00</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container pb-4" aria-label="Thông tin thư viện">
          <div className="row g-3">
            {STATS.map(([value, label]) => (
              <div key={label} className="col-6 col-lg-3">
                <div className="card h-100"><div className="card-body">
                  <div className="h4 mb-1">{value}</div>
                  <div className="text-muted">{label}</div>
                </div></div>
              </div>
            ))}
          </div>
        </section>

        <section id="books" className="container py-5">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h2 className="h3 mb-1">Một số sách trong thư viện</h2>
              <p className="text-muted mb-0">Chọn một cuốn để xem thông tin và tình trạng còn sách.</p>
            </div>
            <Link to="/books">Xem tất cả sách</Link>
          </div>
          <div className="row g-3">
            {books.slice(0, 6).map((book) => (
              <div className="col-12 col-sm-6 col-lg-4" key={book._id}>
                <div className="card h-100">
                  <div className="card-body">
                    <h3 className="h5">{book.title}</h3>
                    <p className="text-muted">{book.author}</p>
                    <p>{book.category}</p>
                    <Link to={`/books/${book._id}`} className="btn btn-outline-primary">Xem sách</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="how-to-borrow" className="container pb-5">
          <h2 className="h3">Cách mượn sách</h2>
          <ol className="list-group list-group-numbered">
            {STEPS.map((step) => <li className="list-group-item" key={step}>{step}</li>)}
          </ol>
        </section>
      </main>

      <footer className="border-top py-3">
        <div className="container d-flex flex-wrap justify-content-between gap-2">
          <span>FU Library</span>
          <span className="text-muted">Thư viện Đại học FPT</span>
        </div>
      </footer>
    </>
  );
}
