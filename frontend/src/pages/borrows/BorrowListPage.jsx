
import { useCallback, useEffect, useState } from 'react';
import {
  IconPlus,
  IconCash,
  IconRefresh,
} from '@tabler/icons-react';

import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import BorrowFormModal from './BorrowFormModal';
import ReturnModal from './ReturnModal';
import borrowApi from '../../api/borrowApi';

import {
  BORROW_STATUS,
  FINE_STATUS,
  FINE_PER_DAY,
} from '../../constants/sampleData';

const localToday = () => {
  const date = new Date();

  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10);
};

const daysBetween = (from, to) => {
  if (!from || !to) return 0;

  return Math.round(
    (Date.parse(to) - Date.parse(from)) / 86400000
  );
};

const money = (amount) => {
  return `${Number(amount || 0).toLocaleString('vi-VN')}đ`;
};

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;

  throw new Error('Máy chủ trả về danh sách phiếu mượn không hợp lệ.');
};

const getBorrow = (response) => {
  return response?.data?.borrow
    || response?.borrow
    || response?.data
    || response;
};

const hasUnpaidFine = (borrow) => {
  return (
    borrow.status === 'returned' &&
    Number(borrow.fine) > 0 &&
    borrow.finePaid !== true
  );
};

const TABS = [
  {
    key: 'all',
    label: 'Tất cả',
    match: () => true,
  },
  {
    key: 'pending',
    label: 'Chờ duyệt',
    match: (borrow) => borrow.status === 'pending',
  },
  {
    key: 'borrowed',
    label: 'Đang mượn',
    match: (borrow) => borrow.status === 'borrowed',
  },
  {
    key: 'overdue',
    label: 'Quá hạn',
    match: (borrow) => borrow.status === 'overdue',
  },
  {
    key: 'returned',
    label: 'Đã trả',
    match: (borrow) => borrow.status === 'returned',
  },
  {
    key: 'unpaid',
    label: 'Chưa nộp phạt',
    match: hasUnpaidFine,
  },
];

function FineCell({ borrow }) {
  if (borrow.status === 'overdue') {
    const lateDays = Math.max(
      0,
      daysBetween(borrow.dueDate, localToday())
    );

    const fine = Number(borrow.fine) || lateDays * FINE_PER_DAY;

    return (
      <div className="fine-cell">
        <span
          className="fw-bold"
          style={{ color: 'var(--coral)' }}
        >
          {money(fine)}
        </span>

        <span className="small text-secondary">
          Đang tính · {lateDays} ngày
        </span>
      </div>
    );
  }

  if (Number(borrow.fine) > 0) {
    return (
      <div className="fine-cell">
        <span className="fw-bold">
          {money(borrow.fine)}
        </span>

        <StatusBadge
          value={borrow.finePaid ? 'paid' : 'unpaid'}
          map={FINE_STATUS}
        />
      </div>
    );
  }

  return <span className="text-secondary">—</span>;
}

export default function BorrowListPage() {
  const [borrows, setBorrows] = useState([]);
  const [tab, setTab] = useState('pending');

  const [openForm, setOpenForm] = useState(false);
  const [returning, setReturning] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');
  const [processingRequest, setProcessingRequest] = useState('');
  const [collecting, setCollecting] = useState('');

  const loadBorrows = useCallback(async (background = false) => {
    if (background) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await borrowApi.getAll();

      setBorrows(getList(response));
      setError('');
    } catch (err) {
      setError(
        err.message || 'Không thể tải danh sách phiếu mượn.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBorrows();

    const intervalId = window.setInterval(() => {
      loadBorrows(true);
    }, 15000);

    const handleFocus = () => {
      loadBorrows(true);
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadBorrows]);

  const currentTab = TABS.find(
    (item) => item.key === tab
  );

  const list = borrows.filter(currentTab.match);

  const pendingCount = borrows.filter(
    (borrow) => borrow.status === 'pending'
  ).length;

  const unpaidCount = borrows.filter(
    hasUnpaidFine
  ).length;

  const handleCreated = (borrow) => {
    setBorrows((items) => [
      borrow,
      ...items.filter((item) => item._id !== borrow._id),
    ]);

    setTab('all');
  };

  const handleUpdated = (borrow) => {
    if (!borrow?._id) return;

    setBorrows((items) =>
      items.map((item) =>
        item._id === borrow._id
          ? { ...item, ...borrow }
          : item
      )
    );
  };

  const handleApprove = async (borrow) => {
    setProcessingRequest(borrow._id);
    setError('');

    try {
      const response = await borrowApi.approve(borrow._id);
      const updated = getBorrow(response);

      handleUpdated(updated);
    } catch (err) {
      setError(err.message || 'Không thể duyệt yêu cầu mượn.');
    } finally {
      setProcessingRequest('');
    }
  };

  const handleReject = async (borrow) => {
    const reason = window.prompt(
      `Lý do từ chối yêu cầu mượn "${borrow.bookTitle}":`
    );

    if (reason === null || !reason.trim()) return;

    setProcessingRequest(borrow._id);
    setError('');

    try {
      const response = await borrowApi.reject(
        borrow._id,
        reason.trim()
      );

      const updated = getBorrow(response);

      if (updated?._id) {
        handleUpdated(updated);
      } else {
        setBorrows((items) =>
          items.filter((item) => item._id !== borrow._id)
        );
      }
    } catch (err) {
      setError(err.message || 'Không thể từ chối yêu cầu mượn.');
    } finally {
      setProcessingRequest('');
    }
  };

  const handleCollectFine = async (borrow) => {
    const paymentMethod = window.prompt(
      'Nhập phương thức thanh toán:\n\ncash: Tiền mặt\nbank_transfer: Chuyển khoản\ne_wallet: Ví điện tử',
      'cash'
    );

    if (paymentMethod === null || !paymentMethod.trim()) {
      return;
    }

    const method = paymentMethod.trim();

    if (!['cash', 'bank_transfer', 'e_wallet'].includes(method)) {
      setError(
        'Phương thức thanh toán không hợp lệ. Vui lòng nhập cash, bank_transfer hoặc e_wallet.'
      );
      return;
    }

    const confirmed = window.confirm(
      `Xác nhận thu ${money(borrow.fine)} tiền phạt của ${borrow.userName}?`
    );

    if (!confirmed) return;

    setCollecting(borrow._id);
    setError('');

    try {
      const response = await borrowApi.payFine(
        borrow._id,
        { paymentMethod: method }
      );

      const payment = response?.data?.data
        || response?.data
        || response;

      handleUpdated({
        ...borrow,
        finePaid: payment?.finePaid ?? true,
        finePaidAt: payment?.finePaidAt || new Date().toISOString(),
        finePaidBy: payment?.finePaidBy || borrow.finePaidBy,
        paymentMethod: payment?.paymentMethod || method,
      });
    } catch (err) {
      setError(err.message || 'Không thể thanh toán tiền phạt.');
    } finally {
      setCollecting('');
    }
  };

  return (
    <>
      <PageHeader
        title="Mượn / Trả"
        subtitle="Theo dõi yêu cầu mượn, nhận trả sách và quản lý tiền phạt"
        actions={
          <>
            <button
              className="btn btn-outline"
              type="button"
              onClick={() => loadBorrows(true)}
              disabled={refreshing}
            >
              <IconRefresh size={17} className="me-1" />
              {refreshing ? 'Đang tải…' : 'Làm mới'}
            </button>

            <button
              className="btn btn-primary"
              type="button"
              onClick={() => setOpenForm(true)}
            >
              <IconPlus size={17} className="me-1" />
              Lập phiếu mượn
            </button>
          </>
        }
      />
      <div className="page-body">
        <div className="container-xl">
          {error && (
            <div className="form-error mb-3" role="alert">
              {error}
            </div>
          )}

          {pendingCount > 0 && (
            <div
              className="form-success mb-3"
              role="status"
              aria-live="polite"
            >
              Có <strong>{pendingCount}</strong> yêu cầu đặt mượn đang chờ duyệt.
              Màn hình tự cập nhật mỗi 15 giây.
            </div>
          )}

          <div className="pill-tabs mb-4">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`pill-tab ${
                  tab === item.key ? 'active' : ''
                }`}
                onClick={() => setTab(item.key)}
              >
                {item.label}

                {item.key === 'pending' && pendingCount > 0 && (
                  <span className="tab-count">
                    {pendingCount}
                  </span>
                )}

                {item.key === 'unpaid' && unpaidCount > 0 && (
                  <span className="tab-count">
                    {unpaidCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="card">
            <div className="table-responsive">
              <table className="table table-vcenter card-table">
                <thead>
                  <tr>
                    <th>Bạn đọc</th>
                    <th>Sách</th>
                    <th>Ngày đặt / mượn</th>
                    <th>Hạn trả</th>
                    <th>Ngày trả</th>
                    <th>Trạng thái</th>
                    <th>Tiền phạt</th>
                    <th className="w-1">Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {list.map((borrow) => (
                    <tr key={borrow._id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="avatar avatar-sm">
                            {borrow.userName?.charAt(0) || '?'}
                          </span>

                          <span className="fw-bold">
                            {borrow.userName || 'Chưa có tên'}
                          </span>
                        </div>
                      </td>

                      <td className="text-secondary">
                        {borrow.bookTitle || '—'}
                      </td>

                      <td className="text-secondary">
                        {borrow.borrowDate || borrow.requestDate || '—'}
                      </td>

                      <td
                        className={
                          borrow.status === 'overdue'
                            ? 'fw-bold'
                            : 'text-secondary'
                        }
                        style={
                          borrow.status === 'overdue'
                            ? { color: 'var(--coral)' }
                            : undefined
                        }
                      >
                        {borrow.dueDate || '—'}
                      </td>

                      <td className="text-secondary">
                        {borrow.returnDate || '—'}
                      </td>

                      <td>
                        <StatusBadge
                          value={borrow.status}
                          map={BORROW_STATUS}
                        />
                      </td>

                      <td>
                        <FineCell borrow={borrow} />
                      </td>

                      <td>
                        <div className="d-flex gap-1 flex-wrap">
                          {borrow.status === 'pending' && (
                            <>
                              <button
                                className="btn btn-sm btn-primary text-nowrap"
                                type="button"
                                disabled={
                                  processingRequest === borrow._id
                                }
                                onClick={() => handleApprove(borrow)}
                              >
                                {processingRequest === borrow._id
                                  ? 'Đang xử lý…'
                                  : 'Duyệt'}
                              </button>

                              <button
                                className="btn btn-sm btn-outline text-nowrap"
                                type="button"
                                disabled={
                                  processingRequest === borrow._id
                                }
                                onClick={() => handleReject(borrow)}
                              >
                                Từ chối
                              </button>
                            </>
                          )}

                          {(borrow.status === 'borrowed' ||
                            borrow.status === 'overdue') && (
                            <button
                              className="btn btn-sm btn-outline text-nowrap"
                              type="button"
                              onClick={() => setReturning(borrow)}
                            >
                              Nhận trả
                            </button>
                          )}

                          {hasUnpaidFine(borrow) && (
                            <button
                              className="btn btn-sm btn-primary text-nowrap"
                              type="button"
                              disabled={collecting === borrow._id}
                              onClick={() => handleCollectFine(borrow)}
                            >
                              <IconCash size={15} className="me-1" />

                              {collecting === borrow._id
                                ? 'Đang xử lý…'
                                : 'Thu tiền phạt'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {!loading && list.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="text-center text-secondary py-5"
                      >
                        Không có phiếu nào
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td
                        colSpan={8}
                        className="text-center text-secondary py-5"
                      >
                        Đang tải phiếu mượn…
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <BorrowFormModal
        open={openForm}
        onClose={() => setOpenForm(false)}
        onCreated={handleCreated}
      />

      {returning && (
        <ReturnModal
          borrow={returning}
          onClose={() => setReturning(null)}
          onDone={handleUpdated}
        />
      )}
    </>
  );
}
