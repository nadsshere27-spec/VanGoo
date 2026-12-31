// Blocks database-operator tricks and changes sent from other websites
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

// Keys such as $ne or a.b must never reach a database query
const unsafe = (value) =>
  value !== null && typeof value === 'object' &&
  Object.entries(value).some(([key, inner]) => key.startsWith('$') || key.includes('.') || unsafe(inner));

export function protect(req, res, next) {
  if (unsafe(req.body) || unsafe(req.query)) throw new ApiError(400, 'Invalid input');
  const { origin } = req.headers;
  // Checked in production only, because the development proxy changes ports
  if (env.isProduction && req.method !== 'GET' && origin && origin !== env.clientUrl) throw new ApiError(403, 'Not allowed');
  res.set('Cache-Control', 'no-store'); // personal data is not kept in shared caches
  next();
}
