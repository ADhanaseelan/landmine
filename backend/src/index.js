require('dotenv').config();
const express    = require('express');
const http       = require('http');
const cors       = require('cors');
const { Server } = require('socket.io');
const connectDB  = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// ─── Routes ───────────────────────────────────────────────────────────────────
const soldiersRouter  = require('./routes/soldiers');
const alertsRouter    = require('./routes/alerts');
const historyRouter   = require('./routes/history');
const settingsRouter  = require('./routes/settings');
const dashboardRouter = require('./routes/dashboard');

// ─── App Setup ────────────────────────────────────────────────────────────────
const app    = express();
const server = http.createServer(app);

// ─── Socket.IO ────────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

// Make io accessible inside controllers via req.app.get('io')
app.set('io', io);

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
  });

  // Client can join a specific soldier room for targeted updates
  socket.on('join:soldier', (soldierID) => {
    socket.join(`soldier:${soldierID}`);
    console.log(`📌 Socket ${socket.id} joined room soldier:${soldierID}`);
  });
});

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '🟢 Landmine Detection API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ─── Mount Routes ─────────────────────────────────────────────────────────────
app.use('/api/soldiers',  soldiersRouter);
app.use('/api/alerts',    alertsRouter);
app.use('/api/history',   historyRouter);
app.use('/api/settings',  settingsRouter);
app.use('/api/dashboard', dashboardRouter);

// ─── 404 Handler ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`\n🚀 Landmine Detection API`);
    console.log(`   ➜ REST API  : http://localhost:${PORT}/api`);
    console.log(`   ➜ Health    : http://localhost:${PORT}/api/health`);
    console.log(`   ➜ Socket.IO : ws://localhost:${PORT}`);
    console.log(`   ➜ Env       : ${process.env.NODE_ENV}\n`);
  });
};

start();
