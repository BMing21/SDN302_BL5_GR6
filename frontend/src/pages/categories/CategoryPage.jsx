// Người phụ trách: Người 3 (Danh mục sách)
import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import categoryApi from '../../api/categoryApi';

export default function CategoryPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [search, setSearch] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async (keyword = search) => {
    try {
      setLoading(true);
      setError('');
      const params = keyword.trim() ? { search: keyword.trim() } : undefined;
      const data = await categoryApi.getAll(params);
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách danh mục');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCategories(search);
    }, 200);
    return () => clearTimeout(timer);
  }, [search]);

  const resetForm = () => {
    setName('');
    setDescription('');
    setEditingId(null);
    setActionError('');
  };

  const handleStartEdit = (cat) => {
    setEditingId(cat._id);
    setName(cat.name);
    setDescription(cat.description || '');
    setActionError('');
    setActionSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setActionError('Vui lòng nhập tên danh mục');
      return;
    }

    setSubmitting(true);
    setActionError('');
    setActionSuccess('');

    try {
      if (editingId) {
        await categoryApi.update(editingId, {
          name: name.trim(),
          description: description.trim(),
        });
        setActionSuccess('Đã cập nhật danh mục thành công.');
      } else {
        await categoryApi.create({
          name: name.trim(),
          description: description.trim(),
        });
        setActionSuccess('Đã thêm danh mục mới thành công.');
      }
      resetForm();
      await fetchCategories(search);
    } catch (err) {
      setActionError(err.message || 'Đã xảy ra lỗi khi lưu danh mục');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa danh mục "${cat.name}"?`)) {
      setActionError('');
      setActionSuccess('');
      try {
        await categoryApi.delete(cat._id);
        if (editingId === cat._id) resetForm();
        setActionSuccess(`Đã xóa danh mục "${cat.name}".`);
        await fetchCategories(search);
      } catch (err) {
        setActionError(err.message || 'Không thể xóa danh mục này');
      }
    }
  };

  return (
    <>
      <PageHeader
        title="Danh mục sách"
        subtitle={`${categories.length} danh mục`}
      />
      <div className="py-3">
        <div className="container-xl">
          {actionError && (
            <div className="alert alert-danger mb-4" role="alert">
              {actionError}
            </div>
          )}
          {actionSuccess && (
            <div className="alert alert-success mb-4" role="status">
              {actionSuccess}
            </div>
          )}

          <div className="row g-4">
            <div className="col-lg-4">
              <div className="card">
                <form onSubmit={handleSubmit}>
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h2 className="h5 mb-0">
                        {editingId ? 'Sửa danh mục' : 'Thêm danh mục mới'}
                      </h2>
                      {editingId && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={resetForm}
                        >
                          Hủy sửa
                        </button>
                      )}
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Tên danh mục</label>
                      <input
                        className="form-control"
                        placeholder="Ví dụ: Công nghệ thông tin"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Mô tả</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        placeholder="Mô tả tóm tắt về loại sách này"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                    </div>
                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-primary flex-fill"
                        type="submit"
                        disabled={submitting}
                      >
                        {submitting ? 'Đang lưu…' : editingId ? 'Cập nhật' : 'Thêm danh mục'}
                      </button>
                      {editingId && (
                        <button
                          className="btn btn-secondary"
                          type="button"
                          onClick={resetForm}
                        >
                          Hủy
                        </button>
                      )}
                    </div>
                  </div>
                </form>
              </div>
            </div>

            <div className="col-lg-8">
              <div className="input-group mb-3">
                <input
                  type="search"
                  className="form-control"
                  placeholder="Tìm kiếm danh mục theo tên hoặc mô tả…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Tìm kiếm danh mục"
                />
                {search && (
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    onClick={() => setSearch('')}
                  >
                    Xóa lọc
                  </button>
                )}
              </div>

              {loading ? (
                <div className="text-center py-5 text-secondary">Đang tải danh mục…</div>
              ) : error ? (
                <div className="alert alert-danger">{error}</div>
              ) : categories.length === 0 ? (
                <div className="card">
                  <div className="card-body text-center py-5 text-muted">
                    {search.trim()
                      ? `Không tìm thấy danh mục nào khớp với "${search.trim()}".`
                      : 'Chưa có danh mục nào. Hãy tạo danh mục đầu tiên ở bên trái!'}
                  </div>
                </div>
              ) : (
                <div className="card">
                  <div className="table-responsive">
                    <table className="table table-striped table-hover mb-0">
                      <thead>
                        <tr>
                          <th>Danh mục</th>
                          <th>Mô tả</th>
                          <th>Số đầu sách</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categories.map((category) => (
                          <tr
                            key={category._id}
                            className={editingId === category._id ? 'table-active' : ''}
                          >
                            <td className="fw-bold">{category.name}</td>
                            <td>{category.description || 'Không có mô tả'}</td>
                            <td>{category.bookCount || 0}</td>
                            <td className="text-nowrap">
                              <button
                                className="btn btn-sm btn-outline-primary me-1"
                                type="button"
                                onClick={() => handleStartEdit(category)}
                              >
                                Sửa
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger"
                                type="button"
                                onClick={() => handleDelete(category)}
                              >
                                Xóa
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
