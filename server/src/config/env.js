// Loads .env and stops early if a required value is missing
import 'dotenv/config';

// Render and Vercel provide the site's own address, used when CLIENT_URL is not set
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
process.env.CLIENT_URL ||= process.env.RENDER_EXTERNAL_URL || (vercelHost ? `https://${vercelHost}` : '');

for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`Missing ${key} in server/.env`);
    process.exit(1);
  }
}

// A short secret can be guessed, so the live site refuses to start with one
if (process.env.NODE_ENV === 'production' && (process.env.JWT_SECRET.length < 32 || !process.env.CLIENT_URL)) {
  console.error('Production needs CLIENT_URL and a JWT_SECRET of 32 or more characters');
  process.exit(1);
}

export const env = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET,
  isProduction: process.env.NODE_ENV === 'production',
};
