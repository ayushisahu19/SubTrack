const request = require('supertest');
const app = require('../src/app');

describe('GET /health', () => {
  it('returns a successful JSON health response without a database connection', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      message: 'SubTrack API is healthy',
    });
  });
});
