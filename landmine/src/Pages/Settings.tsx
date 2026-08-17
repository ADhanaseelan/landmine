import React, { useState, useEffect } from 'react';
import { MdSettings, MdSave, MdNotifications, MdDarkMode, MdWarning, MdCheckCircle, MdRefresh } from 'react-icons/md';
import { settingsApi, type ApiSettings } from '../services/api';

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<Partial<ApiSettings>>({
    alertThreshold: 40,
    updateInterval: 5,
    notifications: true,
    darkMode: false,
  });
  const [systemInfo, setSystemInfo] = useState<Partial<ApiSettings>>({});
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [saveMsg, setSaveMsg]     = useState('');

  // Fetch settings on mount
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await settingsApi.get();
        const { alertThreshold, updateInterval, notifications, darkMode, ...info } = res.data;
        setSettings({ alertThreshold, updateInterval, notifications, darkMode });
        setSystemInfo(info);
      } catch (err: any) {
        setError(err.message || 'Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : Number(value) || value,
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const res = await settingsApi.update(settings);
      setSaveMsg('✅ Settings saved successfully!');
      setTimeout(() => setSaveMsg(''), 3000);
      // Update systemInfo with fresh lastSyncTime
      setSystemInfo(prev => ({ ...prev, lastSyncTime: res.data.lastSyncTime }));
    } catch (err: any) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full h-full p-5 md:p-8 bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <MdRefresh className="text-4xl text-blue-600 animate-spin mx-auto mb-3" />
          <p className="text-gray-600">Loading settings…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full p-5 md:p-8 bg-gray-100">
      <h1 className="text-3xl md:text-4xl font-bold text-gray-800 m-0 mb-2 flex items-center gap-2">
        <MdSettings className="text-blue-600" /> Settings
      </h1>
      <p className="text-gray-600 m-0 mb-8">Configure system settings</p>

      {error && (
        <div className="mb-4 p-4 bg-amber-50 border border-amber-300 rounded-lg text-sm flex items-start gap-3">
          <span className="text-amber-500 text-xl flex-shrink-0">⚠️</span>
          <div className="flex-1">
            <p className="font-bold text-amber-800">Backend not connected — settings cannot load</p>
            <p className="text-amber-700 text-xs mt-1">{error}</p>
            <p className="text-amber-600 text-xs mt-1">
              Fix: Set your real <strong>MONGODB_URI</strong> in <code className="bg-amber-100 px-1 rounded">backend/.env</code> then run <code className="bg-amber-100 px-1 rounded">npm run dev</code>.
            </p>
          </div>
        </div>
      )}
      {saveMsg && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm flex items-center gap-2">
          <MdCheckCircle /> {saveMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main settings panel */}
        <div className="lg:col-span-2 bg-white p-6 md:p-8 rounded-lg shadow-md">
          {/* Alert Settings */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-800 m-0 mb-4 pb-3 border-b-2 border-gray-100 flex items-center gap-2">
              <MdWarning className="text-yellow-500" /> Alert Settings
            </h2>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Alert Threshold (kPa)
                  <span className="ml-2 text-xs text-gray-400 font-normal">Pressure above this triggers an alert</span>
                </label>
                <input
                  type="number"
                  name="alertThreshold"
                  value={settings.alertThreshold}
                  onChange={handleChange}
                  min="20" max="100"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Update Interval (seconds)
                  <span className="ml-2 text-xs text-gray-400 font-normal">How often sensors are polled</span>
                </label>
                <input
                  type="number"
                  name="updateInterval"
                  value={settings.updateInterval}
                  onChange={handleChange}
                  min="1" max="60"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-800 m-0 mb-4 pb-3 border-b-2 border-gray-100 flex items-center gap-2">
              <MdNotifications className="text-blue-500" /> Notification Settings
            </h2>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="notifications"
                  checked={!!settings.notifications}
                  onChange={handleChange}
                  className="w-5 h-5 rounded border border-gray-300 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <MdNotifications className="text-blue-500" /> Enable Notifications
                </span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="darkMode"
                  checked={!!settings.darkMode}
                  onChange={handleChange}
                  className="w-5 h-5 rounded border border-gray-300 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <MdDarkMode className="text-gray-600" /> Dark Mode
                </span>
              </label>
            </div>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-md font-bold transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-60 disabled:translate-y-0"
          >
            {saving ? <MdRefresh className="animate-spin" /> : <MdSave className="text-lg" />}
            {saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>

        {/* System Info panel */}
        <div className="bg-white p-6 rounded-lg shadow-md self-start">
          <h2 className="text-xl font-bold text-gray-800 mb-4 pb-3 border-b-2 border-gray-100">
            System Status
          </h2>
          <div className="space-y-4">
            {[
              { label: 'Database',      value: systemInfo.databaseStatus || '—', color: 'green' },
              { label: 'System Uptime', value: systemInfo.systemUptime || '—',   color: 'blue' },
              { label: 'Sensor Health', value: systemInfo.sensorHealth ? `${systemInfo.sensorHealth}%` : '—', color: 'purple' },
              { label: 'Last Sync',     value: systemInfo.lastSyncTime ? new Date(systemInfo.lastSyncTime).toLocaleTimeString() : '—', color: 'gray' },
            ].map(item => (
              <div key={item.label} className="flex justify-between items-center">
                <span className="text-sm text-gray-600">{item.label}</span>
                <span className={`text-sm font-bold text-${item.color}-600`}>{item.value}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm font-bold text-green-600">SYSTEM OPERATIONAL</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
