import TaskItem from './TaskItem.jsx';

// Renders whatever the server returned (already filtered and sorted).
export default function TaskList({ tasks, onUpdate, onDelete, filtered }) {
  return (
    <ul className="tasks">
      {tasks.length === 0 && (
        <li className="muted empty">
          {filtered ? 'No tasks match your search or filters.' : 'No tasks yet. Add your first one above.'}
        </li>
      )}
      {tasks.map((t) => (
        <TaskItem key={t._id} task={t} onUpdate={onUpdate} onDelete={onDelete} />
      ))}
    </ul>
  );
}
