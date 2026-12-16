// Tiêu đề trang: <PageHeader title="Kho sách" subtitle="6 đầu sách" actions={<button/>} />
export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="container-xl app-page-head d-print-none">
      <div className="app-page-head-inner">
        <div className="me-auto">
          <h1 className="app-page-title">{title}</h1>
          {subtitle && <div className="app-page-subtitle">{subtitle}</div>}
        </div>
        {actions && <div className="app-page-actions">{actions}</div>}
      </div>
    </div>
  );
}
