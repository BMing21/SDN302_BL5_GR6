import StatusBadge from './StatusBadge';
import { CARD_STATUS } from '../../constants/sampleData';

// Thẻ thư viện (trang Thẻ thư viện, Sách của tôi, landing page)
// Nhận được cả thẻ từ API (userId đã populate, có currentStatus) lẫn thẻ trong dữ liệu mẫu
export default function MemberCard({ card }) {
  const name = card.userId?.name ?? card.userName;
  const studentId = card.userId?.studentId ?? card.studentId;
  const expiry = new Date(card.expiryDate).toLocaleDateString('vi-VN');
  const status = card.currentStatus ?? card.status ?? 'active';

  return (
    <div className="card rounded-0">
      <div className="card-header d-flex justify-content-between">
        <span>FU Library</span>
        <span className="fw-bold">{card.cardCode}</span>
      </div>
      <div className="card-body">
        <p className="text-muted mb-2">Thẻ bạn đọc</p>
        <h2 className="h5">{name}</h2>
        <dl className="row mb-0">
          <dt className="col-5">Mã số</dt><dd className="col-7">{studentId || '—'}</dd>
          <dt className="col-5">Hết hạn</dt><dd className="col-7">{expiry}</dd>
        </dl>
        <div className="mt-3"><StatusBadge value={status} map={CARD_STATUS} /></div>
      </div>
    </div>
  );
}
