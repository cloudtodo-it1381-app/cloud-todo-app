// One task row: complete toggle, details, edit and delete actions.
export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const overdue = task.dueDate && !task.completed && new Date(task.dueDate) < new Date(new Date().toDateString());

  function formatDate(d) {
    return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  return (
    <li className={`task-item ${task.completed ? 'completed' : ''}`}>
      <label className="task-check">
        <input type="checkbox" checked={task.completed} onChange={onToggle} aria-label="Mark complete" />
      </label>
      <div className="task-body">
        <div className="task-title-row">
          <span className="task-title">{task.title}</span>
          <span className={`badge priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
          {task.dueDate && (
            <span className={`badge ${overdue ? 'badge-overdue' : 'badge-date'}`}>
              {overdue ? 'Overdue: ' : 'Due: '}{formatDate(task.dueDate)}
            </span>
          )}
        </div>
        {task.description && <p className="task-desc">{task.description}</p>}
      </div>
      <div className="task-actions">
        <button className="btn btn-ghost" onClick={onEdit}>Edit</button>
        <button className="btn btn-danger" onClick={onDelete}>Delete</button>
      </div>
    </li>
  );
}
