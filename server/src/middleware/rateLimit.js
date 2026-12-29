// Allows 5 failed password attempts per 15 minutes from one address
import { rateLimit } from 'express-rate-limit';

export const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  message: { message: 'Too many attempts. Try again in 15 minutes.' },
});
