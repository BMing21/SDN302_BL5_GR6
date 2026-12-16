import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container min-vh-100 d-flex align-items-center justify-content-center text-center">
      <div className="card"><div className="card-body p-5">
        <h1 className="display-1">404</h1>
        <p className="mb-4">Không tìm thấy trang bạn cần.</p>
        <Link to="/" className="btn btn-primary">Về trang chủ</Link>
      </div>
      </div>
    </div>
  );
}
