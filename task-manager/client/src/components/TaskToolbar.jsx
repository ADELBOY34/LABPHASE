const STATUS_TABS = [
  ['', 'All', 'total'],
  ['todo', 'To do', 'todo'],
  ['in-progress', 'In progress', 'in-progress'],
  ['done', 'Completed', 'done'],
];

export const SORT_OPTIONS = [
  ['deadline:asc', 'Deadline: soonest first'],
  ['deadline:desc', 'Deadline: latest first'],
  ['priority:desc', 'Priority: high to low'],
  ['priority:asc', 'Priority: low to high'],
  ['createdAt:desc', 'Newest first'],
  ['createdAt:asc', 'Oldest first'],
  ['title:asc', 'Title: A to Z'],
  ['title:desc', 'Title: Z to A'],
];

// Controlled filter / search / sort bar. The parent owns the state and
// asks the server for the matching tasks.
export default function TaskToolbar({ filters, onChange, counts, onClear, active }) {
  const set = (patch) => onChange({ ...filters, ...patch });

  return (
    <div className="toolbar">
      <input
        type="search"
        className="search"
        placeholder="Search title or description…"
        value={filters.search}
        onChange={(e) => set({ search: e.target.value })}
        aria-label="Search tasks"
      />

      <div className="filters">
        {STATUS_TABS.map(([value, label, key]) => (
          <button
            key={label}
            className={`tab ${filters.status === value ? 'active' : ''}`}
            onClick={() => set({ status: value })}
          >
            {label}
            {counts && <span className="count">{counts[key]}</span>}
          </button>
        ))}
      </div>

      <div className="row selects">
        <label>
          Priority
          <select value={filters.priority} onChange={(e) => set({ priority: e.target.value })}>
            <option value="">Any</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>
        <label>
          Sort by
          <select value={filters.sort} onChange={(e) => set({ sort: e.target.value })}>
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>

      {active && (
        <button className="link clear" onClick={onClear}>Clear search and filters</button>
      )}
    </div>
  );
}
