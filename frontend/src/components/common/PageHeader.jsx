// Tiêu đề trang: <PageHeader title="Kho sách" subtitle="6 đầu sách" actions={<button/>} />
export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="container-xl py-3 d-print-none">
      <div className="d-flex flex-wrap align-items-center gap-3">
        <div className="me-auto">
          <h1 className="h3 mb-1">{title}</h1>
          {subtitle && <div className="text-muted">{subtitle}</div>}
        </div>
        {actions && <div className="d-flex gap-2">{actions}</div>}
      </div>
    </div>
  );
}
