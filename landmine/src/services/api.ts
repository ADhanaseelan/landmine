/**
 * Centralized API client for the Landmine Detection System backend.
 * Base URL is read from VITE_API_URL in .env.local
 */

// In Electron, the backend always runs embedded on localhost:5000
const BASE_URL = 'http://127.0.0.1:5000';

// ─── Generic fetch wrapper ─────────────────────────────────────────────────────
async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
    });
  } catch {
    // Network failure — backend is not reachable
    throw new Error('Cannot reach the backend server. Make sure it is running on ' + BASE_URL);
  }

  const data = await res.json();

  if (!res.ok) {
    // Include validation details (array of field errors) in the message
    const details = Array.isArray(data?.details) ? data.details.join(' • ') : '';
    const msg = (data?.error || `API Error: ${res.status} ${res.statusText}`) +
      (details ? `\n${details}` : '');
    throw new Error(msg);
  }

  return data;
}

// ─── Types ─────────────────────────────────────────────────────────────────────
export interface ApiSoldier {
  _id: string;
  soldierId: string;
  name: string;
  rank: string;
  unit: string;
  deploymentZone: string;
  trainingLevel: string;
  email: string;
  phone: string;
  sensorId: string;
  deviceModel: string;
  serialNumber: string;
  calibrationDate: string;
  initialPressure: number;
  location: { latitude: number; longitude: number };
  bloodType: string;
  medicalStatus: string;
  emergencyContact: { name: string; phone: string };
  pressure: number;
  status: 'safe' | 'alert';
  lastUpdated: string;
  isActive: boolean;
  createdAt: string;
}

export interface ApiAlert {
  _id: string;
  title: string;
  message: string;
  type: 'critical' | 'resolved';
  soldierID: string;
  soldierName: string;
  pressureLevel: number;
  resolvedAt: string | null;
  resolvedBy: string | null;
  createdAt: string;
}

export interface ApiHistoryRecord {
  _id: string;
  soldierID: string;
  soldierName: string;
  eventType: string;
  pressureLevel: string;
  pressureValue: number;
  status: 'Safe' | 'Alert';
  notes: string;
  createdAt: string;
}

export interface ApiSettings {
  alertThreshold: number;
  updateInterval: number;
  notifications: boolean;
  darkMode: boolean;
  systemUptime: string;
  lastSyncTime: string;
  databaseStatus: string;
  sensorHealth: number;
}

export interface DashboardStats {
  soldiers:        { total: number; safe: number; alert: number };
  alerts:          { critical: number; resolved: number; total: number };
  history:         { total: number };
  zones:           Array<{ name: string; soldiers: number; alerts: number; status: string }>;
  averagePressure: string;
  systemUptime:    string;
}

// ─── Soldiers API ──────────────────────────────────────────────────────────────
export const soldiersApi = {
  getAll: (params?: { status?: string; unit?: string; deploymentZone?: string }) => {
    const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : '';
    return apiFetch<{ success: boolean; data: ApiSoldier[]; stats: { total: number; safe: number; alerts: number } }>(`/api/soldiers${qs}`);
  },

  getById: (id: string) =>
    apiFetch<{ success: boolean; data: ApiSoldier }>(`/api/soldiers/${id}`),

  create: (formData: Record<string, string>) =>
    apiFetch<{ success: boolean; data: ApiSoldier; message: string }>('/api/soldiers', {
      method: 'POST',
      body: JSON.stringify(formData),
    }),

  update: (id: string, data: Partial<ApiSoldier>) =>
    apiFetch<{ success: boolean; data: ApiSoldier }>(`/api/soldiers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiFetch<{ success: boolean; message: string }>(`/api/soldiers/${id}`, { method: 'DELETE' }),

  updateStatus: (id: string, pressure: number, latitude?: number, longitude?: number) =>
    apiFetch<{ success: boolean; data: ApiSoldier; alertTriggered: boolean }>(`/api/soldiers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ pressure, latitude, longitude }),
    }),
};

// ─── Alerts API ────────────────────────────────────────────────────────────────
export const alertsApi = {
  getAll: (params?: { type?: string; soldierID?: string; page?: number; limit?: number }) => {
    const qs = params ? '?' + new URLSearchParams(Object.entries(params).reduce((a, [k, v]) => ({ ...a, [k]: String(v) }), {})).toString() : '';
    return apiFetch<{ success: boolean; data: ApiAlert[]; total: number }>(`/api/alerts${qs}`);
  },

  getStats: () =>
    apiFetch<{ success: boolean; data: { critical: number; resolved: number; total: number } }>('/api/alerts/stats'),

  create: (data: Partial<ApiAlert>) =>
    apiFetch<{ success: boolean; data: ApiAlert }>('/api/alerts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  resolve: (id: string, resolvedBy = 'Operator') =>
    apiFetch<{ success: boolean; data: ApiAlert }>(`/api/alerts/${id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolvedBy }),
    }),
};

// ─── History API ───────────────────────────────────────────────────────────────
export const historyApi = {
  getAll: (params?: { soldierID?: string; status?: string; page?: number; limit?: number }) => {
    const qs = params ? '?' + new URLSearchParams(Object.entries(params).reduce((a, [k, v]) => ({ ...a, [k]: String(v) }), {})).toString() : '';
    return apiFetch<{
      success: boolean;
      data: ApiHistoryRecord[];
      stats: { totalRecords: number; safeEvents: number; alertEvents: number };
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/api/history${qs}`);
  },

  create: (data: Partial<ApiHistoryRecord>) =>
    apiFetch<{ success: boolean; data: ApiHistoryRecord }>('/api/history', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ─── Settings API ──────────────────────────────────────────────────────────────
export const settingsApi = {
  get: () =>
    apiFetch<{ success: boolean; data: ApiSettings }>('/api/settings'),

  update: (data: Partial<ApiSettings>) =>
    apiFetch<{ success: boolean; data: ApiSettings; message: string }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// ─── Dashboard API ─────────────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: () =>
    apiFetch<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats'),

  getPressureTrend: (soldierID?: string, hours = 24) => {
    const qs = new URLSearchParams({ hours: String(hours), ...(soldierID ? { soldierID } : {}) }).toString();
    return apiFetch<{ success: boolean; data: Array<{ _id: object; avgPressure: number; maxPressure: number; count: number }> }>(`/api/dashboard/pressure-trend?${qs}`);
  },
};

// ─── Health Check ──────────────────────────────────────────────────────────────
export const checkApiHealth = () =>
  apiFetch<{ success: boolean; message: string; timestamp: string }>('/api/health');

export default { soldiersApi, alertsApi, historyApi, settingsApi, dashboardApi, checkApiHealth };
