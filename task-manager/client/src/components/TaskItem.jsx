import { useState } from 'react';

const STATUS_LABEL = { todo: 'To do', 'in-progress': 'In progress', done: 'Done' };
const NEXT = { todo: 'in-progress', 'in-progress': 'done', done: 'todo' };

// Dates are stored at UTC midnight, so format in UTC to avoid off-by-one days.
const fmt = (d) =>
  new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

const isOverdue = (task) => {
  if (!task.deadline || task.status === 'done') return false;
  const today = new Date().toISOString().slice(0, 10);
  return task.deadline.slice(0, 10) < today;
};

export default function TaskItem({ task, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({});

  const startEdit = () => {
    setForm({
      title: task.title,
      description: task.description || '',
      deadline: task.deadline ? task.deadline.slice(0, 10) : '',
      priority: task.priority,
    });
    setError('');
    setEditing(true);
  };

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Title is required');
    const ok = await run(() =>
      onUpdate(task._id, {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        deadline: form.deadline || null, // null clears the deadline
      })
    );
    if (ok) setEditing(false);
  };

  const remove = () => run(() => onDelete(task._id));

  if (editing) {
    return (
      <li className="task editing">
        <form className="edit-form" onSubmit={save}>
          <label>
            Title
            <input name="title" value={form.title} onChange={onChange} maxLength={120} autoFocus />
          </label>
          <label>
            Description
            <textarea name="description" value={form.description} onChange={onChange} rows={3} />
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
          {error && <p className="error">{error}</p>}
          <div className="edit-actions">
            <button disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="secondary" onClick={() => setEditing(false)} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  const overdue = isOverdue(task);
  return (
    <li className="task">
      <div className="task-main">
        <strong className={task.status === 'done' ? 'done' : ''}>{task.title}</strong>
        {task.description && <p className="desc">{task.description}</p>}
        <div className="meta">
          <span className={`prio ${task.priority}`}>{task.priority}</span>
          {task.deadline ? (
            <span className={overdue ? 'overdue' : 'muted'}>
              {overdue ? 'Overdue · ' : 'Due '}
              {fmt(task.deadline)}
            </span>
          ) : (
            <span className="muted">No deadline</span>
          )}
        </div>
        {error && <p className="error">{error}</p>}
      </div>
      <div className="actions">
        {confirming ? (
          <>
            <span className="muted">Delete this task?</span>
            <button className="danger" onClick={remove} disabled={busy}>Yes, delete</button>
            <button className="link" onClick={() => setConfirming(false)} disabled={busy}>Cancel</button>
          </>
        ) : (
          <>
            <button
              className={`pill ${task.status}`}
              onClick={() => run(() => onUpdate(task._id, { status: NEXT[task.status] }))}
              disabled={busy}
              title="Click to change status"
            >
              {STATUS_LABEL[task.status]}
            </button>
            <button className="link" onClick={startEdit}>Edit</button>
            <button className="link" onClick={() => setConfirming(true)}>Delete</button>
          </>
        )}
      </div>
    </li>
  );
}
