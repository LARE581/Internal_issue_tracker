import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { User } from '../models/User.js';

/**
 * Ensures at least the default ADMIN user exists in MongoDB.
 * Safe to call repeatedly (idempotent).
 */
export async function ensureDefaultAdmin() {
  const existingAdmin = await User.findOne({ email: env.adminEmail.toLowerCase() });
  if (!existingAdmin) {
    await User.create({
      name: env.adminName,
      email: env.adminEmail.toLowerCase(),
      password: env.adminPassword,
      role: ROLES.ADMIN,
    });
    return true;
  }
  return false;
}

async function runSeed() {
  await connectDB(env.mongodbUri);
  const createdAdmin = await ensureDefaultAdmin();

  const sampleEmployeeEmail = 'employee@company.com';
  const existingEmployee = await User.findOne({ email: sampleEmployeeEmail });
  let createdEmployee = false;
  if (!existingEmployee) {
    await User.create({
      name: 'Demo Employee',
      email: sampleEmployeeEmail,
      password: 'Employee@123',
      role: ROLES.EMPLOYEE,
    });
    createdEmployee = true;
  }

  console.log(`Seed complete: admin=${createdAdmin ? 'created' : 'exists'}, sampleEmployee=${createdEmployee ? 'created' : 'exists'}`);
  await mongoose.disconnect();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runSeed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
