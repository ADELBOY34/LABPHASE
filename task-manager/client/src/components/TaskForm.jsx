import { useState } from 'react';

const EMPTY = { title: '', description: '', deadline: '', priority: 'medium' };

// Form for creating a new task (title, description, deadline, priority).
export default function TaskForm({ onCreate }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Title is required');
    setBusy(true);
    try {
      await onCreate({
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        deadline: form.deadline || undefined,
      });
      setForm(EMPTY);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card task-form" onSubmit={onSubmit}>
      <h2>New task</h2>
      {error && <p className="error">{error}</p>}
      <label>
        Title
        <input name="title" value={form.title} onChange={onChange} maxLength={120} placeholder="What needs doing?" />
      </label>
      <label>
        Description
        <textarea name="description" value={form.description} onChange={onChange} rows={3} placeholder="Optional details" />
      </label>
      <div className="row">
        <label>
          Deadline
          <input name="deadline" type="date" value={form.deadline} onChange={onChange} />
        </label>
        <label>
          Priority
          <select name="priority" value={form.priority} onChange={onChange}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
      </div>
      <button disabled={busy}>{busy ? 'Adding…' : 'Add task'}</button>
    </form>
  );
}
