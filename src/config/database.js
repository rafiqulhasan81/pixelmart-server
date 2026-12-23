import { MongoClient } from 'mongodb';
import env from './env.js';

export const client = new MongoClient(env.MONGODB_URI);

let db;

const connectDB = async () => {
  try {
    await client.connect();

    db = client.db();

    console.log('MongoDB Connected Successfully!');

    return db;
  } catch (error) {
    console.error('MongoDB Connection Failed:', error);
    throw error;
  }
};

export const getDB = () => {
  if (!db) {
    throw new Error('Database is not connected!');
  }

  return db;
};

export default connectDB;