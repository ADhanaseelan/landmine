const Database = require('better-sqlite3');
const path     = require('node:path');
const { app }  = require('electron');

// Store DB in user's AppData so it persists across app updates
const dbPath = app
  ? path.join(app.getPath('userData'), 'landmine.db')
  : path.join(__dirname, 'landmine.db');

const db = new Database(dbPath);

// Enable WAL for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Create Tables ─────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS soldiers (
    id               TEXT PRIMARY KEY,
    soldier_id       TEXT UNIQUE NOT NULL,
    name             TEXT NOT NULL,
    rank             TEXT NOT NULL,
    email            TEXT NOT NULL,
    phone            TEXT NOT NULL,
    unit             TEXT NOT NULL,
    deployment_zone  TEXT NOT NULL,
    training_level   TEXT NOT NULL,
    sensor_id        TEXT UNIQUE NOT NULL,
    device_model     TEXT NOT NULL,
    serial_number    TEXT NOT NULL,
    calibration_date TEXT NOT NULL,
    initial_pressure REAL DEFAULT 0,
    latitude         REAL DEFAULT 0,
    longitude        REAL DEFAULT 0,
    blood_type       TEXT NOT NULL,
    medical_status   TEXT NOT NULL,
    emergency_name   TEXT NOT NULL,
    emergency_phone  TEXT NOT NULL,
    pressure         REAL DEFAULT 0,
    status           TEXT DEFAULT 'safe',
    is_active        INTEGER DEFAULT 1,
    last_updated     TEXT DEFAULT (datetime('now')),
    created_at       TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id             TEXT PRIMARY KEY,
    title          TEXT NOT NULL,
    message        TEXT NOT NULL,
    type           TEXT DEFAULT 'critical',
    soldier_id     TEXT NOT NULL,
    soldier_name   TEXT,
    pressure_level REAL DEFAULT 0,
    resolved_at    TEXT DEFAULT NULL,
    resolved_by    TEXT DEFAULT NULL,
    created_at     TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS history (
    id             TEXT PRIMARY KEY,
    soldier_id     TEXT NOT NULL,
    soldier_name   TEXT NOT NULL,
    event_type     TEXT NOT NULL,
    pressure_level TEXT,
    pressure_value REAL,
    status         TEXT DEFAULT 'Safe',
    notes          TEXT DEFAULT '',
    created_at     TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS sensor_readings (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    soldier_id      TEXT,
    sensor_id       TEXT,
    pressure        REAL,
    status          TEXT,
    latitude        REAL,
    longitude       REAL,
    created_at      TEXT DEFAULT (datetime('now'))
  );
`);

// ─── Seed default settings ─────────────────────────────────────────────────────
const insertSetting = db.prepare(
  `INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`
);
const seedSettings = db.transaction(() => {
  insertSetting.run('alertThreshold',  '40');
  insertSetting.run('updateInterval',  '5');
  insertSetting.run('notifications',   'true');
  insertSetting.run('darkMode',        'true');
  insertSetting.run('systemUptime',    '99.8%');
  insertSetting.run('lastSyncTime',    new Date().toISOString());
  insertSetting.run('databaseStatus',  'Connected');
  insertSetting.run('sensorHealth',    '98');
});
seedSettings();

module.exports = db;
