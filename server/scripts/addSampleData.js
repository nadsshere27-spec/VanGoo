// Adds example vans, drivers, 7:00 trips and students, then gives each student a van.
// Area names are real; every person, phone number and house number is made up (TEC-10).
import readline from 'node:readline/promises';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { assign, giveVan } from '../src/controllers/trip.controller.js';
import Company from '../src/models/Company.js';
import DriverProfile from '../src/models/DriverProfile.js';
import Route from '../src/models/Route.js';
import StudentProfile from '../src/models/StudentProfile.js';
import Trip from '../src/models/Trip.js';
import University from '../src/models/University.js';
import User from '../src/models/User.js';
import Vehicle from '../src/models/Vehicle.js';
import { hashPassword } from '../src/utils/password.js';
import { buildUsername } from '../src/utils/username.js';

// Example records must never reach the live database
if (process.env.NODE_ENV === 'production') throw new Error('Not allowed in production');

const areas = ['Civil Lines', 'Housing Colony', 'Qazi Park', 'Joianwala Road', 'College Road', 'Rehman City', 'Sharaqpur Road', 'Gujranwala Road'];
const first = ['Ali', 'Fatima', 'Usman', 'Maryam', 'Bilal', 'Zainab', 'Hassan', 'Iqra', 'Saad', 'Hira'];
const last = ['Raza', 'Malik', 'Butt', 'Sheikh'];
const driverNames = ['Akram Ali', 'Rashid Mehmood', 'Nadeem Abbas', 'Tariq Javed'];

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// Returns the account with this username, creating it and its profile if needed
async function account(base, short, name, role, Profile, details) {
  const username = buildUsername(base.code, short);
  const found = await User.findOne({ username });
  if (found) return found;
  const { companyId, passwordHash } = base;
  return mongoose.connection.transaction(async (session) => {
    const [user] = await User.create([{ companyId, name, username, passwordHash, role }], { session });
    await Profile.create([{ ...details, companyId, userId: user._id }], { session });
    return user;
  }).then(() => User.findOne({ username }));
}

try {
  await connectDB();
  const admin = await User.findOne({ role: 'admin' });
  if (!admin) throw new Error('Run create-admin first');
  const { companyId } = admin;
  const unis = await University.find({ companyId, isActive: true, name: { $ne: 'Example University' } }).limit(4);
  if (unis.length < 4) throw new Error('Run scripts/addUniversities.js first');
  const password = await rl.question('Temporary password for sample accounts (8 or more): ');
  if (password.length < 8 || Buffer.byteLength(password) > 72) throw new Error('Password must be 8 to 72 characters');
  const base = { companyId, code: (await Company.findById(companyId)).code, passwordHash: await hashPassword(password) };

  const route = await Route.findOneAndUpdate(
    { companyId },
    { $setOnInsert: { name: 'Sheikhupura - Lahore', homeArea: 'Sheikhupura', destinationArea: 'Lahore' } },
    { upsert: true, new: true }
  );
  for (const [i, name] of driverNames.entries()) {
    const driver = await account(base, `driver${i + 1}`, name, 'driver', DriverProfile, { contactNumber: `0300-000010${i}` });
    const plateNumber = `DEMO-${i + 1}`;
    const vehicle = (await Vehicle.findOne({ companyId, plateNumber }))
      ?? (await Vehicle.create({ companyId, plateNumber, type: 'van', seats: 12 }));
    if (!(await Trip.exists({ companyId, vehicleId: vehicle._id }))) {
      await Trip.create({ companyId, routeId: route._id, direction: 'to_university', departureTime: '07:00', endTime: '08:30',
        vehicleId: vehicle._id, driverId: driver._id, operatingDays: [1, 2, 3, 4, 5, 6] });
    }
  }

  // 40 students: 10 per university; each university draws from two areas
  const trips = await Trip.find({ companyId, vehicleId: { $in: await Vehicle.find({ companyId, plateNumber: /^DEMO-/ }).distinct('_id') } }).sort('createdAt');
  for (let i = 0; i < 40; i++) {
    const u = Math.floor(i / 10);
    const area = areas[u * 2 + (i % 2)];
    const student = await account(base, `student${String(i + 1).padStart(2, '0')}`, `${first[i % 10]} ${last[u]}`, 'student', StudentProfile, {
      universityId: unis[u]._id, area, contactNumber: `0300-00002${String(i).padStart(2, '0')}`,
      homeAddress: `House ${i + 11}, ${area}, Sheikhupura`,
    });
    // The first of each group opens its own van; the rest follow the normal rules
    try {
      if (i % 10 === 0) await assign(admin, trips[u], student._id);
      else await giveVan(admin, student._id, 'to_university', '07:00');
    } catch (err) {
      console.log(`${student.username}: ${err.message}`);
    }
  }
  console.log('Done: 4 vans, 4 drivers, 40 students');
} catch (err) {
  console.error('Failed:', err.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
