import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

try {
  await connectDB();
  app.listen(env.port, () => console.log(`Server on http://localhost:${env.port}`));
} catch (err) {
  console.error('Database connection failed:', err.message);
  process.exit(1);
}
