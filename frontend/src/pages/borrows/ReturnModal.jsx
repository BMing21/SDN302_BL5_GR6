
import { useState } from 'react';
import Modal from '../../components/common/Modal';
import BookCover from '../../components/common/BookCover';
import borrowApi from '../../api/borrowApi';
import { FINE_PER_DAY } from '../../constants/sampleData';

const localToday = () => {
    const date = new Date();
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10);
};

const daysBetween = (from, to) => {
    if (!from || !to) return 0;
    return Math.max(
        0,
        Math.round((Date.parse(to) - Date.parse(from)) / 86400000)
    );
};

const money = (amount) =>
    `${Number(amount || 0).toLocaleString('vi-VN')}đ`;

export default function ReturnModal({ borrow, onClose, onDone }) {
    const [returned, setReturned] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const record = returned || borrow;

    const lateDays = record.status === 'returned'
        ? daysBetween(record.dueDate, record.returnDate)
        : daysBetween(record.dueDate, localToday());

    const fine = record.status === 'returned'
        ? Number(record.fine || 0)
        : lateDays * FINE_PER_DAY;

    const hasUnpaidFine =
        record.status === 'returned' &&
        fine > 0 &&
        !record.finePaid;

    const finish = async (paidNow = false) => {
        setSaving(true);
        setError('');

        try {
            let updated = returned;

            if (!updated) {
                const response = await borrowApi.returnBook(record._id);

                updated = response.borrow || response.data?.borrow;

                if (!updated) {
                    throw new Error('Dữ liệu trả sách từ máy chủ không hợp lệ');
                }

                setReturned(updated);
                onDone(updated);
            }

            if (paidNow && updated.fine > 0 && !updated.finePaid) {
                const payment = await borrowApi.payFine(
                    updated._id,
                    { paymentMethod }
                );

                const paymentData = payment.data || payment;

                updated = {
                    ...updated,
                    finePaid: paymentData.finePaid,
                    finePaidAt: paymentData.finePaidAt,
                    finePaidBy: paymentData.finePaidBy,
                    paymentMethod: paymentData.paymentMethod,
                };

                onDone(updated);
            }

            onClose();
        } catch (err) {
            setError(err.message || 'Không thể xử lý yêu cầu');
        } finally {
            setSaving(false);
        }
    };

    const rows = [
        ['Bạn đọc', record.userName],
        ['Ngày mượn', record.borrowDate || '—'],
        ['Hạn trả', record.dueDate || '—'],
        ['Ngày trả', record.returnDate || `${localToday()} (hôm nay)`],
    ];

    return (
        <Modal
            open
            onClose={onClose}
            title="Nhận trả sách"
            width={500}
            footer={
                hasUnpaidFine ? (
                    <>
                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => finish(false)}
                            disabled={saving}
                        >
                            Nhận trả, để nợ
                        </button>

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => finish(true)}
                            disabled={saving}
                        >
                            {saving ? 'Đang xử lý…' : 'Nhận trả và thu tiền'}
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Hủy
                        </button>

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => finish(false)}
                            disabled={saving}
                        >
                            {saving ? 'Đang xử lý…' : 'Xác nhận nhận trả'}
                        </button>
                    </>
                )
            }
        >
            {error && (
                <div className="form-error mb-3">{error}</div>
            )}

            <div className="d-flex gap-3 mb-4">
                <BookCover
                    book={{ title: record.bookTitle, color: '#d8ff5c' }}
                    size="sm"
                />

                <div className="flex-fill">
                    <div className="fw-bold fs-3 mb-2">
                        {record.bookTitle}
                    </div>

                    {rows.map(([label, value]) => (
                        <div
                            key={label}
                            className="d-flex justify-content-between small py-1"
                        >
                            <span className="text-secondary">{label}</span>
                            <span>{value}</span>
                        </div>
                    ))}
                </div>
            </div>

            {fine > 0 ? (
                <div className="fine-box">
                    <div className="d-flex justify-content-between align-items-end">
                        <div>
                            <div className="small fw-bold">
                                Trả trễ {lateDays} ngày
                            </div>

                            <div className="small opacity-75">
                                {lateDays} ngày × {money(FINE_PER_DAY)}
                            </div>
                        </div>

                        <div className="fine-amount">
                            {money(fine)}
                        </div>
                    </div>

                    {hasUnpaidFine && (
                        <div className="mt-3">
                            <label className="form-label">
                                Phương thức thanh toán
                            </label>

                            <select
                                className="form-select"
                                value={paymentMethod}
                                onChange={(event) =>
                                    setPaymentMethod(event.target.value)
                                }
                            >
                                <option value="cash">Tiền mặt</option>
                                <option value="bank_transfer">
                                    Chuyển khoản
                                </option>
                                <option value="e_wallet">
                                    Ví điện tử
                                </option>
                            </select>
                        </div>
                    )}

                    <div className="small mt-2 opacity-75">
                        {record.finePaid
                            ? 'Khoản tiền phạt đã được thanh toán.'
                            : returned
                                ? 'Sách đã được nhận trả. Độc giả có thể nộp tiền phạt sau.'
                                : 'Có thể nhận trả sách trước và thu tiền phạt sau.'}
                    </div>
                </div>
            ) : (
                <div className="form-success">
                    Trả đúng hạn, không có tiền phạt.
                </div>
            )}
        </Modal>
    );
}
