// Người phụ trách: Người 3 (Đánh giá sách)
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import reviewApi from '../../api/reviewApi';

const InteractiveStars = ({ value, onChange }) => (
  <select
    className="form-select"
    value={value}
    onChange={(event) => onChange(Number(event.target.value))}
    aria-label="Số sao đánh giá"
  >
    {[5, 4, 3, 2, 1].map((star) => (
      <option key={star} value={star}>
        {star} sao
      </option>
    ))}
  </select>
);

const StaticStars = ({ value }) => {
  const filled = Math.min(5, Math.max(0, Math.round(value || 0)));
  return (
    <span className="text-warning" aria-label={`${value} trên 5 sao`}>
      {'★'.repeat(filled)}
      <span className="opacity-25">{'★'.repeat(5 - filled)}</span>
    </span>
  );
};

const getReviewUserId = (review) =>
  String(review?.userId?._id || review?.userId || '');

export default function ReviewSection({ bookId, onReviewAdded }) {
  const { user } = useAuth();
  const canWrite = user?.role === 'member';
  const currentUserId = String(user?._id || user?.id || '');

  const [reviewLoad, setReviewLoad] = useState({
    key: '',
    reviews: [],
    error: '',
    loading: true,
  });

  const [ratingFilter, setRatingFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [reloadKey, setReloadKey] = useState(0);

  const [formState, setFormState] = useState({
    bookId: null,
    rating: 5,
    comment: '',
    editingReviewId: null,
    submitError: '',
    submitSuccess: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const requestKey = `${bookId || ''}|${ratingFilter}|${sortBy}|${reloadKey}`;
  const isCurrentBookForm = formState.bookId === bookId;
  const rating = isCurrentBookForm ? formState.rating : 5;
  const comment = isCurrentBookForm ? formState.comment : '';
  const editingReviewId = isCurrentBookForm ? formState.editingReviewId : null;
  const submitError = isCurrentBookForm ? formState.submitError : '';
  const submitSuccess = isCurrentBookForm ? formState.submitSuccess : '';

  const updateForm = (patch) => {
    setFormState((prev) => {
      const base = prev.bookId === bookId
        ? prev
        : {
            bookId,
            rating: 5,
            comment: '',
            editingReviewId: null,
            submitError: '',
            submitSuccess: '',
          };
      return { ...base, ...patch };
    });
  };

  useEffect(() => {
    if (!bookId) return undefined;
    let active = true;
    const params = { sort: sortBy };
    if (ratingFilter) params.rating = ratingFilter;

    reviewApi
      .getByBookId(bookId, params)
      .then((data) => {
        if (!active) return;
        setReviewLoad({
          key: requestKey,
          reviews: Array.isArray(data) ? data : [],
          error: '',
          loading: false,
        });
      })
      .catch((err) => {
        if (!active) return;
        setReviewLoad({
          key: requestKey,
          reviews: [],
          error: err.message || 'Không thể tải đánh giá',
          loading: false,
        });
      });

    return () => {
      active = false;
    };
  }, [bookId, ratingFilter, sortBy, requestKey]);

  const loading = Boolean(bookId) && (reviewLoad.key !== requestKey || reviewLoad.loading);
  const reviews = reviewLoad.key === requestKey ? reviewLoad.reviews : [];
  const error = reviewLoad.key === requestKey ? reviewLoad.error : '';

  const myReview = canWrite
    ? reviews.find((r) => getReviewUserId(r) === currentUserId)
    : null;

  const averageRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
    : null;

  const handleStartEdit = (review) => {
    updateForm({
      editingReviewId: review._id,
      rating: Number(review.rating) || 5,
      comment: review.comment || '',
      submitError: '',
      submitSuccess: '',
    });
  };

  const handleCancelEdit = () => {
    updateForm({
      editingReviewId: null,
      rating: 5,
      comment: '',
      submitError: '',
    });
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!comment.trim()) {
      updateForm({ submitError: 'Vui lòng nhập cảm nhận của bạn về cuốn sách.' });
      return;
    }

    setSubmitting(true);
    updateForm({ submitError: '', submitSuccess: '' });

    try {
      if (editingReviewId) {
        await reviewApi.update(editingReviewId, {
          rating,
          comment: comment.trim(),
        });
        updateForm({
          rating: 5,
          comment: '',
          editingReviewId: null,
          submitSuccess: 'Đã cập nhật đánh giá của bạn!',
        });
      } else {
        await reviewApi.create({
          bookId,
          rating,
          comment: comment.trim(),
        });
        updateForm({
          rating: 5,
          comment: '',
          editingReviewId: null,
          submitSuccess: 'Cảm ơn bạn đã gửi đánh giá!',
        });
      }
      setReloadKey((k) => k + 1);
      onReviewAdded?.();
    } catch (err) {
      updateForm({ submitError: err.message || 'Không thể gửi đánh giá' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (window.confirm('Bạn có chắc muốn xóa đánh giá này?')) {
      try {
        await reviewApi.delete(reviewId);
        if (editingReviewId === reviewId) {
          handleCancelEdit();
        }
        setReloadKey((k) => k + 1);
        onReviewAdded?.();
      } catch (err) {
        alert(err.message || 'Lỗi khi xóa đánh giá');
      }
    }
  };

  return (
    <section>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div className="d-flex align-items-center gap-2">
          <h2 className="mb-0">
            Cảm nhận của bạn đọc <span className="text-secondary">({reviews.length})</span>
          </h2>
          {averageRating && (
            <span className="badge text-bg-light border">
              <span className="text-warning me-1">★</span>
              {averageRating} / 5
            </span>
          )}
        </div>

        <div className="d-flex flex-wrap gap-2">
          <select
            className="form-select form-select-sm w-auto"
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            aria-label="Lọc theo số sao"
          >
            <option value="">Tất cả số sao</option>
            {[5, 4, 3, 2, 1].map((star) => (
              <option key={star} value={star}>
                {star} sao
              </option>
            ))}
          </select>

          <select
            className="form-select form-select-sm w-auto"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sắp xếp đánh giá"
          >
            <option value="newest">Mới nhất</option>
            <option value="highest">Đánh giá cao nhất</option>
            <option value="lowest">Đánh giá thấp nhất</option>
          </select>
        </div>
      </div>

      <div className="row g-4">
        {canWrite && (
          <div className="col-lg-5">
            <div className="card">
              <form onSubmit={handleSubmit}>
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="fw-bold">
                      {editingReviewId ? 'Chỉnh sửa đánh giá của bạn' : 'Viết cảm nhận của bạn'}
                    </div>
                    {editingReviewId && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={handleCancelEdit}
                      >
                        Hủy sửa
                      </button>
                    )}
                  </div>
                  <div className="text-secondary small mb-3">
                    (Chỉ áp dụng khi bạn đã từng mượn cuốn sách này)
                  </div>

                  {!editingReviewId && myReview && (
                    <div className="alert alert-info py-2 small d-flex justify-content-between align-items-center gap-2 mb-3">
                      <span>Bạn đã đánh giá cuốn sách này ({myReview.rating} sao).</span>
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm text-nowrap"
                        onClick={() => handleStartEdit(myReview)}
                      >
                        Sửa đánh giá
                      </button>
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label">Đánh giá</label>
                    <InteractiveStars
                      value={rating}
                      onChange={(val) => updateForm({ rating: val })}
                    />
                  </div>

                  {submitError && (
                    <div className="alert alert-danger py-2 small mb-3">{submitError}</div>
                  )}
                  {submitSuccess && (
                    <div className="alert alert-success py-2 small mb-3">{submitSuccess}</div>
                  )}

                  <textarea
                    className="form-control mb-3"
                    rows={4}
                    placeholder="Chia sẻ nhận xét hoặc trải nghiệm của bạn về cuốn sách này…"
                    value={comment}
                    onChange={(e) => updateForm({ comment: e.target.value })}
                    required
                  />
                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-primary flex-fill"
                      type="submit"
                      disabled={submitting}
                    >
                      {submitting
                        ? 'Đang lưu…'
                        : editingReviewId
                          ? 'Cập nhật đánh giá'
                          : 'Gửi đánh giá'}
                    </button>
                    {editingReviewId && (
                      <button
                        className="btn btn-secondary"
                        type="button"
                        onClick={handleCancelEdit}
                      >
                        Hủy
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className={`${canWrite ? 'col-lg-7' : 'col-12'} d-flex flex-column gap-3`}>
          {loading ? (
            <div className="text-secondary py-3">Đang tải các đánh giá…</div>
          ) : error ? (
            <div className="alert alert-danger">{error}</div>
          ) : reviews.length === 0 ? (
            <div className="card">
              <div className="card-body text-center text-secondary py-4">
                {ratingFilter
                  ? `Chưa có đánh giá ${ratingFilter} sao nào cho cuốn sách này.`
                  : 'Chưa có cảm nhận nào cho cuốn sách này. Hãy là người đầu tiên chia sẻ cảm nhận!'}
              </div>
            </div>
          ) : (
            reviews.map((r) => {
              const isOwner = Boolean(currentUserId && getReviewUserId(r) === currentUserId);
              const canDelete =
                Boolean(user) &&
                (user.role === 'admin' || user.role === 'librarian' || isOwner);

              const dateStr = r.createdAt
                ? new Date(r.createdAt).toLocaleDateString('vi-VN', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                : '';

              return (
                <div
                  key={r._id}
                  className={`card ${editingReviewId === r._id ? 'border-primary' : ''}`}
                >
                  <div className="card-body">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <div>
                        <div className="fw-bold">{r.userName || 'Bạn đọc'}</div>
                        <div className="small text-secondary">{dateStr}</div>
                      </div>
                      <span className="ms-auto">
                        <StaticStars value={r.rating} />
                      </span>
                      {canWrite && isOwner && (
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm ms-2"
                          title="Sửa đánh giá"
                          onClick={() => handleStartEdit(r)}
                        >
                          Sửa
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          title="Xóa đánh giá"
                          onClick={() => handleDeleteReview(r._id)}
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                    <p className="mb-0 text-secondary" style={{ whiteSpace: 'pre-line' }}>
                      {r.comment}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
