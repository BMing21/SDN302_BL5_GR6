// Thẻ số liệu: <StatCard label="Đầu sách" value={120} hint="+5 tuần này" highlight />
export default function StatCard({ label, value, hint, highlight = false }) {
  return (
    <div className="card h-100">
      <div className="card-body">
        <div className="text-muted">{label}</div>
        <div className={`fs-2 fw-bold ${highlight ? 'text-primary' : ''}`}>{value}</div>
        {hint && <div className="small text-muted">{hint}</div>}
      </div>
    </div>
  );
}
