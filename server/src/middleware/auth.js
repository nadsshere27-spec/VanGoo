// Keeps the session in an HttpOnly cookie and checks it on protected routes
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const IDLE_HOURS = 8;
export const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: env.isProduction };

// Each new cookie restarts the inactivity timer
export function startSession(res, user) {
  const token = jwt.sign({ id: user.id, v: user.tokenVersion }, env.jwtSecret, {
    expiresIn: `${IDLE_HOURS}h`,
  });
  res.removeHeader('Set-Cookie'); // send only the newest session
  res.cookie('session', token, { ...cookieOptions, maxAge: IDLE_HOURS * 60 * 60 * 1000 });
}

export async function requireAuth(req, res, next) {
  let data;
  try {
    data = jwt.verify(req.cookies.session, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'Please log in');
  }

  // Read the user every time, so a suspended account loses access at once
  const user = await User.findById(data.id);
  if (!user || user.status !== 'active' || user.tokenVersion !== data.v) {
    throw new ApiError(401, 'Please log in');
  }

  // A temporary password only opens the /api/auth routes
  if (user.mustChangePassword && req.baseUrl !== '/api/auth') {
    throw new ApiError(403, 'Change your password first');
  }

  req.user = user;
  startSession(res, user);
  next();
}
