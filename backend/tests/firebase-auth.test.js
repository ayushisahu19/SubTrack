const express = require('express');
const request = require('supertest');
const requireAuthenticatedUid = require('../src/middleware/authenticated-uid.middleware');

jest.mock('../src/config/firebase-admin', () => ({
  getFirebaseAuth: jest.fn(),
}));

const { getFirebaseAuth } = require('../src/config/firebase-admin');

const app = express();
app.use(requireAuthenticatedUid);
app.get('/protected', (req, res) => {
  res.status(200).json({ uid: req.user.uid });
});
app.use((error, req, res, next) => {
  res.status(500).json({ error: 'Internal server error' });
});

const verifyIdToken = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  getFirebaseAuth.mockReturnValue({ verifyIdToken });
});

describe('Firebase ID-token authentication', () => {
  it('rejects a missing token', async () => {
    const response = await request(app).get('/protected');

    expect(response.status).toBe(401);
    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  it.each(['Basic abc', 'Bearer', 'Bearer token extra'])(
    'rejects malformed authorization header %s',
    async (authorization) => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', authorization);

      expect(response.status).toBe(401);
      expect(verifyIdToken).not.toHaveBeenCalled();
    },
  );

  it('rejects an invalid token', async () => {
    verifyIdToken.mockRejectedValueOnce(
      Object.assign(new Error('Invalid token'), {
        code: 'auth/invalid-id-token',
      }),
    );

    const response = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Invalid authentication token');
  });

  it('rejects an expired token', async () => {
    verifyIdToken.mockRejectedValueOnce(
      Object.assign(new Error('Expired token'), {
        code: 'auth/id-token-expired',
      }),
    );

    const response = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer expired-token');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Invalid authentication token');
  });

  it('sets req.user from the verified token claims', async () => {
    verifyIdToken.mockResolvedValueOnce({
      uid: 'verified-user',
      email: 'user@example.com',
    });

    const response = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ uid: 'verified-user' });
    expect(verifyIdToken).toHaveBeenCalledWith('valid-token');
  });
});
