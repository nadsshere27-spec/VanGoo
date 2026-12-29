// Run once to create the company and its first admin (there is no public signup)
import readline from 'node:readline/promises';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import Company from '../src/models/Company.js';
import User from '../src/models/User.js';
import { hashPassword } from '../src/utils/password.js';
import { buildUsername } from '../src/utils/username.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

try {
  await connectDB();

  // Stop if this script was already used
  if (await User.exists({ role: 'admin' })) {
    throw new Error('An admin already exists');
  }

  const companyName = await rl.question('Company name: ');
  const code = (await rl.question('Company code (2-6 letters/numbers): ')).trim().toLowerCase();
  const name = await rl.question('Admin full name: ');
  const password = await rl.question('Admin password (8 or more characters): ');

  if (password.length < 8) throw new Error('Password is too short');
  const username = buildUsername(code, 'admin');

  // Reuse the company if an earlier run created it but failed later
  const company =
    (await Company.findOne({ code })) ?? (await Company.create({ name: companyName, code }));

  await User.create({
    companyId: company._id,
    name,
    username,
    passwordHash: await hashPassword(password),
    role: 'admin',
    mustChangePassword: false, // the admin chose this password personally
  });

  console.log(`Admin created. Username: ${username}`);
} catch (err) {
  console.error('Failed:', err.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
