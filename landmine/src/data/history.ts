export interface HistoryRecord {
  id: number;
  dateTime: string;
  soldierID: string;
  eventType: string;
  pressureLevel: string;
  status: 'Safe' | 'Alert';
}

export const historyData: HistoryRecord[] = [
  {
    id: 1,
    dateTime: '2026-04-15 14:30:20',
    soldierID: 'Soldier 001',
    eventType: 'Pressure Check',
    pressureLevel: '12.3 kPa',
    status: 'Safe',
  },
  {
    id: 2,
    dateTime: '2026-04-15 14:25:15',
    soldierID: 'Soldier 003',
    eventType: 'High Pressure Alert',
    pressureLevel: '45.2 kPa',
    status: 'Alert',
  },
  {
    id: 3,
    dateTime: '2026-04-15 14:20:00',
    soldierID: 'Soldier 002',
    eventType: 'Pressure Check',
    pressureLevel: '15.7 kPa',
    status: 'Safe',
  },
  {
    id: 4,
    dateTime: '2026-04-15 14:15:45',
    soldierID: 'Soldier 004',
    eventType: 'Pressure Check',
    pressureLevel: '18.1 kPa',
    status: 'Safe',
  },
  {
    id: 5,
    dateTime: '2026-04-15 14:10:30',
    soldierID: 'Soldier 005',
    eventType: 'Pressure Check',
    pressureLevel: '11.9 kPa',
    status: 'Safe',
  },
  {
    id: 6,
    dateTime: '2026-04-15 14:05:15',
    soldierID: 'Soldier 006',
    eventType: 'High Pressure Alert',
    pressureLevel: '52.8 kPa',
    status: 'Alert',
  },
];

export const getHistoryStats = () => {
  const totalRecords = historyData.length;
  const safeEvents = historyData.filter(r => r.status === 'Safe').length;
  const alertEvents = historyData.filter(r => r.status === 'Alert').length;
  
  return { totalRecords, safeEvents, alertEvents };
};
