const express    = require('express');
const http       = require('http');
const cors       = require('cors');
const { Server } = require('socket.io');

const soldiersRouter  = require('./routes/soldiers');
const alertsRouter    = require('./routes/alerts');
const historyRouter   = require('./routes/history');
const settingsRouter  = require('./routes/settings');
const dashboardRouter = require('./routes/dashboard');
const errorHandler    = require('./middleware/errorHandler');

const app    = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});
app.set('io', io);

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  socket.on('disconnect', () => console.log(`❌ Disconnected: ${socket.id}`));
  socket.on('join:soldier', (id) => socket.join(`soldier:${id}`));
});

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Health ────────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({
  success: true,
  message: '🟢 Landmine Detection System is running',
  timestamp: new Date().toISOString(),
}));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/soldiers',  soldiersRouter);
app.use('/api/alerts',    alertsRouter);
app.use('/api/history',   historyRouter);
app.use('/api/settings',  settingsRouter);
app.use('/api/dashboard', dashboardRouter);

app.use((_req, res) => res.status(404).json({ success: false, error: 'Route not found' }));
app.use(errorHandler);

// ─── Start / Stop ─────────────────────────────────────────────────────────────
const startServer = (port) =>
  new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      console.log(`🚀 Landmine API running on http://127.0.0.1:${port}`);
      resolve();
    });
  });

const stopServer = () =>
  new Promise((resolve) => server.close(resolve));

module.exports = { startServer, stopServer };
