/**
 * Seed Script — populates MongoDB Atlas with initial sample data.
 * Run with: npm run seed
 */
require('dotenv').config();
const mongoose  = require('mongoose');
const connectDB = require('../config/db');

const Soldier       = require('../models/Soldier');
const Alert         = require('../models/Alert');
const History       = require('../models/History');
const Settings      = require('../models/Settings');
const SensorReading = require('../models/SensorReading');

const soldiers = [
  {
    name: 'Arun Kumar',       soldierId: 'SOLD-001', rank: 'Private',    email: 'arun@army.mil',    phone: '+91-9800001111',
    unit: 'Alpha',  deploymentZone: 'Zone-North', trainingLevel: 'Advanced',
    sensorId: 'SENS-001', deviceModel: 'MDS-3000', serialNumber: 'SN-2026-0001', calibrationDate: new Date('2026-01-15'),
    initialPressure: 12.3, location: { latitude: 13.0870, longitude: 80.2750 },
    bloodType: 'O+', medicalStatus: 'Fit',
    emergencyContact: { name: 'Priya Kumar', phone: '+91-9800001112' },
    pressure: 12.3, status: 'safe',
  },
  {
    name: 'Rajan Selvam',     soldierId: 'SOLD-002', rank: 'Corporal',   email: 'rajan@army.mil',   phone: '+91-9800002222',
    unit: 'Bravo', deploymentZone: 'Zone-South', trainingLevel: 'Intermediate',
    sensorId: 'SENS-002', deviceModel: 'MDS-2000', serialNumber: 'SN-2026-0002', calibrationDate: new Date('2026-02-10'),
    initialPressure: 15.7, location: { latitude: 13.0780, longitude: 80.2690 },
    bloodType: 'A+', medicalStatus: 'Fit',
    emergencyContact: { name: 'Meena Selvam', phone: '+91-9800002223' },
    pressure: 15.7, status: 'safe',
  },
  {
    name: 'Karthik Raj',      soldierId: 'SOLD-003', rank: 'Sergeant',   email: 'karthik@army.mil', phone: '+91-9800003333',
    unit: 'Charlie', deploymentZone: 'Zone-East', trainingLevel: 'Expert',
    sensorId: 'SENS-003', deviceModel: 'MDS-4000', serialNumber: 'SN-2026-0003', calibrationDate: new Date('2026-01-20'),
    initialPressure: 45.2, location: { latitude: 13.0850, longitude: 80.2800 },
    bloodType: 'B+', medicalStatus: 'Restricted',
    emergencyContact: { name: 'Deepa Raj', phone: '+91-9800003334' },
    pressure: 45.2, status: 'alert',
  },
  {
    name: 'Vijay Mohan',      soldierId: 'SOLD-004', rank: 'Private',    email: 'vijay@army.mil',   phone: '+91-9800004444',
    unit: 'Delta', deploymentZone: 'Zone-West', trainingLevel: 'Basic',
    sensorId: 'SENS-004', deviceModel: 'LR-Pro',   serialNumber: 'SN-2026-0004', calibrationDate: new Date('2026-03-01'),
    initialPressure: 18.1, location: { latitude: 13.0820, longitude: 80.2650 },
    bloodType: 'AB+', medicalStatus: 'Fit',
    emergencyContact: { name: 'Kavitha Mohan', phone: '+91-9800004445' },
    pressure: 18.1, status: 'safe',
  },
  {
    name: 'Senthil Nathan',   soldierId: 'SOLD-005', rank: 'Corporal',   email: 'senthil@army.mil', phone: '+91-9800005555',
    unit: 'Echo',  deploymentZone: 'Zone-North', trainingLevel: 'Advanced',
    sensorId: 'SENS-005', deviceModel: 'MDS-3000', serialNumber: 'SN-2026-0005', calibrationDate: new Date('2026-02-20'),
    initialPressure: 11.9, location: { latitude: 13.0900, longitude: 80.2720 },
    bloodType: 'O-', medicalStatus: 'Fit',
    emergencyContact: { name: 'Suba Nathan', phone: '+91-9800005556' },
    pressure: 11.9, status: 'safe',
  },
  {
    name: 'Dinesh Prabhu',    soldierId: 'SOLD-006', rank: 'Lieutenant', email: 'dinesh@army.mil',  phone: '+91-9800006666',
    unit: 'Foxtrot', deploymentZone: 'Zone-South', trainingLevel: 'Expert',
    sensorId: 'SENS-006', deviceModel: 'MDS-4000', serialNumber: 'SN-2026-0006', calibrationDate: new Date('2026-01-30'),
    initialPressure: 52.8, location: { latitude: 13.0760, longitude: 80.2710 },
    bloodType: 'A-', medicalStatus: 'Under Review',
    emergencyContact: { name: 'Anitha Prabhu', phone: '+91-9800006667' },
    pressure: 52.8, status: 'alert',
  },
];

const alerts = [
  { title: 'High Pressure Detected', message: 'Karthik Raj: Pressure Level 45.2 kPa - CRITICAL', type: 'critical', soldierID: 'SOLD-003', soldierName: 'Karthik Raj',   pressureLevel: 45.2 },
  { title: 'High Pressure Detected', message: 'Dinesh Prabhu: Pressure Level 52.8 kPa - CRITICAL', type: 'critical', soldierID: 'SOLD-006', soldierName: 'Dinesh Prabhu', pressureLevel: 52.8 },
  { title: 'Alert Resolved',         message: 'Arun Kumar: Pressure normalized',                    type: 'resolved', soldierID: 'SOLD-001', soldierName: 'Arun Kumar',    pressureLevel: 12.3, resolvedAt: new Date(), resolvedBy: 'Operator' },
];

const historyRecords = [
  { soldierID: 'SOLD-001', soldierName: 'Arun Kumar',    eventType: 'Pressure Check',     pressureLevel: '12.3 kPa', pressureValue: 12.3, status: 'Safe' },
  { soldierID: 'SOLD-003', soldierName: 'Karthik Raj',   eventType: 'High Pressure Alert', pressureLevel: '45.2 kPa', pressureValue: 45.2, status: 'Alert' },
  { soldierID: 'SOLD-002', soldierName: 'Rajan Selvam',  eventType: 'Pressure Check',     pressureLevel: '15.7 kPa', pressureValue: 15.7, status: 'Safe' },
  { soldierID: 'SOLD-004', soldierName: 'Vijay Mohan',   eventType: 'Pressure Check',     pressureLevel: '18.1 kPa', pressureValue: 18.1, status: 'Safe' },
  { soldierID: 'SOLD-005', soldierName: 'Senthil Nathan',eventType: 'Pressure Check',     pressureLevel: '11.9 kPa', pressureValue: 11.9, status: 'Safe' },
  { soldierID: 'SOLD-006', soldierName: 'Dinesh Prabhu', eventType: 'High Pressure Alert', pressureLevel: '52.8 kPa', pressureValue: 52.8, status: 'Alert' },
];

async function seed() {
  await connectDB();
  console.log('\n🌱 Seeding database...\n');

  // Clear existing
  await Promise.all([
    Soldier.deleteMany({}),
    Alert.deleteMany({}),
    History.deleteMany({}),
    SensorReading.deleteMany({}),
  ]);
  console.log('🗑️  Cleared existing data');

  // Insert soldiers
  await Soldier.insertMany(soldiers);
  console.log(`✅ Inserted ${soldiers.length} soldiers`);

  // Insert alerts
  await Alert.insertMany(alerts);
  console.log(`✅ Inserted ${alerts.length} alerts`);

  // Insert history
  await History.insertMany(historyRecords);
  console.log(`✅ Inserted ${historyRecords.length} history records`);

  // Upsert settings singleton
  await Settings.findByIdAndUpdate(
    'system-settings',
    { alertThreshold: 40, updateInterval: 5, notifications: true, darkMode: false, sensorHealth: 98, lastSyncTime: new Date() },
    { upsert: true, new: true }
  );
  console.log('✅ Settings initialized');

  console.log('\n✨ Seed complete!\n');
  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
