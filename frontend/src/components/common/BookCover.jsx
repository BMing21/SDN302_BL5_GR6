// Bìa sách dạng khối chữ nhật dùng các lớp Bootstrap cơ bản.
export default function BookCover({ book, size = 'md' }) {
  const dimensions = size === 'sm'
    ? { width: 52, height: 72 }
    : size === 'lg'
      ? { width: 240, height: 360 }
      : { width: 120, height: 180 };
  return (
    <div className="card rounded-0 flex-shrink-0 mb-0" style={dimensions}>
      <div className="card-body p-2 d-flex flex-column justify-content-between overflow-hidden">
        <span className="small fw-bold text-break">{book.title}</span>
        {size !== 'sm' && book.author && <span className="small text-muted text-break">{book.author}</span>}
      </div>
    </div>
  );
}
