const mongoose = require('mongoose');

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to the backend environment.');
  }

  return mongoose.connect(uri);
}

module.exports = connectDatabase;
