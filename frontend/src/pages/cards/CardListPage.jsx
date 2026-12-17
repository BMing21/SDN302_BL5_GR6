// Người phụ trách: Người 1 (Thành viên & thẻ thư viện)
import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import MemberCard from '../../components/common/MemberCard';
import cardApi from '../../api/cardApi';
import { CARD_STATUS } from '../../constants/sampleData';

const TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'active', label: 'Còn hiệu lực' },
  { key: 'expired', label: 'Hết hạn' },
  { key: 'locked', label: 'Đã khóa' },
];

const formatDate = (date) => new Date(date).toLocaleDateString('vi-VN');

export default function CardListPage() {
  const [cards, setCards] = useState([]);
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [issuingRequest, setIssuingRequest] = useState('');

  // Tải danh sách khi đổi tab / gõ tìm kiếm
  useEffect(() => {
    const timer = setTimeout(() => {
      Promise.all([cardApi.getAll({ status, keyword }), cardApi.getRequests()])
        .then(([cardData, requestData]) => {
          setCards(cardData);
          setRequests(requestData);
          setError('');
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [status, keyword]);

  // Thẻ đang xem bên trái (mặc định là thẻ đầu tiên)
  const selected = cards.find((c) => c._id === selectedId) || cards[0];

  // Thay thẻ cũ trong danh sách bằng thẻ mới nhận từ API
  const replaceCard = (card) => setCards(cards.map((c) => (c._id === card._id ? card : c)));

  const handleRenew = async () => {
    try {
      replaceCard(await cardApi.renew(selected._id));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleLock = async () => {
    const newStatus = selected.status === 'locked' ? 'active' : 'locked';
    if (!window.confirm(`${newStatus === 'locked' ? 'Khóa' : 'Mở khóa'} thẻ ${selected.cardCode}?`)) return;
    try {
      replaceCard(await cardApi.updateStatus(selected._id, newStatus));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleIssueRequest = async (request) => {
    setIssuingRequest(request._id);
    setError('');
    try {
      const card = await cardApi.issueRequest(request._id);
      setRequests((items) => items.filter((item) => item._id !== request._id));
      setCards((items) => [card, ...items]);
      setSelectedId(card._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setIssuingRequest('');
    }
  };

  return (
    <>
      <PageHeader
        title="Thẻ thư viện"
        subtitle={loading ? 'Đang tải…' : `${cards.length} thẻ · ${requests.length} yêu cầu chờ cấp`}
      />
      <div className="py-3">
        <div className="container-xl">
          {requests.length > 0 && (
            <div className="card mb-4">
              <div className="card-header">
                <h2 className="h5 mb-0">Yêu cầu đăng ký thẻ</h2>
              </div>
              <div className="table-responsive">
                <table className="table table-striped table-hover mb-0">
                  <thead><tr><th>Độc giả</th><th>MSSV</th><th>Ngày đăng ký</th><th className="w-1">Thao tác</th></tr></thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr key={request._id}>
                        <td>{request.userId?.name || 'Không tìm thấy độc giả'}</td>
                        <td>{request.userId?.studentId || '—'}</td>
                        <td>{formatDate(request.createdAt)}</td>
                        <td>
                          <button
                            className="btn btn-sm btn-primary text-nowrap"
                            type="button"
                            disabled={issuingRequest === request._id}
                            onClick={() => handleIssueRequest(request)}
                          >
                            {issuingRequest === request._id ? 'Đang cấp…' : 'Cấp thẻ'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="row g-3 align-items-end mb-3">
            <div className="col-12 col-md-4">
              <label className="form-label" htmlFor="card-status">Trạng thái</label>
              <select id="card-status" className="form-select" value={status} onChange={(event) => setStatus(event.target.value)}>
                {TABS.map((tab) => <option key={tab.key} value={tab.key}>{tab.label}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-8">
              <label className="form-label" htmlFor="card-search">Tìm thẻ</label>
              <input id="card-search" className="form-control" placeholder="Mã thẻ, tên, MSSV…" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
            </div>
          </div>

          {error && <div className="alert alert-danger" role="alert">{error}</div>}

          <div className="row g-4">
            {/* Thẻ đang chọn + thao tác */}
            <div className="col-lg-4">
              {selected ? (
                <>
                  <MemberCard card={selected} />
                  <div className="d-flex align-items-center justify-content-between mt-3">
                    <StatusBadge value={selected.currentStatus} map={CARD_STATUS} />
                    <span className="small text-secondary">Cấp ngày {formatDate(selected.issueDate)}</span>
                  </div>
                  <div className="d-flex gap-2 mt-3">
                    <button className="btn btn-outline-secondary flex-fill" type="button" onClick={handleRenew} disabled={selected.status === 'locked'}>Gia hạn 1 năm</button>
                    {selected.status === 'locked' ? (
                      <button className="btn btn-outline-secondary flex-fill" type="button" onClick={handleToggleLock}>Mở khóa</button>
                    ) : (
                      <button className="btn btn-outline-danger flex-fill" type="button" onClick={handleToggleLock}>Khóa thẻ</button>
                    )}
                  </div>
                </>
              ) : (
                !loading && <div className="alert alert-secondary">Chưa có thẻ nào.</div>
              )}
            </div>

            {/* Danh sách thẻ */}
            <div className="col-lg-8">
              <div className="card">
                <div className="table-responsive">
                  <table className="table table-striped table-hover mb-0">
                    <thead><tr><th>Mã thẻ</th><th>Chủ thẻ</th><th>Ngày cấp</th><th>Hết hạn</th><th>Trạng thái</th></tr></thead>
                    <tbody>
                      {cards.map((c) => (
                        <tr key={c._id} className={selected?._id === c._id ? 'table-active' : ''} onClick={() => setSelectedId(c._id)}>
                          <td className="fw-bold">{c.cardCode}</td>
                          <td>
                            {c.userId?.name || '(đã xóa)'}
                            <div className="small text-secondary">{c.userId?.studentId}</div>
                          </td>
                          <td className="text-secondary">{formatDate(c.issueDate)}</td>
                          <td className="text-secondary">{formatDate(c.expiryDate)}</td>
                          <td><StatusBadge value={c.currentStatus} map={CARD_STATUS} /></td>
                        </tr>
                      ))}
                      {!loading && cards.length === 0 && (
                        <tr><td colSpan={5} className="text-center text-secondary py-5">Không có thẻ nào</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </>
  );
}
