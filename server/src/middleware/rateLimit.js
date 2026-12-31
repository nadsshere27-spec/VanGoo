// Allows 5 failed password attempts per 15 minutes from one address
import { rateLimit } from 'express-rate-limit';

export const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  message: { message: 'Too many attempts. Try again in 15 minutes.' },
});

// Every other request, per address
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 200,
  message: { message: 'Too many requests. Wait a minute.' },
});

// Chat messages, so one account cannot flood another
export const chatLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20, message: { message: 'Too many messages. Wait a minute.' } });
