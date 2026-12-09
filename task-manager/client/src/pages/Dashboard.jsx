import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import TaskForm from '../components/TaskForm.jsx';
import TaskList from '../components/TaskList.jsx';
import TaskToolbar from '../components/TaskToolbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const DEFAULT_FILTERS = { search: '', status: '', priority: '', sort: 'deadline:asc' };

// Turn the filter state into the query string the API understands.
const toQuery = ({ search, status, priority, sort }) => {
  const [sortBy, order] = sort.split(':');
  const params = new URLSearchParams({ sortBy, order });
  if (search.trim()) params.set('search', search.trim());
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  return params.toString();
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [query, setQuery] = useState(DEFAULT_FILTERS); // debounced copy used for fetching
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  // Wait until the user stops typing before asking the server.
  useEffect(() => {
    const t = setTimeout(() => setQuery(filters), 300);
    return () => clearTimeout(t);
  }, [filters]);

  const handleError = (err) => (err.status === 401 ? logout() : setError(err.message));

  // Fetch the filtered + sorted list and the per-status counts from the API.
  const load = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const [list, stats] = await Promise.all([api(`/tasks?${toQuery(query)}`), api('/tasks/stats')]);
      if (id !== requestId.current) return; // a newer request superseded this one
      setTasks(list);
      setCounts(stats);
      setError('');
    } catch (err) {
      handleError(err);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);

  const createTask = async (data) => {
    await api('/tasks', { method: 'POST', body: data });
    await load();
  };

  // Errors are re-thrown so the task card can show them next to the task.
  const updateTask = async (id, changes) => {
    await api(`/tasks/${id}`, { method: 'PUT', body: changes });
    await load();
  };

  const deleteTask = async (id) => {
    await api(`/tasks/${id}`, { method: 'DELETE' });
    await load();
  };

  const isFiltered = Boolean(query.search.trim() || query.status || query.priority);
  const hasChanged = filters.search || filters.status || filters.priority || filters.sort !== DEFAULT_FILTERS.sort;

  return (
    <div className="dash">
      <header>
        <h1>{user.name}’s tasks</h1>
        <button className="link" onClick={logout}>Log out</button>
      </header>

      <TaskForm onCreate={createTask} />

      <TaskToolbar
        filters={filters}
        onChange={setFilters}
        counts={counts}
        active={Boolean(hasChanged)}
        onClear={() => { setFilters(DEFAULT_FILTERS); setQuery(DEFAULT_FILTERS); }}
      />

      {error && <p className="error">{error}</p>}
      {loading ? (
        <p className="muted">Loading tasks…</p>
      ) : (
        <TaskList tasks={tasks} onUpdate={updateTask} onDelete={deleteTask} filtered={isFiltered} />
      )}
    </div>
  );
}
