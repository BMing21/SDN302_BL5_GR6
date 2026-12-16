import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ReviewSection from './ReviewSection';
import BookFormModal from './BookFormModal';
import BookCover from '../../components/common/BookCover';
import { useAuth } from '../../context/AuthContext';
import { isStaff } from '../../constants/menu';
import bookApi from '../../api/bookApi';
import borrowApi from '../../api/borrowApi';

const isMongoId = (value) => /^[a-f\d]{24}$/i.test(value);

export default function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [bookLoad, setBookLoad] = useState({ id: null, book: null, error: '', loading: true });
  const [openForm, setOpenForm] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [requestedBookId, setRequestedBookId] = useState('');
  const [requestErrorState, setRequestErrorState] = useState({ id: null, error: '' });
  const [deleting, setDeleting] = useState(false);

  const user = useAuth().user;
  const staff = isStaff(user?.role);
  const validBookId = isMongoId(id);
  const book = validBookId && bookLoad.id === id ? bookLoad.book : null;
  const loading = validBookId && (bookLoad.id !== id || bookLoad.loading);
  const requestError = requestErrorState.id === id ? requestErrorState.error : '';
  const error = requestError || (!validBookId
    ? 'Đường dẫn sách không hợp lệ. Vui lòng quay lại kho sách và chọn sách từ danh sách hiện tại.'
    : bookLoad.id === id ? bookLoad.error : '');
  const requested = requestedBookId === id;

  const fetchBookDetail = () => {
    if (!isMongoId(id)) return;
    bookApi.getById(id)
      .then((result) => {
        setBookLoad({ id, book: result, error: '', loading: false });
      })
      .catch((err) => {
        setBookLoad({ id, book: null, error: err.message, loading: false });
      });
  };

  useEffect(() => {
    fetchBookDetail();
  }, [id]);

  const handleRequest = async () => {
    if (!isMongoId(book?._id)) {
      setRequestErrorState({ id, error: 'Thông tin sách không hợp lệ. Vui lòng quay lại kho sách và chọn sách từ danh sách hiện tại.' });
      return;
    }
    setRequesting(true);
    setRequestErrorState({ id, error: '' });
    try {
      await borrowApi.request(book._id);
      setRequestedBookId(id);
    } catch (err) {
      setRequestErrorState({ id, error: err.message });
    } finally {
      setRequesting(false);
    }
  };

  const handleDelete = async () => {
    if (!book) return;
    if (window.confirm(`Bạn có chắc chắn muốn xóa cuốn sách "${book.title}" khỏi thư viện?`)) {
      setDeleting(true);
      try {
        await bookApi.delete(book._id);
        navigate('/books');
      } catch (err) {
        alert(err.message || 'Không thể xóa cuốn sách này');
        setDeleting(false);
      }
    }
  };

  if (!book) {
    return (
      <div className="py-3">
        <div className="container-xl pt-4">
          <Link to="/books" className="btn btn-outline-secondary mb-4">Kho sách</Link>
          {loading ? <div className="text-muted">Đang tải thông tin sách…</div> : <div className="alert alert-danger">{error || 'Không tìm thấy sách.'}</div>}
        </div>
      </div>
    );
  }

  const info = [
    ['Tác giả', book.author],
    ['Danh mục', book.category],
    ['Nhà xuất bản', book.publisher || 'Đang cập nhật'],
    ['Năm', book.publishedYear || '—'],
    ['Số trang', book.pages || '—'],
    ['ISBN', book.isbn || '—'],
  ];

  return (
    <div className="py-3">
      <div className="container-xl pt-4">
        <Link to="/books" className="btn btn-outline-secondary mb-4">Kho sách</Link>

        <div className="row g-4 align-items-start">
          <div className="col-md-4 col-lg-3">
            <div className="border rounded bg-light p-4 d-flex align-items-center justify-content-center text-center" style={{ minHeight: 320 }}>
              <BookCover book={book} size="lg" flat />
            </div>
          </div>
          <div className="col">
            <span className="badge bg-secondary mb-2">{book.category}</span>
            <h1 className="h2 mb-2">{book.title}</h1>
            <div className="text-muted mb-3">
              {book.author} · {book.rating
                ? <span className="text-warning">★ {book.rating}</span>
                : <span className="text-muted">Chưa có đánh giá</span>}
            </div>
            <p className="text-muted">
              {book.description || 'Chưa có phần giới thiệu cho cuốn sách này.'}
            </p>

            {/* Thủ thư / admin: sửa, xóa · Người khác: chỉ xem tình trạng */}
            <div className="d-flex flex-wrap align-items-center gap-2 my-4">
              {staff ? (
                <>
                  <button className="btn btn-outline-primary" type="button" onClick={() => setOpenForm(true)}>Sửa</button>
                  <button
                    className="btn btn-outline-danger"
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                  >
                    {deleting ? 'Đang xóa…' : 'Xóa'}
                  </button>
                </>
              ) : (
                <>
                  {user?.role === 'member' ? (
                    <button
                      className="btn btn-primary btn-lg"
                      type="button"
                      disabled={!isMongoId(book._id) || !book.availableCopies || requesting || requested}
                      onClick={handleRequest}
                    >
                      {requesting ? 'Đang gửi yêu cầu…' : requested ? 'Đã đặt mượn · chờ thủ thư duyệt' : 'Đặt mượn'}
                    </button>
                  ) : (
                    <span className={`badge ${book.availableCopies ? 'bg-success' : 'bg-secondary'}`}>
                      {book.availableCopies ? 'Còn trên kệ' : 'Đã hết sách'}
                    </span>
                  )}
                  {!book.availableCopies && <span className="badge bg-secondary">Đã hết sách</span>}
                </>
              )}
            </div>
            {error && <div className="alert alert-danger mb-3">{error}</div>}
            {requested && (
              <div className="alert alert-success mb-3" role="status" aria-live="polite">
                Yêu cầu đặt mượn <strong>{book.title}</strong> đã được gửi và đang chờ thủ thư duyệt. Bạn sẽ nhận sách tại quầy sau khi được duyệt.{' '}
                <Link to="/dashboard">Theo dõi yêu cầu</Link>
              </div>
            )}

            <div className="row g-3">
              {info.map(([label, value]) => (
                <div key={label} className="col-6 col-lg-4">
                  <div className="small text-secondary">{label}</div>
                  <div className="fw-bold">{value}</div>
                </div>
              ))}
            </div>

            <div className="mt-4" style={{ maxWidth: 360 }}>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-secondary">Còn trên kệ</span>
                <span className="fw-bold">{book.availableCopies} / {book.totalCopies} cuốn</span>
              </div>
              <div className="progress">
                <div
                  className="progress-bar"
                  style={{
                    width: `${book.totalCopies ? (book.availableCopies / book.totalCopies) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-3">
          <ReviewSection
            bookId={book._id}
            onReviewAdded={() => fetchBookDetail()}
          />
        </div>
      </div>
      <BookFormModal
        open={openForm}
        onClose={() => setOpenForm(false)}
        book={book}
        onSuccess={(updated) => setBookLoad({ id, book: updated, error: '', loading: false })}
      />
    </div>
  );
}
