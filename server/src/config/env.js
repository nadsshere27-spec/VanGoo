import 'dotenv/config';

if (!process.env.MONGO_URI) {
  console.error('Missing MONGO_URI in server/.env');
  process.exit(1);
}

export const env = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
