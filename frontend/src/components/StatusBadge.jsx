const STATUS_LABELS = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
};

export default function StatusBadge({ status }) {
  const normalized = STATUS_LABELS[status] || status;
  return <span className={`status-badge status-${normalized.toLowerCase()}`}>{normalized}</span>;
}
