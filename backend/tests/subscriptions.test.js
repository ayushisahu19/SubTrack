const express = require('express');
const request = require('supertest');
const Subscription = require('../src/models/Subscription');
const subscriptionRoutes = require('../src/routes/subscription.routes');

jest.mock('../src/config/firebase-admin', () => ({
  verifyFirebaseIdToken: jest.fn(),
}));

const { verifyFirebaseIdToken } = require('../src/config/firebase-admin');

jest.mock('../src/models/Subscription', () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findOneAndDelete: jest.fn(),
}));

const app = express();
app.use(express.json());
app.use('/api/subscriptions', subscriptionRoutes);

const subscription = {
  _id: '65a000000000000000000001',
  userId: 'user-1',
  serviceName: 'Video',
  category: 'Entertainment',
  amountPaise: 10000,
  billingCycle: 'monthly',
  lastBilledDate: new Date('2025-01-01T00:00:00.000Z'),
  isTrial: false,
  status: 'active',
};

beforeEach(() => {
  jest.clearAllMocks();
  verifyFirebaseIdToken.mockImplementation(async (token) => {
    if (token === 'user-1-token') return { uid: 'user-1' };
    if (token === 'user-2-token') return { uid: 'user-2' };
    const error = new Error('Invalid token');
    error.code = 'auth/invalid-id-token';
    throw error;
  });
});

describe('subscription API', () => {
  it('requires a verified Bearer token and ignores client-supplied UIDs', async () => {
    const response = await request(app)
      .get('/api/subscriptions')
      .set('x-test-uid', 'user-1');

    expect(response.status).toBe(401);
    expect(verifyFirebaseIdToken).not.toHaveBeenCalled();
    expect(Subscription.find).not.toHaveBeenCalled();
  });

  it('requires verification on every subscription route', async () => {
    const subscriptionPath = `/api/subscriptions/${subscription._id}`;
    const requests = [
      () => request(app).get('/api/subscriptions'),
      () => request(app).post('/api/subscriptions').send({}),
      () => request(app).get('/api/subscriptions/summary'),
      () => request(app).get('/api/subscriptions/upcoming'),
      () => request(app).get(subscriptionPath),
      () => request(app).patch(subscriptionPath).send({ serviceName: 'New' }),
      () => request(app).patch(`${subscriptionPath}/cancel`),
      () => request(app).delete(subscriptionPath),
    ];

    for (const makeRequest of requests) {
      const response = await makeRequest();
      expect(response.status).toBe(401);
    }
    expect(verifyFirebaseIdToken).not.toHaveBeenCalled();
  });

  it('rejects invalid Firebase ID tokens', async () => {
    const response = await request(app)
      .get('/api/subscriptions')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Invalid or expired authentication token');
    expect(Subscription.find).not.toHaveBeenCalled();
  });

  it('fails closed with a service error if token verification is unavailable', async () => {
    verifyFirebaseIdToken.mockRejectedValueOnce(new Error('Verifier unavailable'));

    const response = await request(app)
      .get('/api/subscriptions')
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(503);
    expect(response.body.error).toBe(
      'Firebase authentication is temporarily unavailable',
    );
    expect(Subscription.find).not.toHaveBeenCalled();
  });

  it('lists only the authenticated user’s subscriptions', async () => {
    const sort = jest.fn().mockResolvedValue([subscription]);
    Subscription.find.mockReturnValue({ sort });

    const response = await request(app)
      .get('/api/subscriptions')
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(200);
    expect(response.body.subscriptions).toHaveLength(1);
    expect(response.body.subscriptions[0].nextRenewalDate).toEqual(
      expect.any(String),
    );
    expect(Subscription.find).toHaveBeenCalledWith({ userId: 'user-1' });
  });

  it('validates creation and takes ownership from the authenticated UID', async () => {
    Subscription.create.mockResolvedValue(subscription);

    const response = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', 'Bearer user-1-token')
      .send({
        serviceName: ' Video ',
        category: 'Entertainment',
        amountPaise: 10000,
        billingCycle: 'monthly',
        lastBilledDate: '2025-01-01',
      });

    expect(response.status).toBe(201);
    expect(Subscription.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        serviceName: 'Video',
        lastBilledDate: new Date('2025-01-01T00:00:00.000Z'),
      }),
    );
    expect(Subscription.create.mock.calls[0][0].userId).not.toBe('attacker');
  });

  it('allows a free trial with a zero price', async () => {
    Subscription.create.mockResolvedValue({
      ...subscription,
      amountPaise: 0,
      isTrial: true,
    });

    const response = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', 'Bearer user-1-token')
      .send({
        serviceName: 'Trial',
        category: 'Entertainment',
        amountPaise: 0,
        billingCycle: 'monthly',
        lastBilledDate: '2025-01-01',
        isTrial: true,
      });

    expect(response.status).toBe(201);
    expect(Subscription.create).toHaveBeenCalledWith(
      expect.objectContaining({ amountPaise: 0, isTrial: true }),
    );
  });

  it('rejects invalid subscription data', async () => {
    const response = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', 'Bearer user-1-token')
      .send({
        serviceName: ' ',
        category: 'Entertainment',
        amountPaise: 0,
        billingCycle: 'weekly',
        lastBilledDate: 'not-a-date',
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
    expect(Subscription.create).not.toHaveBeenCalled();
  });

  it('rejects unknown fields and invalid route IDs', async () => {
    const unknownFieldResponse = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', 'Bearer user-1-token')
      .send({
        serviceName: 'Video',
        category: 'Entertainment',
        amountPaise: 10000,
        billingCycle: 'monthly',
        lastBilledDate: '2025-01-01',
        userId: 'attacker',
      });

    const invalidIdResponse = await request(app)
      .get('/api/subscriptions/not-an-object-id')
      .set('Authorization', 'Bearer user-1-token');

    expect(unknownFieldResponse.status).toBe(400);
    expect(invalidIdResponse.status).toBe(400);
    expect(Subscription.create).not.toHaveBeenCalled();
  });

  it('scopes detail and update queries to the authenticated user', async () => {
    Subscription.findOne.mockResolvedValue(subscription);
    Subscription.findOneAndUpdate.mockResolvedValue({
      ...subscription,
      serviceName: 'Updated',
    });

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer user-1-token')
      .send({ serviceName: 'Updated' });

    expect(response.status).toBe(200);
    expect(Subscription.findOne).toHaveBeenCalledWith({
      _id: subscription._id,
      userId: 'user-1',
    });
    expect(Subscription.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: subscription._id, userId: 'user-1', status: 'active' },
      { $set: expect.objectContaining({ serviceName: 'Updated' }) },
      { new: true, runValidators: true },
    );
  });

  it('returns a subscription by ID only within the authenticated user scope', async () => {
    Subscription.findOne.mockResolvedValue(subscription);

    const response = await request(app)
      .get(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(200);
    expect(response.body.subscription._id).toBe(subscription._id);
    expect(Subscription.findOne).toHaveBeenCalledWith({
      _id: subscription._id,
      userId: 'user-1',
    });
  });

  it('cancels the authenticated user’s active subscription', async () => {
    Subscription.findOne.mockResolvedValue(subscription);
    Subscription.findOneAndUpdate.mockResolvedValue({
      ...subscription,
      status: 'cancelled',
    });

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}/cancel`)
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(200);
    expect(response.body.subscription.status).toBe('cancelled');
    expect(Subscription.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: subscription._id, userId: 'user-1', status: 'active' },
      { $set: { status: 'cancelled' } },
      { new: true, runValidators: true },
    );
  });
  
  it('returns 404 for a missing or non-owned subscription', async () => {
    Subscription.findOne.mockResolvedValue(null);

    const response = await request(app)
      .get(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer user-2-token');

    expect(response.status).toBe(404);
    expect(Subscription.findOne).toHaveBeenCalledWith({
      _id: subscription._id,
      userId: 'user-2',
    });
  });

  it('returns 409 when cancelling an already-cancelled subscription', async () => {
    Subscription.findOne.mockResolvedValue({
      ...subscription,
      status: 'cancelled',
    });

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}/cancel`)
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(409);
    expect(Subscription.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('returns 409 when modifying a cancelled subscription', async () => {
    Subscription.findOne.mockResolvedValue({
      ...subscription,
      status: 'cancelled',
    });

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer user-1-token')
      .send({ serviceName: 'Updated' });

    expect(response.status).toBe(409);
    expect(Subscription.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('returns 409 when a subscription is cancelled during an update', async () => {
    Subscription.findOne
      .mockResolvedValueOnce(subscription)
      .mockResolvedValueOnce({ ...subscription, status: 'cancelled' });
    Subscription.findOneAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer user-1-token')
      .send({ serviceName: 'Updated' });

    expect(response.status).toBe(409);
    expect(Subscription.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: subscription._id, userId: 'user-1', status: 'active' },
      { $set: expect.objectContaining({ serviceName: 'Updated' }) },
      { new: true, runValidators: true },
    );
  });

  it('returns 409 when another cancellation wins the conditional update', async () => {
    Subscription.findOne
      .mockResolvedValueOnce(subscription)
      .mockResolvedValueOnce({ ...subscription, status: 'cancelled' });
    Subscription.findOneAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}/cancel`)
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(409);
    expect(Subscription.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: subscription._id, userId: 'user-1', status: 'active' },
      { $set: { status: 'cancelled' } },
      { new: true, runValidators: true },
    );
  });

  it('deletes only the authenticated user’s subscription', async () => {
    Subscription.findOneAndDelete.mockResolvedValue(subscription);

    const response = await request(app)
      .delete(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(200);
    expect(response.body.subscription._id).toBe(subscription._id);
    expect(Subscription.findOneAndDelete).toHaveBeenCalledWith({
      _id: subscription._id,
      userId: 'user-1',
    });
  });

  it('returns 404 when deleting a subscription owned by another user', async () => {
    Subscription.findOneAndDelete.mockResolvedValue(null);

    const response = await request(app)
      .delete(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer user-2-token');

    expect(response.status).toBe(404);
    expect(Subscription.findOneAndDelete).toHaveBeenCalledWith({
      _id: subscription._id,
      userId: 'user-2',
    });
  });

  it('summarizes active subscriptions using integer paise and excludes cancelled ones', async () => {
    Subscription.find.mockResolvedValue([
      { amountPaise: 1000, billingCycle: 'monthly', status: 'active' },
      { amountPaise: 6, billingCycle: 'yearly', status: 'active' },
      { amountPaise: 0, billingCycle: 'monthly', isTrial: true, status: 'active' },
      { amountPaise: 12000, billingCycle: 'monthly', status: 'cancelled' },
    ]);

    const response = await request(app)
      .get('/api/subscriptions/summary')
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      monthlyEquivalentPaise: 1001,
      annualEquivalentPaise: 12012,
    });
    expect(Subscription.find).toHaveBeenCalledWith({
      userId: 'user-1',
      status: 'active',
    });
  });

  it('lists only active subscriptions for upcoming renewal calculations', async () => {
    Subscription.find.mockResolvedValue([]);

    const response = await request(app)
      .get('/api/subscriptions/upcoming')
      .set('Authorization', 'Bearer user-1-token');

    expect(response.status).toBe(200);
    expect(response.body.upcomingRenewals).toEqual([]);
    expect(Subscription.find).toHaveBeenCalledWith({
      userId: 'user-1',
      status: 'active',
    });
  });
});
