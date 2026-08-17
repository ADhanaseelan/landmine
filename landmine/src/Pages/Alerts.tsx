import React, { useState, useEffect } from 'react';
import { MdWarningAmber, MdCheckCircle, MdLocationOn, MdRefresh } from 'react-icons/md';
import { alertsApi, type ApiAlert } from '../services/api';
import { connectSocket, onAlertCreated, onAlertResolved } from '../services/socket';
import LiveTrackingModal from '../components/LiveTrackingModal';

const Alerts: React.FC = () => {
  const [alerts, setAlerts]         = useState<ApiAlert[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [resolving, setResolving]   = useState<string | null>(null);
  const [isLiveTrackingOpen, setIsLiveTrackingOpen] = useState(false);

  // ─── Fetch alerts from API ─────────────────────────────────────────────────
  const fetchAlerts = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await alertsApi.getAll({ limit: 100 });
      setAlerts(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();

    // ─── Real-time socket updates ────────────────────────────────────────
    const socket = connectSocket();
    const offCreated  = onAlertCreated((data)  => setAlerts(prev => [data as any, ...prev]));
    const offResolved = onAlertResolved((data)  => setAlerts(prev =>
      prev.map(a => a._id === (data as any)._id ? { ...a, type: 'resolved' } : a)
    ));
    return () => { offCreated(); offResolved(); };
  }, []);

  // ─── Resolve an alert ─────────────────────────────────────────────────────
  const handleResolve = async (alertId: string) => {
    try {
      setResolving(alertId);
      await alertsApi.resolve(alertId, 'Operator');
      setAlerts(prev => prev.map(a => a._id === alertId ? { ...a, type: 'resolved' as const } : a));
    } catch (err: any) {
      alert('Failed to resolve alert: ' + err.message);
    } finally {
      setResolving(null);
    }
  };

  const activeAlerts   = alerts.filter(a => a.type === 'critical');
  const resolvedAlerts = alerts.filter(a => a.type === 'resolved');

  const formatTime = (iso: string) => {
    if (!iso) return '';
    try { return new Date(iso).toLocaleTimeString(); } catch { return iso; }
  };
  const formatDate = (iso: string) => {
    if (!iso) return '';
    try { return new Date(iso).toLocaleString(); } catch { return iso; }
  };

  // ─── Alert card ───────────────────────────────────────────────────────────
  const AlertItem = ({ alert }: { alert: ApiAlert }) => (
    <div className={`p-4 rounded-md ${alert.type === 'critical' ? 'border-l-4 border-red-500 bg-red-50' : 'border-l-4 border-green-500 bg-green-50'}`}>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-start gap-3 flex-1">
          <span className="text-2xl mt-0.5">
            {alert.type === 'critical'
              ? <MdWarningAmber className="text-red-500" />
              : <MdCheckCircle className="text-green-500" />}
          </span>
          <div className="flex-1">
            <h3 className="font-bold text-gray-800 m-0">{alert.title}</h3>
            <span className="text-xs text-gray-500">{formatTime(alert.createdAt)}</span>
            <p className="text-sm text-gray-600 mt-1 m-0">{alert.message}</p>
            <p className="text-xs text-gray-400 mt-1">
              Soldier: <span className="font-semibold text-gray-600">{alert.soldierName || alert.soldierID}</span>
              {' · '} Pressure: <span className="font-semibold text-red-600">{alert.pressureLevel} kPa</span>
            </p>
            {alert.resolvedAt && (
              <p className="text-xs text-green-600 mt-1">
                Resolved at {formatDate(alert.resolvedAt)} by {alert.resolvedBy}
              </p>
            )}
          </div>
        </div>
        {alert.type === 'critical' && (
          <button
            onClick={() => handleResolve(alert._id)}
            disabled={resolving === alert._id}
            className="flex-shrink-0 text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-md font-semibold transition-colors disabled:opacity-50"
          >
            {resolving === alert._id ? 'Resolving…' : 'Resolve'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="w-full h-full p-5 md:p-8 bg-gray-100">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 m-0 mb-2 flex items-center gap-2">
            <MdWarningAmber className="text-red-500" /> Alerts
          </h1>
          <p className="text-gray-600 m-0">
            Active: <span className="font-bold text-red-600">{activeAlerts.length}</span>
            {' · '} Resolved: <span className="font-bold text-green-600">{resolvedAlerts.length}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchAlerts}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-bold flex items-center gap-2 transition-all shadow-md"
          >
            <MdRefresh className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            onClick={() => setIsLiveTrackingOpen(true)}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-white font-bold flex items-center gap-2 transition-all shadow-md"
          >
            <MdLocationOn /> Live Map
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 p-4 bg-amber-50 border border-amber-300 text-amber-800 rounded-lg text-sm flex items-start gap-3">
          <span className="text-amber-500 text-xl flex-shrink-0">⚠️</span>
          <div className="flex-1">
            <p className="font-bold">Backend not connected — cannot load alerts</p>
            <p className="text-amber-700 text-xs mt-1">{error}</p>
            <p className="text-amber-600 text-xs mt-1">
              Fix: Set your real <strong>MONGODB_URI</strong> in <code className="bg-amber-100 px-1 rounded">backend/.env</code> then run the backend with <code className="bg-amber-100 px-1 rounded">npm run dev</code>.
            </p>
          </div>
          <button onClick={fetchAlerts} className="flex-shrink-0 text-xs bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded font-semibold transition-colors">
            Retry
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-white rounded-lg animate-pulse border border-gray-200" />
          ))}
        </div>
      )}

      {!loading && (
        <div className="grid grid-cols-1 gap-8">
          {/* Active Alerts */}
          <section className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold text-gray-800 m-0 mb-4 pb-3 border-b-2 border-red-100 flex items-center gap-2">
              <MdWarningAmber className="text-red-500" />
              Active Alerts ({activeAlerts.length})
            </h2>
            <div className="space-y-3">
              {activeAlerts.length === 0
                ? <p className="text-gray-500 text-center py-6">✅ No active alerts</p>
                : activeAlerts.map(alert => <AlertItem key={alert._id} alert={alert} />)
              }
            </div>
          </section>

          {/* Alert History */}
          <section className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold text-gray-800 m-0 mb-4 pb-3 border-b-2 border-green-100 flex items-center gap-2">
              <MdCheckCircle className="text-green-500" />
              Alert History ({resolvedAlerts.length})
            </h2>
            <div className="space-y-3">
              {resolvedAlerts.length === 0
                ? <p className="text-gray-500 text-center py-6">No resolved alerts yet</p>
                : resolvedAlerts.map(alert => <AlertItem key={alert._id} alert={alert} />)
              }
            </div>
          </section>
        </div>
      )}

      <LiveTrackingModal isOpen={isLiveTrackingOpen} onClose={() => setIsLiveTrackingOpen(false)} />
    </div>
  );
};

export default Alerts;
