import { useState } from 'react';

// Shared form used for adding a new task and editing an existing one.
export default function TaskForm({ initial, onSubmit, submitLabel, onCancel }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [dueDate, setDueDate] = useState(initial?.dueDate ? initial.dueDate.slice(0, 10) : '');
  const [priority, setPriority] = useState(initial?.priority || 'Medium');

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate || null,
      priority,
    });
    if (!initial) {
      setTitle(''); setDescription(''); setDueDate(''); setPriority('Medium');
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <input className="title-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be done?" required />
      </div>
      <div className="form-row">
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" />
      </div>
      <div className="form-row form-row-inline">
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" />
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
        <button className="btn btn-primary" type="submit">{submitLabel}</button>
        {onCancel && <button className="btn btn-ghost" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
