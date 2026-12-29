// Login, logout, current user and password change
import User from '../models/User.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import { cookieOptions, startSession } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';

// Compared against when a username is unknown, so both failures take similar time
const dummyHash = await hashPassword('no-such-user');

// Only these fields ever leave the server
const publicUser = ({ id, name, username, role, mustChangePassword }) => ({
  id,
  name,
  username,
  role,
  mustChangePassword,
});

// Rejects objects (blocks query injection); bcrypt reads only 72 bytes
const isText = (value) => typeof value === 'string' && value && Buffer.byteLength(value) <= 72;

export async function login(req, res) {
  const { username, password } = req.body ?? {};
  if (!isText(username) || !isText(password)) {
    throw new ApiError(400, 'Enter your username and password');
  }

  const user = await User.findOne({ username: username.trim().toLowerCase() }).select('+passwordHash');
  const matches = await comparePassword(password, user?.passwordHash ?? dummyHash);
  if (!user || !matches || user.status !== 'active') {
    throw new ApiError(401, 'Wrong username or password');
  }

  startSession(res, user);
  res.json({ user: publicUser(user) });
}

export const me = (req, res) => res.json({ user: publicUser(req.user) });

// Ends the session on every device
export async function logout(req, res) {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  res.clearCookie('session', cookieOptions).status(204).end();
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!isText(currentPassword) || !isText(newPassword) || newPassword.length < 8) {
    throw new ApiError(400, 'New password must be 8 to 72 characters');
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'Choose a different password');
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await comparePassword(currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'Current password is wrong');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.tokenVersion += 1;
  await user.save();

  startSession(res, user); // keeps this device logged in
  res.json({ user: publicUser(user) });
}
