// ---------------------------------------------------------------------------
// MongoDB connection (supports both Local MongoDB and MongoDB Atlas).
// CHANGE: set MONGO_URI in server/.env.
// ---------------------------------------------------------------------------
import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/pcb-analyzer';
  if (uri.startsWith('your_')) {
    throw new Error(
      'MONGO_URI is still a placeholder. Set it to mongodb://127.0.0.1:27017/pcb-analyzer (local) or your MongoDB Atlas URI in server/.env.'
    );
  }
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000 });
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    const isLocal = uri.includes('127.0.0.1') || uri.includes('localhost');
    const hint = isLocal
      ? 'Make sure your local MongoDB server (mongod) is running, or switch MONGO_URI to a MongoDB Atlas connection string.'
      : 'Check your MongoDB Atlas connection string, username/password, and Network Access IP allowlist.';
    throw new Error(`MongoDB connection failed (${err.message}). ${hint}`);
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
