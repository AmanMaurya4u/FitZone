import mongoose from 'mongoose';
import dns from 'dns';

let listenersAttached = false;
let retryTimer = null;

const attachListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    console.log(`[DB] MongoDB connected: ${mongoose.connection.host}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected.');
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] Connection error: ${err.message}`);
  });
};

export const connectDB = async (attempt = 1) => {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('<username>') || uri.includes('<cluster>')) {
    console.warn(
      '[DB] MONGO_URI is not configured in server/.env. Running without active MongoDB connection. See docs/CONFIGURATION_GUIDE.md.'
    );
    return false;
  }

  attachListeners();

  try {
    if (uri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    return true;
  } catch (error) {
    console.error(`[DB] Connection attempt ${attempt} failed: ${error.message}`);
    if (process.env.NODE_ENV !== 'test') {
      const delayMs = Math.min(30000, 5000 * attempt);
      console.log(`[DB] Retrying connection in ${delayMs / 1000}s...`);
      retryTimer = setTimeout(() => {
        connectDB(attempt + 1);
      }, delayMs);
    }
    return false;
  }
};

export const getDBStatus = () => ({
  connected: mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
});
