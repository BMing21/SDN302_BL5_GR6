// Huy hiệu trạng thái: <StatusBadge value="overdue" map={BORROW_STATUS} />
// map có dạng { key: { label, color } } — color: lime | coral | sky | lilac | amber | mint | muted
export default function StatusBadge({ value, map }) {
  const item = map[value] || { label: value, color: 'muted' };
  const colorClass = {
    lime: 'bg-primary',
    mint: 'bg-success',
    coral: 'bg-danger',
    amber: 'bg-warning text-dark',
    sky: 'bg-info text-dark',
    lilac: 'bg-secondary',
    muted: 'bg-secondary',
  }[item.color] || 'bg-secondary';

  return <span className={`badge ${colorClass}`}>{item.label}</span>;
}
