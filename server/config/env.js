import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const rawJwtSecret = (process.env.JWT_SECRET || '').trim();
let resolvedJwtSecret = rawJwtSecret;
let jwtUsingEphemeralSecret = false;

if (!resolvedJwtSecret) {
  resolvedJwtSecret = crypto.randomBytes(48).toString('hex');
  jwtUsingEphemeralSecret = true;
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: resolvedJwtSecret,
  jwtConfigured: !jwtUsingEphemeralSecret,
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim(),
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').trim(),
  nodeEnv: process.env.NODE_ENV || 'development',
  isMongoConfigured: () => Boolean((process.env.MONGODB_URI || '').trim()),
  isGeminiConfigured: () => Boolean((process.env.GEMINI_API_KEY || '').trim()),
};

export function logConfigWarnings() {
  if (!env.mongoUri) {
    console.warn('\n================================================================');
    console.warn(' [CONFIG WARNING] MONGODB_URI is empty in server/.env');
    console.warn(' Database features are DISABLED until you configure MongoDB.');
    console.warn(' Paste your MongoDB Atlas URI into server/.env and restart:');
    console.warn('   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/briefify');
    console.warn(' See README.md for step-by-step MongoDB Atlas setup.');
    console.warn('================================================================\n');
  }

  if (!env.jwtConfigured) {
    console.warn(' [CONFIG WARNING] JWT_SECRET is empty. Using a temporary secret for this session only.');
  }

  if (!env.geminiApiKey) {
    console.warn(' [CONFIG INFO] GEMINI_API_KEY is empty. Requirement analysis will use');
    console.warn(' clearly labelled conservative rule-based fallback mode until configured.');
  }
}
