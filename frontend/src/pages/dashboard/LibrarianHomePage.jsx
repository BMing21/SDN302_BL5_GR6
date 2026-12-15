// Người phụ trách: Người 3 (Mượn trả & thu phạt)
// Trang chủ của THỦ THƯ: việc cần làm hôm nay. TODO: gọi borrowApi + bookApi
import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import BorrowFormModal from '../borrows/BorrowFormModal';
import BookFormModal from '../books/BookFormModal';
import CardFormModal from '../cards/CardFormModal';
import { BOOKS, BORROWS, BORROW_STATUS, TODAY } from '../../constants/sampleData';

const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

export default function LibrarianHomePage() {
  const [modal, setModal] = useState(null); // 'borrow' | 'book' | 'card' | null
  const close = () => setModal(null);

  // Phiếu cần chú ý: quá hạn hoặc còn ≤ 3 ngày
  const attention = BORROWS.filter((r) => r.status !== 'returned' && daysBetween(TODAY, r.dueDate) <= 3);
  const lowStock = BOOKS.filter((b) => b.availableCopies <= 1);

  const quick = [
    { key: 'borrow', title: 'Lập phiếu mượn', text: 'Cho bạn đọc mượn sách' },
    { key: 'return', title: 'Mượn / trả', text: 'Xem sổ mượn trả', to: '/borrows' },
    { key: 'book', title: 'Thêm sách', text: 'Thêm sách vào kho' },
    { key: 'card', title: 'Cấp thẻ', text: 'Cấp thẻ cho độc giả' },
  ];

  return (
    <>
      <PageHeader title="Quầy thủ thư" subtitle="Các thao tác và việc cần theo dõi" />
      <div className="page-body">
        <div className="container-xl">
          <div className="row g-3 mb-4">
            {quick.map(({ key, title, text, to }) => (
              <div key={key} className="col-6 col-lg-3">
                <div className="card h-100"><div className="card-body">
                  <h2 className="h5">{title}</h2>
                  <p className="text-muted">{text}</p>
                  {to ? <Link to={to} className="btn btn-outline-primary">Mở</Link> : <button type="button" className="btn btn-outline-primary" onClick={() => setModal(key)}>Mở</button>}
                </div></div>
              </div>
            ))}
          </div>

          <div className="row g-3 mb-4">
            <div className="col-6 col-lg-3"><StatCard label="Cho mượn hôm nay" value={3} highlight /></div>
            <div className="col-6 col-lg-3"><StatCard label="Nhận trả hôm nay" value={2} /></div>
            <div className="col-6 col-lg-3"><StatCard label="Sắp đến hạn" value={attention.length - 1} hint="trong 3 ngày tới" /></div>
            <div className="col-6 col-lg-3"><StatCard label="Quá hạn" value={1} hint="cần nhắc trả" /></div>
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="card h-100">
                <div className="card-header"><h2 className="h5 mb-0">Cần nhắc trả</h2></div>
                <div className="list-group list-group-flush">
                  {attention.map((r) => {
                    const left = daysBetween(TODAY, r.dueDate);
                    return (
                      <div key={r._id} className="list-group-item d-flex flex-wrap align-items-center gap-2">
                        <div className="flex-fill">
                          <div className="fw-bold">{r.userName}</div>
                          <div className="small text-muted">{r.bookTitle} · hạn {r.dueDate}</div>
                        </div>
                        {left < 0
                          ? <StatusBadge value="overdue" map={BORROW_STATUS} />
                          : <span className="badge bg-warning text-dark">còn {left} ngày</span>}
                      </div>
                    );
                  })}
                  {attention.length === 0 && <div className="list-group-item text-muted">Không có phiếu cần nhắc.</div>}
                </div>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="card h-100">
                <div className="card-header"><h2 className="h5 mb-0">Sách sắp hết</h2></div>
                <div className="list-group list-group-flush">
                  {lowStock.map((b) => (
                    <div key={b._id} className="list-group-item d-flex align-items-center gap-2">
                      <div className="flex-fill">
                        <div className="fw-bold">{b.title}</div>
                        <div className="small text-muted">{b.author}</div>
                      </div>
                      <span className={`badge ${b.availableCopies ? 'bg-warning text-dark' : 'bg-danger'}`}>còn {b.availableCopies}/{b.totalCopies}</span>
                    </div>
                  ))}
                  {lowStock.length === 0 && <div className="list-group-item text-muted">Không có sách sắp hết.</div>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <BorrowFormModal open={modal === 'borrow'} onClose={close} />
      <BookFormModal open={modal === 'book'} onClose={close} />
      <CardFormModal open={modal === 'card'} onClose={close} />
    </>
  );
}
