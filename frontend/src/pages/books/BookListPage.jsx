// Người phụ trách: Người 2 (Kho sách)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import BookCover from '../../components/common/BookCover';
import BookFormModal from './BookFormModal';
import { useAuth } from '../../context/AuthContext';
import { isStaff } from '../../constants/menu';
import bookApi from '../../api/bookApi';
import categoryApi from '../../api/categoryApi';

const COVER_COLORS = ['#dce8c8', '#e9c987', '#c7d9de', '#e9b9a2', '#d2c4dd', '#c8ded2'];

export default function BookListPage() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);

  const [openForm, setOpenForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const staff = isStaff(useAuth().user?.role);

  // Load danh mục
  useEffect(() => {
    let active = true;
    categoryApi.getAll()
      .then((data) => {
        if (active && Array.isArray(data)) setCategories(data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Fetch danh sách sách kèm phân trang
  const fetchBooks = (targetPage = page) => {
    setLoading(true);
    setError('');
    const params = {
      page: targetPage,
      limit: 12,
    };
    if (keyword.trim()) params.keyword = keyword.trim();
    if (selectedCategory !== 'all') params.category = selectedCategory;

    bookApi.getAll(params)
      .then((result) => {
        if (result && Array.isArray(result.books)) {
          setBooks(result.books);
          setTotalBooks(result.total || result.books.length);
          setTotalPages(result.totalPages || 1);
          setPage(result.page || targetPage);
        } else if (Array.isArray(result)) {
          setBooks(result);
          setTotalBooks(result.length);
          setTotalPages(1);
        }
      })
      .catch((err) => {
        setError(err.message || 'Không thể tải danh sách sách');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchBooks(page);
  }, [page, selectedCategory, keyword]);

  const handleCategoryChange = (catName) => {
    setSelectedCategory(catName);
    setPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput);
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <PageHeader
        title="Kho sách"
        subtitle={`${totalBooks} đầu sách sẵn sàng phục vụ`}
        actions={
          staff && (
            <button className="btn btn-primary" type="button" onClick={() => setOpenForm(true)}>
              Thêm sách
            </button>
          )
        }
      />
      <div className="py-3">
        <div className="container-xl">
          <div className="row g-3 align-items-end mb-4">
            <div className="col-12 col-md-4">
              <label htmlFor="book-category" className="form-label">Danh mục</label>
              <select id="book-category" className="form-select" value={selectedCategory} onChange={(event) => handleCategoryChange(event.target.value)}>
                <option value="all">Tất cả danh mục</option>
                {categories.map((category) => <option key={category._id || category.name} value={category.name}>{category.name}</option>)}
              </select>
            </div>
            <form onSubmit={handleSearchSubmit} className="col-12 col-md-8">
              <label htmlFor="book-search" className="form-label">Tìm sách</label>
              <div className="input-group">
                <input id="book-search" className="form-control" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Tên sách, tác giả, ISBN…" />
                <button type="submit" className="btn btn-outline-secondary">Tìm</button>
              </div>
            </form>
          </div>

          <div className="row g-3">
            {books.map((b, index) => (
              <div key={b._id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                <article className="card catalog-card h-100">
                  <div className="card-body d-flex flex-column">
                    <div className="catalog-card-cover">
                      <span className="catalog-card-category">{b.category?.name || b.category || 'Sách hay'}</span>
                      <div className="catalog-card-book" aria-hidden="true">
                        <BookCover book={{ ...b, color: COVER_COLORS[index % COVER_COLORS.length], ink: '#20362b' }} flat />
                      </div>
                      <span className={`site-stock ${b.availableCopies > 0 ? 'is-available' : 'is-unavailable'}`}>
                        <span />{b.availableCopies > 0 ? `Còn ${b.availableCopies} cuốn` : 'Đang được mượn'}
                      </span>
                    </div>
                    <div className="catalog-card-info">
                      <div className="fw-bold catalog-card-title" title={b.title}>{b.title}</div>
                      <div className="small text-muted text-truncate">{b.author}</div>
                    </div>
                    <div className="catalog-card-meta">
                      <span>{b.rating ? <>★ {b.rating} <small>đánh giá</small></> : 'Tuyển chọn cho bạn'}</span>
                      <Link to={`/books/${b._id}`} className="catalog-detail-link">Chi tiết <span aria-hidden="true">→</span></Link>
                    </div>
                  </div>
                </article>
              </div>
            ))}

            {loading && <div className="col-12 text-center text-secondary py-5">Đang tải danh sách sách…</div>}
            {!loading && error && <div className="col-12"><div className="alert alert-danger">{error}</div></div>}
            {!loading && !error && books.length === 0 && (
              <div className="col-12 text-center text-secondary py-5">
                Không tìm thấy sách phù hợp với bộ lọc hiện tại.
              </div>
            )}
          </div>

          {/* Phân trang (Pagination) */}
          {!loading && totalPages > 1 && (
            <div className="d-flex justify-content-center align-items-center gap-2 mt-5">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
              >
                Trước
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => handlePageChange(p)}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
              >
                Sau
              </button>
            </div>
          )}
        </div>
      </div>

      <BookFormModal
        open={openForm}
        onClose={() => setOpenForm(false)}
        onSuccess={() => fetchBooks(1)}
      />
    </>
  );
}
