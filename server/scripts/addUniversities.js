// Adds real Lahore universities to the company; names already in the list are left unchanged
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import University from '../src/models/University.js';
import User from '../src/models/User.js';

// [name, address] from public listings; the admin should confirm the exact gate
const universities = [
  ['Superior University', '17 km Raiwind Road, Kot Araian, Lahore'],
  ['University of Central Punjab', '1 Khayaban-e-Jinnah Road, Johar Town, Lahore'],
  ['University of Management and Technology', 'C-II, Block C2, Phase 1, Johar Town, Lahore'],
  ['The University of Lahore', '1 km Defence Road, near Bhuptian Chowk, Lahore'],
  ['University of the Punjab', 'Quaid-e-Azam Campus, Canal Road, Lahore'],
  ['University of Engineering and Technology', 'G.T. Road, Lahore'],
  ['Government College University', 'Katchery Road, Lahore'],
  ['Lahore University of Management Sciences', 'DHA, Lahore Cantt'],
  ['Forman Christian College University', 'Zahoor Elahi Road, Gulberg III, Lahore'],
  ['Lahore College for Women University', 'Jail Road, Lahore'],
  ['Kinnaird College for Women University', '93 Jail Road, G.O.R. I, Lahore'],
  ['FAST National University', 'Block B, Faisal Town, Lahore'],
  ['University of Veterinary and Animal Sciences', 'Outfall Road, Lahore'],
  ['Minhaj University Lahore', 'Township, Lahore'],
  ['Beaconhouse National University', '13 km off Thokar Niaz Baig, Raiwind Road, Lahore'],
];

try {
  await connectDB();
  const admin = await User.findOne({ role: 'admin' });
  if (!admin) throw new Error('Run create-admin first');
  const { companyId } = admin;

  // $setOnInsert writes only when the name is new, so running twice is safe
  const result = await University.bulkWrite(
    universities.map(([name, address]) => ({
      updateOne: { filter: { companyId, name }, update: { $setOnInsert: { address } }, upsert: true },
    }))
  );
  console.log(`Added ${result.upsertedCount} universities`);
} catch (err) {
  console.error('Failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
