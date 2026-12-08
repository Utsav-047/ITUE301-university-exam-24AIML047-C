require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Customer = require('../models/Customer');

async function seedUsers() {
  const uri = process.env.MONGO_URI;
  await mongoose.connect(uri);

  // Remove old placeholder agent if present
  await Customer.deleteOne({ email: 'agent@swiftparcel.in' });

  const accounts = [
    {
      name: 'Utsav Patel (Agent)',
      email: 'utsavpatel788190@gmail.com',
      password: 'Utsav123',
      phone: '9876500001',
      role: 'agent',
    },
    {
      name: 'Demo Customer',
      email: 'customer@swiftparcel.in',
      password: 'Utsav123',
      phone: '9876543210',
      role: 'customer',
    },
    {
      name: 'SwiftParcel Admin',
      email: 'admin@swiftparcel.in',
      password: 'Utsav123',
      phone: '9876500000',
      role: 'admin',
    },
  ];

  for (const acc of accounts) {
    const hashedPassword = await bcrypt.hash(acc.password, 10);
    const saved = await Customer.findOneAndUpdate(
      { email: acc.email },
      { ...acc, password: hashedPassword },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    console.log(`${saved.role.toUpperCase()} ready: ${saved.email}`);
  }

  await mongoose.disconnect();
}

seedUsers().catch((err) => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
