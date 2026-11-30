import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';
import { connectSocket } from '../socket';
import TaskForm from './TaskForm.jsx';
import TaskItem from './TaskItem.jsx';
import FilterBar from './FilterBar.jsx';

// Same ordering the server applies: active first, then by due date, newest last.
function sortTasks(list) {
  return [...list].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const da = a.dueDate ? new Date(a.dueDate).getTime() : null;
    const db = b.dueDate ? new Date(b.dueDate).getTime() : null;
    if (da !== db) {
      if (da === null) return 1;   // tasks without a due date go last
      if (db === null) return -1;
      return da - db;
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
}

// Does a task satisfy the filters currently selected in the UI?
function matches(task, f) {
  const q = f.search.trim().toLowerCase();
  if (q && !`${task.title} ${task.description || ''}`.toLowerCase().includes(q)) return false;
  if (f.status === 'active' && task.completed) return false;
  if (f.status === 'completed' && !task.completed) return false;
  if (f.priority !== 'all' && task.priority !== f.priority) return false;
  return true;
}

export default function Dashboard({ user, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: 'all', priority: 'all' });
  const [editing, setEditing] = useState(null); // task being edited, or null
  const [error, setError] = useState('');
  const filtersRef = useRef(filters);
  useEffect(() => { filtersRef.current = filters; }, [filters]);

  // Initial load, re-run when server-side filters change.
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.priority !== 'all') params.set('priority', filters.priority);
    api(`/tasks?${params}`)
      .then((d) => setTasks(d.tasks))
      .catch((e) => (e.status === 401 ? onLogout() : setError(e.message)));
  }, [filters]);

  // Real-time sync: changes made on any device appear here instantly.
  useEffect(() => {
    const socket = connectSocket();
    socket.on('task:created', (task) =>
      setTasks((prev) =>
        prev.some((t) => t._id === task._id) || !matches(task, filtersRef.current)
          ? prev
          : sortTasks([task, ...prev])
      )
    );
    socket.on('task:updated', (task) =>
      setTasks((prev) => sortTasks(prev.map((t) => (t._id === task._id ? task : t))))
    );
    socket.on('task:deleted', ({ id }) =>
      setTasks((prev) => prev.filter((t) => t._id !== id))
    );
    return () => socket.disconnect();
  }, []);

  const stats = useMemo(() => ({
    total: tasks.length,
    done: tasks.filter((t) => t.completed).length,
  }), [tasks]);

  async function addTask(payload) {
    try {
      const { task } = await api('/tasks', { method: 'POST', body: payload });
      // The WebSocket echo can arrive before this response; dedupe by id.
      setTasks((prev) => (prev.some((t) => t._id === task._id) ? prev : sortTasks([task, ...prev])));
    } catch (e) { setError(e.message); }
  }

  async function saveEdit(payload) {
    try {
      const { task } = await api(`/tasks/${editing._id}`, { method: 'PUT', body: payload });
      setTasks((prev) => sortTasks(prev.map((t) => (t._id === task._id ? task : t))));
      setEditing(null);
    } catch (e) { setError(e.message); }
  }

  async function toggleComplete(task) {
    const next = !task.completed;
    // Optimistic update for instant feedback; rolled back if the request fails.
    setTasks((prev) => sortTasks(prev.map((t) => (t._id === task._id ? { ...t, completed: next } : t))));
    try {
      await api(`/tasks/${task._id}`, { method: 'PUT', body: { completed: next } });
    } catch (e) {
      setError(e.message);
      setTasks((prev) => sortTasks(prev.map((t) => (t._id === task._id ? { ...t, completed: !next } : t))));
    }
  }

  async function deleteTask(task) {
    try {
      await api(`/tasks/${task._id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t._id !== task._id));
    } catch (e) { setError(e.message); }
  }

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">&#9776;</span>
          <h1>Cloud To-Do</h1>
        </div>
        <div className="user-area">
          <span className="greeting">Hi, {user.name}</span>
          <button className="btn btn-ghost" onClick={onLogout}>Log out</button>
        </div>
      </header>

      <main className="container">
        <TaskForm onSubmit={addTask} submitLabel="Add task" />

        <FilterBar filters={filters} onChange={setFilters} />

        {error && <p className="error-text">{error}</p>}

        <p className="stats">
          {stats.done} of {stats.total} tasks completed
        </p>

        {tasks.length === 0 ? (
          <div className="empty-state">No tasks match. Add your first task above.</div>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <TaskItem
                key={task._id}
                task={task}
                onToggle={() => toggleComplete(task)}
                onEdit={() => setEditing(task)}
                onDelete={() => deleteTask(task)}
              />
            ))}
          </ul>
        )}
      </main>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Edit task</h2>
            <TaskForm initial={editing} onSubmit={saveEdit} submitLabel="Save changes" onCancel={() => setEditing(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
