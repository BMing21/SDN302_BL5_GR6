import { IconChartBar } from '@tabler/icons-react';

export default function StatCard({ label, value, hint, highlight = false }) {
  return (
    <div className={`stat-card${highlight ? ' is-highlight' : ''}`}>
      <div className="stat-card-top">
        <span className="stat-card-icon"><IconChartBar size={18} stroke={1.8} /></span>
        <span className="stat-card-label">{label}</span>
      </div>
      <div className="stat-card-value">{value}</div>
      {hint && <div className="stat-card-hint">{hint}</div>}
    </div>
  );
}
