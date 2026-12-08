require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Customer = require('../models/Customer');

async function seedAgent() {
  const uri = process.env.MONGO_URI;
  await mongoose.connect(uri);

  const email = 'agent@swiftparcel.in';
  const hashedPassword = await bcrypt.hash('Agent@123', 10);

  const agent = await Customer.findOneAndUpdate(
    { email },
    {
      name: 'SwiftParcel Agent',
      email,
      password: hashedPassword,
      phone: '9876500001',
      role: 'agent',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(`Agent ready: ${agent.email} (role: ${agent.role})`);
  await mongoose.disconnect();
}

seedAgent().catch((err) => {
  console.error('Seed agent error:', err.message);
  process.exit(1);
});
