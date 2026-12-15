import { useState } from 'react';
import { api } from '../api/client';

const CATEGORIES = [
  { value: 'IT_SUPPORT', label: 'IT Support' },
  { value: 'FACILITIES', label: 'Facilities' },
  { value: 'ACCESS', label: 'Access & Permissions' },
  { value: 'HR', label: 'HR & Operations' },
  { value: 'OTHER', label: 'Other' },
];

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

export default function IssueForm({ onIssueCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('IT_SUPPORT');
  const [priority, setPriority] = useState('MEDIUM');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }

    if (description.trim().length < 5) {
      setError('Description must be at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.createIssue({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
      });
      setTitle('');
      setDescription('');
      setCategory('IT_SUPPORT');
      setPriority('MEDIUM');
      setSuccess('Issue submitted with status OPEN.');
      onIssueCreated?.(data.issue);
    } catch (err) {
      setError(err.message || 'Failed to create issue.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2>Raise a New Issue</h2>
        <span className="muted-sm">New issues always start in OPEN state</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit} className="form-stack">
        <div className="form-group">
          <label htmlFor="issue-title">Issue Title *</label>
          <input
            id="issue-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Unable to connect to corporate VPN"
            maxLength={150}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="issue-category">Category</label>
            <select
              id="issue-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="issue-priority">Priority</label>
            <select
              id="issue-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="issue-description">Description *</label>
          <textarea
            id="issue-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the problem, location, or steps to reproduce..."
            maxLength={2000}
            required
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Issue'}
          </button>
        </div>
      </form>
    </section>
  );
}
