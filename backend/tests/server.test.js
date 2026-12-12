const EventEmitter = require('events');
const path = require('path');

jest.mock('dotenv', () => ({ config: jest.fn() }));
jest.mock('mongoose', () => ({ disconnect: jest.fn() }));
jest.mock('../src/app', () => ({ listen: jest.fn() }));
jest.mock('../src/config/database', () => jest.fn());

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const app = require('../src/app');
const connectDatabase = require('../src/config/database');
const startServer = require('../server');

describe('backend server startup', () => {
  beforeEach(() => {
    connectDatabase.mockClear();
    app.listen.mockClear();
    mongoose.disconnect.mockReset().mockResolvedValue();
    connectDatabase.mockResolvedValue();
  });

  it('loads backend/.env relative to server.js', () => {
    expect(dotenv.config).toHaveBeenCalledWith({
      path: path.resolve(__dirname, '..', '.env'),
    });
  });

  it('connects to MongoDB before listening', async () => {
    app.listen.mockImplementation((port, onListening) => {
      const server = new EventEmitter();
      setImmediate(onListening);
      return server;
    });

    await startServer();

    expect(connectDatabase.mock.invocationCallOrder[0]).toBeLessThan(
      app.listen.mock.invocationCallOrder[0],
    );
    expect(mongoose.disconnect).not.toHaveBeenCalled();
  });

  it('closes MongoDB after HTTP startup fails and preserves the startup error', async () => {
    const startupError = new Error('Port is already in use');
    const cleanupError = new Error('MongoDB disconnect failed');
    const logError = jest.spyOn(console, 'error').mockImplementation(() => {});

    mongoose.disconnect.mockRejectedValue(cleanupError);
    app.listen.mockImplementation(() => {
      const server = new EventEmitter();
      setImmediate(() => server.emit('error', startupError));
      return server;
    });

    await expect(startServer()).rejects.toBe(startupError);

    expect(mongoose.disconnect).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(
      `Failed to close MongoDB connection after startup failure: ${cleanupError.message}`,
    );
    logError.mockRestore();
  });
});
