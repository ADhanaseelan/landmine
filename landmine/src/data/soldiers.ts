export interface Soldier {
  id: string;
  name: string;
  rank: string;
  unit: string;
  sensorId: string;
  pressure: number;
  status: 'safe' | 'alert';
  lastUpdated: string;
}

export const soldierData: Soldier[] = [
  {
    id: '001',
    name: 'Soldier 001',
    rank: 'Private',
    unit: 'Alpha',
    sensorId: 'SENS-001',
    pressure: 12.3,
    status: 'safe',
    lastUpdated: '2 min ago',
  },
  {
    id: '002',
    name: 'Soldier 002',
    rank: 'Corporal',
    unit: 'Bravo',
    sensorId: 'SENS-002',
    pressure: 15.7,
    status: 'safe',
    lastUpdated: '3 min ago',
  },
  {
    id: '003',
    name: 'Soldier 003',
    rank: 'Sergeant',
    unit: 'Charlie',
    sensorId: 'SENS-003',
    pressure: 45.2,
    status: 'alert',
    lastUpdated: '1 min ago',
  },
  {
    id: '004',
    name: 'Soldier 004',
    rank: 'Private',
    unit: 'Delta',
    sensorId: 'SENS-004',
    pressure: 18.1,
    status: 'safe',
    lastUpdated: '4 min ago',
  },
  {
    id: '005',
    name: 'Soldier 005',
    rank: 'Corporal',
    unit: 'Echo',
    sensorId: 'SENS-005',
    pressure: 11.9,
    status: 'safe',
    lastUpdated: '2 min ago',
  },
  {
    id: '006',
    name: 'Soldier 006',
    rank: 'Lieutenant',
    unit: 'Foxtrot',
    sensorId: 'SENS-006',
    pressure: 52.8,
    status: 'alert',
    lastUpdated: '1 min ago',
  },
];

export const getSoldierStats = () => {
  const total = soldierData.length;
  const safe = soldierData.filter(s => s.status === 'safe').length;
  const alerts = soldierData.filter(s => s.status === 'alert').length;
  
  return { total, safe, alerts };
};
