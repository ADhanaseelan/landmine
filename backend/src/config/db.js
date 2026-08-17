const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('<username>')) {
      throw new Error(
        'MONGODB_URI is not set or still contains placeholder values.\n' +
        '  → Open backend/.env and paste your real MongoDB Atlas connection string.'
      );
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      appName: 'landmine-detection',
    });

    console.log(`✅ MongoDB Atlas connected`);
    console.log(`   ➜ Host : ${conn.connection.host}`);
    console.log(`   ➜ DB   : ${conn.connection.name}`);
  } catch (error) {
    console.error(`\n❌ MongoDB connection failed: ${error.message}\n`);
    process.exit(1);
  }
};

// ─── Connection Event Listeners ───────────────────────────────────────────────
mongoose.connection.on('connected', () => {
  console.log('🟢 Mongoose connection established');
});

mongoose.connection.on('error', (err) => {
  console.error(`🔴 Mongoose connection error: ${err.message}`);
});

mongoose.connection.on('disconnected', () => {
  console.warn('🟡 MongoDB disconnected — will retry automatically...');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('🔌 MongoDB connection closed on app termination');
  process.exit(0);
});

module.exports = connectDB;
