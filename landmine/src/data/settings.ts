export interface SystemSettings {
  alertThreshold: number;
  updateInterval: number;
  notifications: boolean;
  darkMode: boolean;
  systemUptime: string;
  lastSyncTime: string;
  databaseStatus: string;
  sensorHealth: number;
}

export const defaultSettings: SystemSettings = {
  alertThreshold: 40,
  updateInterval: 5,
  notifications: true,
  darkMode: false,
  systemUptime: '99.8%',
  lastSyncTime: '2 seconds ago',
  databaseStatus: 'Connected',
  sensorHealth: 98,
};
