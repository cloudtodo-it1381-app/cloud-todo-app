require('dotenv').config();
const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const { verifyToken } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');

const PORT = process.env.PORT || 5000;
require('./middleware/auth').getSecret(); // fail fast if JWT_SECRET is missing in production

async function main() {
  await connectDB();

  const app = express();
  app.use(express.json());

  const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  app.use(cors({ origin: clientOrigin.split(','), credentials: true }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);

  // In production, serve the built React frontend from the same server.
  const distPath = path.join(__dirname, '..', '..', 'frontend', 'dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  // HTTP + WebSocket server (Socket.IO) for real-time sync across devices.
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: clientOrigin.split(','), credentials: true },
  });

  // Authenticate WebSocket connections with the same JWT used for the REST API.
  io.use((socket, next) => {
    try {
      const payload = verifyToken(socket.handshake.auth.token);
      socket.userId = payload.userId;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    // A private room per user: updates reach every device of that user only.
    socket.join(socket.userId);
  });

  app.set('io', io);

  server.listen(PORT, () => console.log(`[server] API + WebSocket listening on port ${PORT}`));
}

main().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
