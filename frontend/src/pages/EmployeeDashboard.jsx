import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import IssueForm from '../components/IssueForm';
import IssueList from '../components/IssueList';
import { useAuth } from '../context/AuthContext';

const STATUS_FILTERS = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'];

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [counts, setCounts] = useState({ total: 0, OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      setError(err.message || 'Failed to load your issues.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchIssues(statusFilter);
  }, [fetchIssues, statusFilter]);

  function handleIssueCreated() {
    if (statusFilter !== 'ALL' && statusFilter !== 'OPEN') {
      setStatusFilter('ALL');
    } else {
      fetchIssues(statusFilter);
    }
  }

  return (
    <main className="container dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Employee Dashboard</h1>
          <p className="muted">
            Welcome, <strong>{user?.name}</strong>. Raise new issues and track their lifecycle.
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
          <span className="stat-label">My Total Issues</span>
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

      <div className="employee-layout">
        <div className="employee-form-col">
          <IssueForm onIssueCreated={handleIssueCreated} />
        </div>

        <div className="employee-list-col">
          <div className="list-toolbar">
            <h2>My Reported Issues</h2>
            <div className="filter-tabs" role="tablist" aria-label="Filter my issues by status">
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

          <IssueList
            issues={issues}
            loading={loading}
            isAdmin={false}
            emptyMessage="You have not raised any issues matching this filter yet."
          />
        </div>
      </div>
    </main>
  );
}
