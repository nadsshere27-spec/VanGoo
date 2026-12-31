// Express setup: security, parsing, routes and error handling
import express from 'express';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { protect } from './middleware/protect.js';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Behind a hosting proxy the real visitor address is needed for rate limits
if (env.isProduction) app.set('trust proxy', 1);
app.use(helmet());
app.use('/api', apiLimiter);
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use('/api', protect);
app.use('/api', routes);
// The live site serves the built frontend from the same address as the API
if (env.isProduction) app.use(express.static(fileURLToPath(new URL('../../client/dist', import.meta.url))));
app.use(errorHandler); // must stay last

export default app;
