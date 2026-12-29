import bcrypt from 'bcryptjs';

// Only the hash is stored; 12 rounds makes guessing slow
export const hashPassword = (plain) => bcrypt.hash(plain, 12);
export const comparePassword = (plain, hash) => bcrypt.compare(plain, hash);
