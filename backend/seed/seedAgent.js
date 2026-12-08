require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Customer = require('../models/Customer');

async function seedAgent() {
  const uri = process.env.MONGO_URI;
  await mongoose.connect(uri);

  // Remove old placeholder agent if present
  await Customer.deleteOne({ email: 'agent@swiftparcel.in' });

  const agentEmail = 'utsavpatel788190@gmail.com';
  const hashedAgentPassword = await bcrypt.hash('Utsav123', 10);

  const agent = await Customer.findOneAndUpdate(
    { email: agentEmail },
    {
      name: 'Utsav Patel (Agent)',
      email: agentEmail,
      password: hashedAgentPassword,
      phone: '9876500001',
      role: 'agent',
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  // Also ensure a clean demo customer account exists for customer testing
  const customerEmail = 'customer@swiftparcel.in';
  const hashedCustomerPassword = await bcrypt.hash('Utsav123', 10);

  const customer = await Customer.findOneAndUpdate(
    { email: customerEmail },
    {
      name: 'Demo Customer',
      email: customerEmail,
      password: hashedCustomerPassword,
      phone: '9876543210',
      role: 'customer',
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  console.log(`Agent ready: ${agent.email} (role: ${agent.role})`);
  console.log(`Customer ready: ${customer.email} (role: ${customer.role})`);
  await mongoose.disconnect();
}

seedAgent().catch((err) => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
