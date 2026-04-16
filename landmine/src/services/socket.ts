/**
 * Socket.IO client for real-time sensor updates and alerts.
 * Connects to the backend WebSocket server.
 */
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

let socket: Socket | null = null;

// ─── Connect ───────────────────────────────────────────────────────────────────
export const connectSocket = (): Socket => {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  socket.on('connect', () => {
    console.log('🔌 Socket.IO connected:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    console.warn('❌ Socket.IO disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    console.error('⚠️ Socket.IO connection error:', err.message);
  });

  return socket;
};

// ─── Disconnect ────────────────────────────────────────────────────────────────
export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// ─── Get instance ──────────────────────────────────────────────────────────────
export const getSocket = (): Socket | null => socket;

// ─── Join soldier-specific room ────────────────────────────────────────────────
export const joinSoldierRoom = (soldierID: string): void => {
  socket?.emit('join:soldier', soldierID);
};

// ─── Event listener helpers ────────────────────────────────────────────────────
export type SensorUpdatePayload = { soldierID: string; pressure: number; status: 'safe' | 'alert'; type?: string };
export type AlertPayload        = { _id: string; soldierID: string; soldierName: string; message: string; pressureLevel: number; type: string };

export const onSensorUpdate = (cb: (data: SensorUpdatePayload) => void): (() => void) => {
  socket?.on('sensor:update', cb);
  return () => { socket?.off('sensor:update', cb); };
};

export const onAlertCreated = (cb: (data: AlertPayload) => void): (() => void) => {
  socket?.on('alert:created', cb);
  return () => { socket?.off('alert:created', cb); };
};

export const onAlertResolved = (cb: (data: AlertPayload) => void): (() => void) => {
  socket?.on('alert:resolved', cb);
  return () => { socket?.off('alert:resolved', cb); };
};

export default { connectSocket, disconnectSocket, getSocket, joinSoldierRoom, onSensorUpdate, onAlertCreated, onAlertResolved };
