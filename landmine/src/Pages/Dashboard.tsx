import { useState, useMemo, useEffect } from 'react';
import {
  MdTrendingUp, MdWarningAmber, MdCheckCircle, MdHistory,
  MdDevices, MdLocationOn, MdRadioButtonChecked, MdSignalCellularAlt,
  MdBatteryChargingFull, MdWifi, MdThermostat, MdRefresh
} from 'react-icons/md';
import LiveTrackingModal from '../components/LiveTrackingModal';
import { dashboardApi, soldiersApi, alertsApi, type DashboardStats, type ApiSoldier, type ApiAlert } from '../services/api';

const Dashboard = () => {
  const [apiStats, setApiStats]         = useState<DashboardStats | null>(null);
  const [apiZones, setApiZones]         = useState<DashboardStats['zones']>([]);
  const [apiSoldiers, setApiSoldiers]   = useState<ApiSoldier[]>([]);
  const [apiAlerts, setApiAlerts]       = useState<ApiAlert[]>([]);
  const [refreshTime, setRefreshTime]   = useState(new Date().toLocaleTimeString());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [isLiveTrackingOpen, setIsLiveTrackingOpen] = useState(false);

  // Fallback stats from static data while API loads
  const fallbackStats = { total: 6, safe: 4, alerts: 2 };
  const stats = apiStats
    ? { total: apiStats.soldiers.total, safe: apiStats.soldiers.safe, alerts: apiStats.soldiers.alert }
    : fallbackStats;

  const fetchDashboard = async () => {
    try {
      setIsRefreshing(true);
      setBackendError(null);
      const [statsRes, soldiersRes, alertsRes] = await Promise.all([
        dashboardApi.getStats(),
        soldiersApi.getAll(),
        alertsApi.getAll({ type: 'critical', limit: 3 } as any),
      ]);
      setApiStats(statsRes.data);
      setApiZones(statsRes.data.zones);
      setApiSoldiers(soldiersRes.data);
      setApiAlerts(alertsRes.data);
      setRefreshTime(new Date().toLocaleTimeString());
    } catch (err: any) {
      setBackendError(err.message || 'Failed to connect to backend');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();

    // Re-fetch whenever the user navigates back to this page
    const onVisible = () => { if (document.visibilityState === 'visible') fetchDashboard(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // Pressure trend data (mock)
  const pressureTrend = [12.3, 13.5, 12.8, 14.2, 13.9, 15.7, 14.4, 12.3];
  const avgPressure = (pressureTrend.reduce((a, b) => a + b) / pressureTrend.length).toFixed(1);

  // Equipment health scores
  const equipmentHealth = [
    { name: 'Sensor Network', status: 98 },
    { name: 'Data Transmission', status: 95 },
    { name: 'Battery Reserve', status: 87 },
    { name: 'Calibration Status', status: 100 },
  ];

  // Zone deployment data — prefer API, fall back to static
  const zones = apiZones.length > 0 ? apiZones : [
    { name: 'Zone-North', soldiers: 2, alerts: 0, status: 'Active' },
    { name: 'Zone-South', soldiers: 1, alerts: 1, status: 'Alert' },
    { name: 'Zone-East',  soldiers: 2, alerts: 0, status: 'Active' },
    { name: 'Zone-West',  soldiers: 1, alerts: 1, status: 'Alert' },
  ];

  // Analytics data
  const analytics = useMemo(() => ({
    missionEfficiency: 94,
    responseTime: '2.1s',
    coverageArea: '15.8 km²',
    detectionRate: '99.2%'
  }), []);

  const handleRefresh = async () => {
    await fetchDashboard();
  };

  return (
    <main className="flex-1 bg-gradient-to-br from-white via-blue-50 to-white min-h-screen p-6 md:p-8 overflow-y-auto">
      <div className="max-w-7xl mx-auto">
        {/* Header with Refresh */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 via-cyan-600 to-blue-600 bg-clip-text text-transparent mb-2">
              TACTICAL OPERATIONS CENTER
            </h1>
            <p className="text-blue-600 text-lg">Real-time Landmine Detection System</p>
          </div>
          <div className="text-right">
            <p className="text-gray-600 text-sm">Last Updated</p>
            <p className="text-blue-600 font-mono font-bold text-lg">{refreshTime}</p>
          </div>
        </div>

        {/* Backend connection error banner */}
        {backendError && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-300 rounded-lg flex items-start gap-3">
            <span className="text-amber-500 text-xl flex-shrink-0">⚠️</span>
            <div className="flex-1">
              <p className="font-bold text-amber-800 text-sm">Backend not connected — showing static data</p>
              <p className="text-amber-700 text-xs mt-1">{backendError}</p>
              <p className="text-amber-600 text-xs mt-1">
                Fix: Open <code className="bg-amber-100 px-1 rounded">backend/.env</code> → set your real <strong>MONGODB_URI</strong> → run <code className="bg-amber-100 px-1 rounded">npm run dev</code> in the backend folder.
              </p>
            </div>
            <button
              onClick={handleRefresh}
              className="flex-shrink-0 text-xs bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded font-semibold transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[
            { title: 'ACTIVE SOLDIERS', value: stats.total, icon: MdRadioButtonChecked, color: 'from-blue-400 to-blue-500' },
            { title: 'CRITICAL ALERTS', value: stats.alerts, icon: MdWarningAmber, color: 'from-red-400 to-red-500' },
            { title: 'SAFE STATUS', value: stats.safe, icon: MdCheckCircle, color: 'from-green-400 to-green-500' },
            { title: 'SYSTEM UPTIME', value: '99.8%', icon: MdTrendingUp, color: 'from-cyan-400 to-cyan-500' },
          ].map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <div key={idx} className={`bg-gradient-to-br ${kpi.color} rounded-lg p-4 border border-white border-opacity-50 shadow-lg hover:shadow-blue-200 transition-all`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white text-xs font-mono tracking-wider mb-1">{kpi.title}</p>
                    <p className="text-3xl font-bold text-white">{kpi.value}</p>
                  </div>
                  <Icon className="text-4xl text-white opacity-50" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Grid Layout - 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Panel 1: Pressure Trends Chart */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-6 shadow-md">
            <h2 className="text-xl font-bold text-blue-600 mb-6 flex items-center gap-2">
              <MdTrendingUp className="text-red-500" /> PRESSURE ANALYTICS
            </h2>
            
            {/* Mini Chart */}
            <div className="mb-6">
              <div className="flex items-end gap-2 h-32 bg-gray-50 rounded p-4 border border-gray-200">
                {pressureTrend.map((value, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center">
                    <div 
                      className="w-full bg-gradient-to-t from-blue-500 to-cyan-400 rounded-t opacity-80 hover:opacity-100 transition-opacity"
                      style={{ height: `${(value / 20) * 100}%` }}
                    />
                    <span className="text-xs text-gray-600 mt-2">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pressure Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-50 rounded p-3 border border-blue-200">
                <p className="text-blue-700 text-xs font-mono">AVERAGE</p>
                <p className="text-2xl font-bold text-blue-600">{avgPressure}</p>
              </div>
              <div className="bg-red-50 rounded p-3 border border-red-200">
                <p className="text-red-700 text-xs font-mono">PEAK</p>
                <p className="text-2xl font-bold text-red-600">{Math.max(...pressureTrend)}</p>
              </div>
              <div className="bg-cyan-50 rounded p-3 border border-cyan-200">
                <p className="text-cyan-700 text-xs font-mono">MINIMUM</p>
                <p className="text-2xl font-bold text-cyan-600">{Math.min(...pressureTrend)}</p>
              </div>
            </div>
          </div>

          {/* Panel 2: System Health Indicators */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-md">
            <h2 className="text-xl font-bold text-purple-300 mb-6 flex items-center gap-2">
              <MdDevices className="text-green-600" /> EQUIPMENT HEALTH
            </h2>
            
            <div className="space-y-4">
              {equipmentHealth.map((item, idx) => (
                <div key={idx}>
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm text-gray-700">{item.name}</p>
                    <span className={`text-sm font-bold ${item.status >= 95 ? 'text-green-600' : item.status >= 85 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {item.status}%
                    </span>
                  </div>
                  <div className="bg-gray-100 rounded-full h-2 overflow-hidden border border-gray-200">
                    <div 
                      className={`h-full ${item.status >= 95 ? 'bg-gradient-to-r from-green-500 to-green-600' : item.status >= 85 ? 'bg-gradient-to-r from-yellow-500 to-yellow-600' : 'bg-gradient-to-r from-red-500 to-red-600'}`}
                      style={{ width: `${item.status}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* System Status */}
            <div className="mt-6 pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-500 font-mono mb-2">SYSTEM STATUS</p>
              <p className="text-green-600 font-bold text-lg">✓ OPERATIONAL</p>
            </div>
          </div>
        </div>

        {/* Middle Grid - 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Panel 3: Soldier Deployment */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-blue-600 flex items-center gap-2">
                <MdLocationOn className="text-cyan-600" /> DEPLOYMENT STATUS
              </h2>
              <button
                onClick={() => setIsLiveTrackingOpen(true)}
                className="px-3 py-1 bg-cyan-600 hover:bg-cyan-700 rounded text-xs font-bold text-white flex items-center gap-1 transition-all"
              >
                <MdLocationOn className="text-sm" /> Live Map
              </button>
            </div>
            
            <div className="space-y-3">
              {apiSoldiers.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">No soldiers in database</p>
              ) : apiSoldiers.slice(0, 4).map((soldier) => (
                <div key={soldier._id} className="flex items-center justify-between bg-gray-50 rounded p-3 border-l-2 border-blue-500 hover:bg-gray-100 transition-all">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={`w-3 h-3 rounded-full flex-shrink-0 ${soldier.status === 'safe' ? 'bg-green-600' : 'bg-red-600'}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-800">{soldier.name}</p>
                      <p className="text-xs text-gray-600">{soldier.pressure} kPa · {soldier.unit}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-mono font-bold ml-2 ${soldier.status === 'safe' ? 'text-green-600' : 'text-red-600'}`}>
                    {soldier.status === 'safe' ? '●' : '◆'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Panel 4: Zone Status */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-md">
            <h2 className="text-xl font-bold text-blue-600 mb-4 flex items-center gap-2">
              <MdSignalCellularAlt className="text-orange-600" /> ZONE COVERAGE
            </h2>
            
            <div className="space-y-3">
              {zones.map((zone, idx) => (
                <div key={idx} className="bg-gray-50 rounded p-3 border border-gray-200 hover:bg-gray-100 transition-all">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-bold text-gray-800">{zone.name}</p>
                    <span className={`text-xs font-mono ${zone.alerts > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {zone.alerts > 0 ? '⚠' : '✓'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 space-y-1">
                    <p>Soldiers: <span className="text-blue-600 font-semibold">{zone.soldiers}</span></p>
                    <p>Alerts: <span className={zone.alerts > 0 ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>{zone.alerts}</span></p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Panel 5: Critical Alerts */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-md">
            <h2 className="text-xl font-bold text-blue-600 mb-4 flex items-center gap-2">
              <MdWarningAmber className="text-red-600" /> CRITICAL ALERTS ({stats.alerts})
            </h2>
            
            <div className="space-y-3">
              {apiAlerts.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">✅ No critical alerts</p>
              ) : apiAlerts.map((alert) => (
                <div key={alert._id} className="bg-red-50 rounded p-3 border border-red-200 hover:bg-red-100 transition-all">
                  <p className="text-sm font-bold text-red-700">{alert.soldierName}</p>
                  <p className="text-xs text-red-600 mt-1">{alert.message}</p>
                  <p className="text-xs text-red-500 mt-2 font-mono">{new Date(alert.createdAt).toLocaleTimeString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Panel - Mission Analytics */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-md">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-blue-600 flex items-center gap-2">
              <MdHistory className="text-purple-600" /> MISSION ANALYTICS & PERFORMANCE
            </h2>
            <button
              onClick={handleRefresh}
              className={`px-3 py-1 rounded text-sm flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white transition-all ${isRefreshing ? 'animate-spin' : ''}`}
            >
              <MdRefresh /> Refresh
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {[
              { label: 'MISSION EFFICIENCY', value: `${analytics.missionEfficiency}%`, color: 'from-cyan-500 to-blue-600' },
              { label: 'AVG RESPONSE TIME', value: analytics.responseTime, color: 'from-purple-500 to-pink-600' },
              { label: 'COVERAGE AREA', value: analytics.coverageArea, color: 'from-green-500 to-emerald-600' },
              { label: 'DETECTION RATE', value: analytics.detectionRate, color: 'from-yellow-500 to-orange-600' },
            ].map((metric, idx) => (
              <div key={idx} className="bg-gray-50 rounded p-4 border border-gray-200 hover:bg-gray-100 transition-all">
                <p className="text-xs text-gray-600 font-mono tracking-wider mb-3">{metric.label}</p>
                <p className={`text-4xl font-bold bg-gradient-to-r ${metric.color} bg-clip-text text-transparent`}>
                  {metric.value}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom Status Bar */}
          <div className="pt-6 border-t border-gray-200 flex flex-wrap items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <MdBatteryChargingFull className="text-green-600 text-xl" />
              <span className="text-gray-700">Power: <span className="text-green-600 font-bold">98%</span></span>
            </div>
            <div className="flex items-center gap-2">
              <MdWifi className="text-cyan-600 text-xl" />
              <span className="text-gray-700">Network: <span className="text-cyan-600 font-bold">Connected</span></span>
            </div>
            <div className="flex items-center gap-2">
              <MdThermostat className="text-orange-600 text-xl" />
              <span className="text-gray-700">Temp: <span className="text-orange-600 font-bold">34°C</span></span>
            </div>
            <div className="ml-auto flex items-center gap-2 text-blue-600">
              <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse" />
              <span className="font-mono text-xs">LIVE MONITORING</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Tracking Modal */}
      <LiveTrackingModal isOpen={isLiveTrackingOpen} onClose={() => setIsLiveTrackingOpen(false)} />
    </main>
  );
};

export default Dashboard;
