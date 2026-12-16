
import { useEffect, useState } from 'react';
import Modal from '../../components/common/Modal';
import Select from '../../components/common/Select';
import bookApi from '../../api/bookApi';
import borrowApi from '../../api/borrowApi';
import userApi from '../../api/userApi';
import { LIBRARY_POLICY } from '../../constants/libraryPolicy';

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  throw new Error('Máy chủ trả về danh sách không hợp lệ.');
};

const getBorrow = (response) => {
  return response?.data?.borrow
    || response?.borrow
    || response?.data
    || response;
};

const localDate = (date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

const defaultDueDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + LIBRARY_POLICY.borrowDays);
  return localDate(date);
};

export default function BorrowFormModal({ open, onClose, onCreated }) {
  const [readers, setReaders] = useState([]);
  const [books, setBooks] = useState([]);
  const [userId, setUserId] = useState('');
  const [bookId, setBookId] = useState('');
  const [minDueDate] = useState(() => localDate(new Date()));
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    if (saving) return;

    setError('');
    setUserId('');
    setBookId('');
    setDueDate(defaultDueDate());
    setNotes('');
    onClose();
  };

  useEffect(() => {
    if (!open) return;

    let active = true;

    const loadData = async () => {
      setLoading(true);
      setError('');

      try {
        const [memberResponse, bookResponse] = await Promise.all([
          userApi.getAll({ role: 'member' }),
          bookApi.getAll(),
        ]);

        if (!active) return;

        const members = getList(memberResponse);
        const inventory = getList(bookResponse);

        setReaders(members);
        setBooks(inventory);

        setUserId(members[0]?._id || '');

        const availableBook = inventory.find(
          (book) => Number(book.availableCopies) > 0
        );

        setBookId(availableBook?._id || '');
      } catch (err) {
        if (active) {
          setError(err.message || 'Không thể tải dữ liệu.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [open]);

  const submit = async () => {
    if (!userId || !bookId || !dueDate) {
      setError('Vui lòng chọn bạn đọc, sách và hạn trả.');
      return;
    }

    const selectedBook = books.find(
      (book) => book._id === bookId
    );

    if (!selectedBook || Number(selectedBook.availableCopies) < 1) {
      setError('Sách hiện không còn bản để cho mượn.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await borrowApi.borrow({
        userId,
        bookId,
        dueDate,
        notes: notes.trim(),
      });

      const borrow = getBorrow(response);

      if (!borrow?._id) {
        throw new Error('Máy chủ không trả về phiếu mượn hợp lệ.');
      }

      onCreated(borrow);
      setUserId('');
      setBookId('');
      setDueDate(defaultDueDate());
      setNotes('');
      onClose();
    } catch (err) {
      setError(err.message || 'Không thể lập phiếu mượn.');
    } finally {
      setSaving(false);
    }
  };

  const selectedReader = readers.find(
    (reader) => reader._id === userId
  );

  const availableBooks = books.filter(
    (book) => Number(book.availableCopies) > 0
  );

  return (
    <Modal
      open={open}
      onClose={close}
      title="Lập phiếu mượn"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={close}
            disabled={saving}
          >
            Hủy
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={submit}
            disabled={
              loading ||
              saving ||
              readers.length === 0 ||
              availableBooks.length === 0 ||
              !userId ||
              !bookId
            }
          >
            {saving ? 'Đang lưu…' : 'Lập phiếu'}
          </button>
        </>
      }
    >
      {error && (
        <div className="form-error mb-3" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center text-secondary py-4">
          Đang tải dữ liệu bạn đọc và sách…
        </div>
      ) : (
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label">
              Bạn đọc <span className="text-danger">*</span>
            </label>

            <Select
              value={userId}
              onChange={setUserId}
              options={readers.map((reader) => ({
                value: reader._id,
                label: `${reader.name || 'Chưa có tên'}${
                  reader.studentId ? ` · ${reader.studentId}` : ''
                }`,
              }))}
              placeholder="Chọn bạn đọc"
            />

            {readers.length === 0 && (
              <div className="small text-danger mt-1">
                Chưa có tài khoản bạn đọc nào.
              </div>
            )}
          </div>

          <div className="col-12">
            <label className="form-label">
              Sách <span className="text-danger">*</span>
            </label>

            <Select
              value={bookId}
              onChange={setBookId}
              options={books.map((book) => ({
                value: book._id,
                label: `${book.title || 'Chưa có tên sách'} ${
                  Number(book.availableCopies) > 0
                    ? `(còn ${book.availableCopies} cuốn)`
                    : '(hết sách)'
                }`,
                disabled: Number(book.availableCopies) <= 0,
              }))}
              placeholder="Chọn sách cần mượn"
            />

            {availableBooks.length === 0 && (
              <div className="small text-danger mt-1">
                Hiện không có sách nào còn bản để cho mượn.
              </div>
            )}
          </div>

          <div className="col-12">
            <label className="form-label" htmlFor="borrow-due-date">
              Hạn trả <span className="text-danger">*</span>
            </label>
            <input
              id="borrow-due-date"
              type="date"
              className="form-control"
              min={minDueDate}
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              required
            />
          </div>

          <div className="col-12">
            <label className="form-label" htmlFor="borrow-notes">Ghi chú</label>
            <input
              id="borrow-notes"
              className="form-control"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={500}
            />
          </div>

          {selectedReader && (
            <div className="col-12">
              <div className="form-success">
                <div className="fw-bold mb-1">
                  Thông tin mượn sách
                </div>

                <div className="small">
                  Bạn đọc: {selectedReader.name}
                </div>

                <div className="small">
                  Hạn trả theo ngày đã chọn.
                </div>

                <div className="small">
                  Mỗi bạn đọc được mượn tối đa {LIBRARY_POLICY.maxActiveBorrows} cuốn.
                </div>

                <div className="small">
                  Bạn đọc còn tiền phạt chưa thanh toán sẽ không được mượn sách mới.
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
