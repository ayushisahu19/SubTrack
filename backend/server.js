const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = require('./src/app');
const connectDatabase = require('./src/config/database');

const port = process.env.PORT || 5000;

async function startServer() {
  await connectDatabase();

  try {
    return await new Promise((resolve, reject) => {
      function handleError(error) {
        reject(error);
      }

      const server = app.listen(port, () => {
        server.removeListener('error', handleError);
        console.info(`SubTrack API listening on port ${port}`);
        resolve(server);
      });

      server.once('error', handleError);
    });
  } catch (startupError) {
    try {
      await mongoose.disconnect();
    } catch (cleanupError) {
      console.error(
        `Failed to close MongoDB connection after startup failure: ${cleanupError.message}`,
      );
    }

    throw startupError;
  }
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`Failed to start SubTrack API: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = startServer;
