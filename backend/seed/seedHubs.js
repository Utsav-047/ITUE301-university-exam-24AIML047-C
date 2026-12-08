require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('../models/Hub');

const SEED_HUBS = [
  { name: 'Anand Central Hub', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Vadodara Express Hub', city: 'Vadodara', pincode: '390001', isOperational: true },
  { name: 'Surat South Hub', city: 'Surat', pincode: '395001', isOperational: false },
];

async function seed() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/swiftparcel';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for seeding...');

  await Hub.deleteMany({});
  const inserted = await Hub.insertMany(SEED_HUBS);
  console.log(`Seeded ${inserted.length} hubs.`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
