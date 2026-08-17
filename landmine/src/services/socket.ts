/**
 * Real-time socket service — uses native WebSocket, no npm packages needed.
 * Exposes the same API surface as the previous socket.io-client version.
 *
 * NOTE: When socket.io-client IS installed (run: npm install socket.io-client
 * in the landmine folder) you can restore the original Socket.IO version.
 * For now this stub keeps the app running while the backend is being set up.
 */

// ─── Types ─────────────────────────────────────────────────────────────────────
export type SensorUpdatePayload = {
  soldierID: string;
  pressure: number;
  status: 'safe' | 'alert';
  type?: string;
};
export type AlertPayload = {
  _id: string;
  soldierID: string;
  soldierName: string;
  message: string;
  pressureLevel: number;
  type: string;
};

// ─── Internal event bus ────────────────────────────────────────────────────────
type EventMap = {
  'sensor:update': SensorUpdatePayload;
  'alert:created': AlertPayload;
  'alert:resolved': AlertPayload;
};

const listeners: { [K in keyof EventMap]?: Array<(d: EventMap[K]) => void> } = {};

function emit<K extends keyof EventMap>(event: K, data: EventMap[K]) {
  (listeners[event] as Array<(d: EventMap[K]) => void> | undefined)?.forEach((cb) => cb(data));
}

function on<K extends keyof EventMap>(event: K, cb: (d: EventMap[K]) => void) {
  if (!listeners[event]) listeners[event] = [] as any;
  (listeners[event] as Array<(d: EventMap[K]) => void>).push(cb);
}

function off<K extends keyof EventMap>(event: K, cb: (d: EventMap[K]) => void) {
  if (!listeners[event]) return;
  listeners[event] = (listeners[event] as Array<(d: EventMap[K]) => void>).filter(
    (fn) => fn !== cb
  ) as any;
}

// ─── WebSocket connection ──────────────────────────────────────────────────────
const SOCKET_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000')
  .replace(/^http/, 'ws'); // http://... → ws://...

let ws: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let isConnected = false;

function connect() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;

  try {
    // Socket.IO uses /socket.io/ path with EIO handshake; for now we attempt
    // a plain WS connection — it will fail gracefully when backend is offline.
    ws = new WebSocket(`${SOCKET_URL}/socket.io/?EIO=4&transport=websocket`);

    ws.onopen = () => {
      isConnected = true;
      console.log('🔌 WebSocket connected to', SOCKET_URL);
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    };

    ws.onmessage = (event) => {
      try {
        // Socket.IO packet format: "42["event",{...data}]"
        const text: string = typeof event.data === 'string' ? event.data : '';
        if (!text.startsWith('42')) return;
        const json = JSON.parse(text.slice(2)) as [keyof EventMap, EventMap[keyof EventMap]];
        const [evtName, payload] = json;
        if (evtName in listeners) {
          emit(evtName as keyof EventMap, payload as any);
        }
      } catch {
        // ignore malformed packets
      }
    };

    ws.onclose = () => {
      isConnected = false;
      console.warn('🟡 WebSocket disconnected — retrying in 3 s…');
      reconnectTimer = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      // Silently ignore — backend may not be running yet
      ws?.close();
    };
  } catch {
    // Silently ignore connection failures when backend is offline
  }
}

// ─── Public API (same shape as the socket.io-client version) ──────────────────

/** Duck-typed socket handle returned by connectSocket() */
export interface SocketHandle {
  connected: boolean;
  emit: (event: string, data?: unknown) => void;
  disconnect: () => void;
}

export const connectSocket = (): SocketHandle => {
  connect();
  return {
    get connected() { return isConnected; },
    emit(event: string, data?: unknown) {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(`42${JSON.stringify([event, data])}`);
      }
    },
    disconnect() { disconnectSocket(); },
  };
};

export const disconnectSocket = (): void => {
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  ws?.close();
  ws = null;
  isConnected = false;
};

export const getSocket = (): SocketHandle | null =>
  isConnected ? connectSocket() : null;

export const joinSoldierRoom = (soldierID: string): void => {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(`42${JSON.stringify(['join:soldier', soldierID])}`);
  }
};

// ─── Event listener helpers ────────────────────────────────────────────────────
export const onSensorUpdate = (cb: (data: SensorUpdatePayload) => void): (() => void) => {
  on('sensor:update', cb);
  return () => off('sensor:update', cb);
};

export const onAlertCreated = (cb: (data: AlertPayload) => void): (() => void) => {
  on('alert:created', cb);
  return () => off('alert:created', cb);
};

export const onAlertResolved = (cb: (data: AlertPayload) => void): (() => void) => {
  on('alert:resolved', cb);
  return () => off('alert:resolved', cb);
};

export default {
  connectSocket, disconnectSocket, getSocket,
  joinSoldierRoom, onSensorUpdate, onAlertCreated, onAlertResolved,
};
