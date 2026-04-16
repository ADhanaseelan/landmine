export interface Alert {
  id: number;
  title: string;
  time: string;
  message: string;
  type: 'critical' | 'resolved';
  soldierID: string;
  pressureLevel: number;
}

export const alertsData: Alert[] = [
  {
    id: 1,
    title: 'High Pressure Detected',
    time: '14:22:15',
    message: 'Soldier 003: Pressure Level 45.2 kPa - CRITICAL',
    type: 'critical',
    soldierID: '003',
    pressureLevel: 45.2,
  },
  {
    id: 2,
    title: 'High Pressure Detected',
    time: '14:31:42',
    message: 'Soldier 006: Pressure Level 52.8 kPa - CRITICAL',
    type: 'critical',
    soldierID: '006',
    pressureLevel: 52.8,
  },
  {
    id: 3,
    title: 'Alert Resolved',
    time: '13:45:00',
    message: 'Soldier 001: Pressure normalized',
    type: 'resolved',
    soldierID: '001',
    pressureLevel: 12.3,
  },
];

export const getAlertStats = () => {
  const critical = alertsData.filter(a => a.type === 'critical').length;
  const resolved = alertsData.filter(a => a.type === 'resolved').length;
  
  return { critical, resolved, total: alertsData.length };
};
