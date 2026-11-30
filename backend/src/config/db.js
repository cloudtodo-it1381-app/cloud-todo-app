const mongoose = require('mongoose');

/**
 * Connect to MongoDB.
 * Uses MONGODB_URI from the environment when set (MongoDB Atlas in production).
 * Falls back to an in-memory MongoDB instance for zero-setup local development.
 */
async function connectDB() {
  let uri = process.env.MONGODB_URI;

  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
    console.log('[db] MONGODB_URI not set - using in-memory MongoDB (data resets on restart)');
  }

  await mongoose.connect(uri);
  console.log(`[db] Connected to MongoDB at ${mongoose.connection.host}`);
}

module.exports = connectDB;
