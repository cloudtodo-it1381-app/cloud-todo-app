/**
 * End-to-end smoke test: starts the real server on a random port with an
 * in-memory MongoDB, then exercises every API feature. Run: npm test
 */
process.env.JWT_SECRET = 'test-secret';
process.env.PORT = '0';
process.env.MONGODB_URI = '';

const http = require('http');
const { io: ioClient } = require('socket.io-client');

let server, port, pass = 0, fail = 0;

function check(name, cond) {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name}`); }
}

async function api(method, url, body, token) {
  const res = await fetch(`http://127.0.0.1:${port}${url}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

async function main() {
  process.env.NODE_ENV = 'test';
  await require('../src/config/db')();
  const express = require('express');
  const { Server } = require('socket.io');
  const { verifyToken } = require('../src/middleware/auth');

  const app = express();
  app.use(express.json());
  app.use('/api/auth', require('../src/routes/auth'));
  app.use('/api/tasks', require('../src/routes/tasks'));

  server = http.createServer(app);
  const io = new Server(server);
  io.use((socket, next) => {
    try { socket.userId = verifyToken(socket.handshake.auth.token).userId; next(); }
    catch { next(new Error('unauthorized')); }
  });
  io.on('connection', (s) => s.join(s.userId));
  app.set('io', io);

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  port = server.address().port;
  console.log(`\nTest server on port ${port}\n--- Running checks ---`);

  // --- Auth ---
  let r = await api('GET', '/api/tasks');
  check('unauthenticated request rejected (401)', r.status === 401);

  r = await api('POST', '/api/auth/register', { name: 'Test User', email: 'test@example.com', password: 'secret123' });
  check('register returns 201 + token', r.status === 201 && !!r.data.token);
  const token = r.data.token;

  r = await api('POST', '/api/auth/register', { name: 'Dup', email: 'test@example.com', password: 'secret123' });
  check('duplicate email rejected (409)', r.status === 409);

  r = await api('POST', '/api/auth/register', { name: 'Weak', email: 'weak@example.com', password: '123' });
  check('short password rejected (400)', r.status === 400);

  r = await api('POST', '/api/auth/login', { email: 'test@example.com', password: 'wrong-pass' });
  check('wrong password rejected (401)', r.status === 401);

  r = await api('POST', '/api/auth/login', { email: 'test@example.com', password: 'secret123' });
  check('login returns token', r.status === 200 && !!r.data.token);

  r = await api('GET', '/api/auth/me', null, token);
  check('GET /me returns the user', r.status === 200 && r.data.user.email === 'test@example.com');

  // Password is stored hashed, not plain text.
  const User = require('../src/models/User');
  const stored = await User.findOne({ email: 'test@example.com' });
  check('password stored as bcrypt hash', stored.passwordHash.startsWith('$2') && !stored.passwordHash.includes('secret123'));

  // --- Tasks CRUD ---
  r = await api('POST', '/api/tasks', { title: 'Finish report', description: 'IT 1381', dueDate: '2026-12-05', priority: 'High' }, token);
  check('create task (201)', r.status === 201 && r.data.task.title === 'Finish report');
  const t1 = r.data.task._id;

  r = await api('POST', '/api/tasks', { title: 'Buy groceries', priority: 'Low' }, token);
  const t2 = r.data.task._id;
  r = await api('POST', '/api/tasks', { title: 'Study cloud chapter', priority: 'Medium' }, token);
  const t3 = r.data.task._id;
  check('created 3 tasks total', !!t2 && !!t3);

  r = await api('POST', '/api/tasks', { title: '' }, token);
  check('empty title rejected (400)', r.status === 400);

  r = await api('POST', '/api/tasks', { title: 'Bad priority', priority: 'Urgent' }, token);
  check('invalid priority rejected (400)', r.status === 400);

  r = await api('PUT', `/api/tasks/${t2}`, { title: 'Buy groceries and snacks', priority: 'Medium' }, token);
  check('edit task title/priority', r.status === 200 && r.data.task.title === 'Buy groceries and snacks');

  r = await api('PUT', `/api/tasks/${t1}`, { completed: true }, token);
  check('mark task complete', r.status === 200 && r.data.task.completed === true);

  // --- Search & filters ---
  r = await api('GET', '/api/tasks?search=report', null, token);
  check('search finds matching task', r.data.tasks.length === 1 && r.data.tasks[0]._id === t1);

  r = await api('GET', '/api/tasks?status=active', null, token);
  check('filter active (2 tasks)', r.data.tasks.length === 2);

  r = await api('GET', '/api/tasks?status=completed', null, token);
  check('filter completed (1 task)', r.data.tasks.length === 1);

  r = await api('GET', '/api/tasks?priority=Medium', null, token);
  check('filter by priority (2 Medium tasks)', r.data.tasks.length === 2 && r.data.tasks.every(t => t.priority === 'Medium'));

  // --- Isolation between users ---
  r = await api('POST', '/api/auth/register', { name: 'Other', email: 'other@example.com', password: 'secret123' });
  const token2 = r.data.token;
  r = await api('GET', '/api/tasks', null, token2);
  check('other user sees no tasks of first user', r.status === 200 && r.data.tasks.length === 0);
  r = await api('PUT', `/api/tasks/${t1}`, { title: 'hacked' }, token2);
  check('other user cannot edit first user\'s task (404)', r.status === 404);

  // --- Real-time sync over WebSocket ---
  const socketA = ioClient(`http://127.0.0.1:${port}`, { auth: { token } });
  await new Promise((res, rej) => { socketA.on('connect', res); socketA.on('connect_error', rej); });
  const eventPromise = new Promise((res) => socketA.on('task:deleted', res));
  r = await api('DELETE', `/api/tasks/${t3}`, null, token);
  const event = await eventPromise;
  check('delete returns 200', r.status === 200);
  check('WebSocket task:deleted event received in real time', event && event.id === t3);

  const badSocket = ioClient(`http://127.0.0.1:${port}`, { auth: { token: 'bad-token' } });
  const rejected = await new Promise((res) => {
    badSocket.on('connect_error', () => res(true));
    badSocket.on('connect', () => res(false));
  });
  check('WebSocket rejects invalid token', rejected === true);

  socketA.close(); badSocket.close();

  console.log(`\n--- Result: ${pass} passed, ${fail} failed ---`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
