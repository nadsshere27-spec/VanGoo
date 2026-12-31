// Vercel entry: connects once per running instance, then hands the request to Express
import app from '../server/src/app.js';
import { connectDB } from '../server/src/config/db.js';

let connection;

export default async function handler(req, res) {
  try {
    connection ??= connectDB();
    await connection;
  } catch (err) {
    connection = undefined; // the next request tries again
    console.error('Database connection failed:', err.message);
    res.writeHead(503, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ message: 'Service unavailable' }));
  }
  return app(req, res);
}
