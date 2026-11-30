const express = require('express');
const Task = require('../models/Task');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Every route in this file requires a valid JWT.
router.use(authRequired);

/** Push a real-time update to every open session of this user (all devices/tabs). */
function emitToUser(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.to(req.userId).emit(event, payload);
}

function validateTaskBody(body, partial = false) {
  const errors = [];
  if (!partial || body.title !== undefined) {
    if (!body.title || !String(body.title).trim()) errors.push('Title is required');
  }
  if (body.priority !== undefined && !['High', 'Medium', 'Low'].includes(body.priority)) {
    errors.push('Priority must be High, Medium or Low');
  }
  if (body.dueDate !== undefined && body.dueDate !== null && body.dueDate !== '' && isNaN(Date.parse(body.dueDate))) {
    errors.push('Due date must be a valid date');
  }
  return errors;
}

// GET /api/tasks?search=&status=all|active|completed&priority=all|High|Medium|Low
router.get('/', async (req, res) => {
  const { search = '', status = 'all', priority = 'all' } = req.query;

  const query = { user: req.userId };
  if (status === 'active') query.completed = false;
  if (status === 'completed') query.completed = true;
  if (['High', 'Medium', 'Low'].includes(priority)) query.priority = priority;
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

  const tasks = await Task.find(query).sort({ completed: 1, dueDate: 1, createdAt: -1 });
  res.json({ tasks });
});

// POST /api/tasks - create a task
router.post('/', async (req, res) => {
  const errors = validateTaskBody(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join(', ') });

  const { title, description = '', dueDate = null, priority = 'Medium' } = req.body;
  const task = await Task.create({
    user: req.userId,
    title: title.trim(),
    description: description.trim ? description.trim() : description,
    dueDate: dueDate || null,
    priority,
  });

  emitToUser(req, 'task:created', task);
  res.status(201).json({ task });
});

// PUT /api/tasks/:id - edit a task (also used to toggle completion)
router.put('/:id', async (req, res) => {
  const errors = validateTaskBody(req.body || {}, true);
  if (errors.length) return res.status(400).json({ error: errors.join(', ') });

  const allowed = ['title', 'description', 'dueDate', 'priority', 'completed'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    updates,
    { new: true, runValidators: true }
  );
  if (!task) return res.status(404).json({ error: 'Task not found' });

  emitToUser(req, 'task:updated', task);
  res.json({ task });
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!task) return res.status(404).json({ error: 'Task not found' });

  emitToUser(req, 'task:deleted', { id: req.params.id });
  res.json({ message: 'Task deleted' });
});

module.exports = router;
