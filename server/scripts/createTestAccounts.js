// Creates one example driver and one example student so their logins can be tested
import readline from 'node:readline/promises';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import Company from '../src/models/Company.js';
import DriverProfile from '../src/models/DriverProfile.js';
import StudentProfile from '../src/models/StudentProfile.js';
import University from '../src/models/University.js';
import User from '../src/models/User.js';
import { audit } from '../src/services/audit.service.js';
import { hashPassword } from '../src/utils/password.js';
import { buildUsername } from '../src/utils/username.js';

// Example records must never reach the live database
if (process.env.NODE_ENV === 'production') throw new Error('Not allowed in production');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// Saves the login and profile together, or neither; an existing username is left alone
async function addAccount(admin, code, { role, name, short, Profile, details }, passwordHash) {
  const username = buildUsername(code, short);
  if (await User.exists({ username })) return console.log(`Already exists: ${username}`);

  const { companyId } = admin;
  await mongoose.connection.transaction(async (session) => {
    const [user] = await User.create([{ companyId, name, username, passwordHash, role }], { session });
    await Profile.create([{ ...details, companyId, userId: user._id }], { session });
    await audit(admin, 'create', user, session);
  });
  console.log(`Created ${role}: ${username}`);
}

try {
  await connectDB();
  const admin = await User.findOne({ role: 'admin' });
  if (!admin) throw new Error('Run create-admin first');
  const { code } = await Company.findById(admin.companyId);

  // Typed here so no password is ever saved in the code or on GitHub
  const password = await rl.question('Temporary password for both (8 or more characters): ');
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new Error('Password must be 8 to 72 characters');
  }
  const passwordHash = await hashPassword(password);

  // A student must belong to a university, so make one example first
  const uni = { companyId: admin.companyId, name: 'Example University' };
  const university =
    (await University.findOne(uni)) ?? (await University.create({ ...uni, address: 'Lahore' }));

  await addAccount(admin, code, {
    role: 'driver', name: 'Imran Ahmed', short: 'imran', Profile: DriverProfile,
    details: { contactNumber: '0300-0000001' },
  }, passwordHash);

  await addAccount(admin, code, {
    role: 'student', name: 'Ayesha Khan', short: 'ayesha', Profile: StudentProfile,
    details: { universityId: university._id, contactNumber: '0300-0000002', homeAddress: 'Example street, Sheikhupura' },
  }, passwordHash);
} catch (err) {
  console.error('Failed:', err.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
