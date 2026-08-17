import React, { useState, useEffect, useMemo } from 'react';
import { MdHistory, MdFilterList, MdRefresh } from 'react-icons/md';
import { historyApi, type ApiHistoryRecord } from '../services/api';

const History: React.FC = () => {
  const [records, setRecords]   = useState<ApiHistoryRecord[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate]     = useState('');
  const [stats, setStats] = useState({ totalRecords: 0, safeEvents: 0, alertEvents: 0 });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const fetchHistory = async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      const res = await historyApi.getAll({ page, limit: 50 });
      setRecords(res.data);
      setStats(res.stats);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err.message || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(); }, []);

  // Client-side date filter
  const filteredRecords = useMemo(() => {
    return records.filter(record => {
      const recordDate = new Date(record.createdAt).toISOString().split('T')[0];
      if (startDate && recordDate < startDate) return false;
      if (endDate && recordDate > endDate) return false;
      return true;
    });
  }, [records, startDate, endDate]);

  const formatDateTime = (iso: string) => {
    try { return new Date(iso).toLocaleString(); } catch { return iso; }
  };

  return (
    <div className="w-full h-full p-5 md:p-8 bg-gray-100">
      <div className="flex justify-between items-start mb-2">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 m-0 mb-2 flex items-center gap-2">
            <MdHistory className="text-purple-600" /> History
          </h1>
          <p className="text-gray-600 m-0 mb-4">Historical data and event logs</p>
        </div>
        <button
          onClick={() => fetchHistory()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-bold flex items-center gap-2 transition-all shadow-md"
        >
          <MdRefresh className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Records', value: stats.totalRecords, color: 'blue' },
          { label: 'Safe Events',   value: stats.safeEvents,   color: 'green' },
          { label: 'Alert Events',  value: stats.alertEvents,  color: 'red' },
        ].map(s => (
          <div key={s.label} className={`bg-white rounded-lg p-4 shadow-sm border-l-4 border-${s.color}-500`}>
            <p className={`text-2xl font-bold text-${s.color}-600`}>{s.value}</p>
            <p className="text-xs text-gray-500 font-mono uppercase">{s.label}</p>
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-4 bg-amber-50 border border-amber-300 rounded-lg text-sm flex items-start gap-3">
          <span className="text-amber-500 text-xl flex-shrink-0">⚠️</span>
          <div className="flex-1">
            <p className="font-bold text-amber-800">Backend not connected — cannot load history</p>
            <p className="text-amber-700 text-xs mt-1">{error}</p>
            <p className="text-amber-600 text-xs mt-1">
              Fix: Set your real <strong>MONGODB_URI</strong> in <code className="bg-amber-100 px-1 rounded">backend/.env</code> then run <code className="bg-amber-100 px-1 rounded">npm run dev</code>.
            </p>
          </div>
          <button onClick={() => fetchHistory()} className="flex-shrink-0 text-xs bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded font-semibold transition-colors">
            Retry
          </button>
        </div>
      )}

      <div className="bg-white p-6 rounded-lg shadow-md">
        {/* Filter Section */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          />
          <input
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          />
          <button
            onClick={() => { setStartDate(''); setEndDate(''); }}
            className="bg-blue-600 text-white px-6 py-2 rounded-md font-bold hover:bg-blue-700 transition-colors whitespace-nowrap flex items-center gap-2 justify-center"
          >
            <MdFilterList /> Clear Filter
          </button>
        </div>

        {/* Loading skeleton */}
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    {['Date & Time', 'Soldier', 'Event Type', 'Pressure Level', 'Status'].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-bold text-gray-800 border-b-2 border-gray-300 text-sm">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-gray-500">No records found</td>
                    </tr>
                  ) : filteredRecords.map(record => (
                    <tr key={record._id} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-600 text-sm">{formatDateTime(record.createdAt)}</td>
                      <td className="px-4 py-3 text-gray-600 text-sm font-medium">
                        {record.soldierName || record.soldierID}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-sm">{record.eventType}</td>
                      <td className="px-4 py-3 text-gray-600 text-sm font-mono">{record.pressureLevel}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          record.status === 'Safe' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                        }`}>
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => fetchHistory(p)}
                    className={`w-8 h-8 rounded text-sm font-bold transition-colors ${
                      p === pagination.page ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default History;
