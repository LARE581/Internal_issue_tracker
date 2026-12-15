import StatusBadge from './StatusBadge';

const NEXT_STATUS_ACTION = {
  OPEN: {
    nextStatus: 'IN_PROGRESS',
    label: 'Start Progress (→ IN_PROGRESS)',
    buttonClass: 'btn btn-warning btn-sm',
  },
  IN_PROGRESS: {
    nextStatus: 'RESOLVED',
    label: 'Mark Resolved (→ RESOLVED)',
    buttonClass: 'btn btn-success btn-sm',
  },
  RESOLVED: null,
};

const LIFECYCLE_STEPS = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];

function formatDate(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleString();
}

export default function IssueList({
  issues,
  loading,
  isAdmin = false,
  updatingId = null,
  onUpdateStatus,
  emptyMessage = 'No issues found.',
}) {
  if (loading) {
    return (
      <div className="card">
        <p className="muted">Loading issues from database...</p>
      </div>
    );
  }

  if (!issues.length) {
    return (
      <div className="card empty-state">
        <p className="muted">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="issue-list">
      {issues.map((issue) => {
        const currentStepIndex = LIFECYCLE_STEPS.indexOf(issue.status);
        const action = NEXT_STATUS_ACTION[issue.status];
        const isUpdating = updatingId === issue.id;

        return (
          <article key={issue.id} className="card issue-card">
            <div className="issue-card-top">
              <div>
                <h3 className="issue-title">{issue.title}</h3>
                <div className="issue-meta">
                  <span className="meta-chip">{issue.category}</span>
                  <span className={`meta-chip priority-${issue.priority?.toLowerCase()}`}>
                    Priority: {issue.priority}
                  </span>
                  <span className="muted-sm">Created: {formatDate(issue.createdAt)}</span>
                  {isAdmin && issue.createdBy && (
                    <span className="muted-sm">
                      Reported by: <strong>{issue.createdBy.name}</strong> ({issue.createdBy.email})
                    </span>
                  )}
                </div>
              </div>
              <StatusBadge status={issue.status} />
            </div>

            <p className="issue-description">{issue.description}</p>

            <div className="lifecycle-bar" aria-label="Issue status lifecycle">
              {LIFECYCLE_STEPS.map((step, idx) => {
                const stateClass =
                  idx < currentStepIndex
                    ? 'step-done'
                    : idx === currentStepIndex
                      ? 'step-active'
                      : 'step-pending';
                return (
                  <div key={step} className={`lifecycle-step ${stateClass}`}>
                    <span className="step-dot" />
                    <span className="step-label">{step}</span>
                  </div>
                );
              })}
            </div>

            <div className="issue-card-footer">
              <div className="history-summary">
                <span className="muted-sm">
                  Last updated: {formatDate(issue.updatedAt)}
                </span>
                {issue.statusHistory?.length > 0 && (
                  <details className="history-details">
                    <summary>Status History ({issue.statusHistory.length})</summary>
                    <ul className="history-list">
                      {issue.statusHistory.map((entry, index) => (
                        <li key={`${issue.id}-hist-${index}`}>
                          <strong>{entry.status}</strong> — {formatDate(entry.changedAt)}
                          {entry.changedBy?.name ? ` by ${entry.changedBy.name}` : ''}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>

              {isAdmin && (
                <div className="admin-actions">
                  {action ? (
                    <button
                      type="button"
                      className={action.buttonClass}
                      disabled={isUpdating}
                      onClick={() => onUpdateStatus(issue.id, action.nextStatus)}
                    >
                      {isUpdating ? 'Updating...' : action.label}
                    </button>
                  ) : (
                    <span className="completed-pill">Lifecycle Complete</span>
                  )}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
