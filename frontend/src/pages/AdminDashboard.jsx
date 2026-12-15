import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import IssueList from '../components/IssueList';
import { useAuth } from '../context/AuthContext';

const STATUS_FILTERS = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [counts, setCounts] = useState({ total: 0, OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');

  const fetchIssues = useCallback(async (filter = statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const [filteredRes, allRes] = await Promise.all([
        api.getIssues(filter),
        filter === 'ALL' ? Promise.resolve(null) : api.getIssues('ALL'),
      ]);

      setIssues(filteredRes.issues);
      const sourceForCounts = allRes ? allRes.issues : filteredRes.issues;
      setCounts({
        total: sourceForCounts.length,
        OPEN: sourceForCounts.filter((i) => i.status === 'OPEN').length,
        IN_PROGRESS: sourceForCounts.filter((i) => i.status === 'IN_PROGRESS').length,
        RESOLVED: sourceForCounts.filter((i) => i.status === 'RESOLVED').length,
      });
    } catch (err) {
      setError(err.message || 'Failed to load issues.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchIssues(statusFilter);
  }, [fetchIssues, statusFilter]);

  async function handleUpdateStatus(issueId, nextStatus) {
    setError('');
    setBanner('');
    setUpdatingId(issueId);

    try {
      const res = await api.updateIssueStatus(issueId, nextStatus);
      setBanner(`Issue "${res.issue.title}" updated to ${res.issue.status}.`);
      await fetchIssues(statusFilter);
    } catch (err) {
      setError(err.message || 'Failed to update issue status.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="container dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="muted">
            Signed in as <strong>{user?.name}</strong>. Enforced lifecycle:{' '}
            <code>OPEN → IN_PROGRESS → RESOLVED</code>
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => fetchIssues(statusFilter)}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <section className="stats-grid">
        <div className="card stat-card">
          <span className="stat-label">All Reported Issues</span>
          <strong className="stat-value">{counts.total}</strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Open</span>
          <strong className="stat-value text-open">{counts.OPEN}</strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">In Progress</span>
          <strong className="stat-value text-progress">{counts.IN_PROGRESS}</strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Resolved</span>
          <strong className="stat-value text-resolved">{counts.RESOLVED}</strong>
        </div>
      </section>

      <div className="list-toolbar">
        <h2>All Reported Issues</h2>
        <div className="filter-tabs" role="tablist" aria-label="Filter all issues by status">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              className={`filter-tab ${statusFilter === filter ? 'active' : ''}`}
              onClick={() => setStatusFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {banner && <div className="alert alert-success">{banner}</div>}

      <IssueList
        issues={issues}
        loading={loading}
        isAdmin={true}
        updatingId={updatingId}
        onUpdateStatus={handleUpdateStatus}
        emptyMessage="No reported issues found for this status filter."
      />
    </main>
  );
}
