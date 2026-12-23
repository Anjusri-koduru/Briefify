import mongoose from 'mongoose';
import { env } from './env.js';

let connectionState = {
  connected: false,
  reason: env.mongoUri ? 'not_started' : 'missing_uri',
  message: env.mongoUri
    ? 'MongoDB connection has not been initialized yet.'
    : 'MONGODB_URI is empty in server/.env. Paste your MongoDB Atlas connection string into server/.env to enable database persistence.',
  lastError: null,
};

mongoose.connection.on('connected', () => {
  connectionState = {
    connected: true,
    reason: 'connected',
    message: 'Connected to MongoDB successfully.',
    lastError: null,
  };
  console.log('[DATABASE] Connected to MongoDB successfully.');
});

mongoose.connection.on('disconnected', () => {
  if (connectionState.reason !== 'missing_uri') {
    connectionState = {
      connected: false,
      reason: 'disconnected',
      message: 'MongoDB connection was disconnected.',
      lastError: connectionState.lastError,
    };
  }
});

mongoose.connection.on('error', (err) => {
  connectionState = {
    connected: false,
    reason: 'connection_error',
    message: 'Failed to connect to MongoDB. Check MONGODB_URI and Atlas IP allowlist.',
    lastError: err.message,
  };
  console.error('[DATABASE ERROR]', err.message);
});

export async function connectDB() {
  if (!env.mongoUri) {
    connectionState = {
      connected: false,
      reason: 'missing_uri',
      message:
        'MONGODB_URI is empty in server/.env. Please add your MongoDB Atlas connection string and restart the server.',
      lastError: null,
    };
    return connectionState;
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
    return connectionState;
  } catch (err) {
    connectionState = {
      connected: false,
      reason: 'connection_error',
      message: `Unable to connect to MongoDB: ${err.message}`,
      lastError: err.message,
    };
    console.error('[DATABASE] Connection failed:', err.message);
    return connectionState;
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus() {
  const ready = isDatabaseConnected();
  return {
    connected: ready,
    reason: ready ? 'connected' : connectionState.reason,
    message: ready ? 'Connected to MongoDB successfully.' : connectionState.message,
    configured: Boolean(env.mongoUri),
  };
}
