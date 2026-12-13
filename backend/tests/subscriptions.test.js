const express = require('express');
const request = require('supertest');
const Subscription = require('../src/models/Subscription');
const subscriptionRoutes = require('../src/routes/subscription.routes');

jest.mock('../src/models/Subscription', () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findOneAndDelete: jest.fn(),
}));

const app = express();
app.use(express.json());
const verifyFirebaseIdToken = jest.fn();
app.use(async (req, res, next) => {
  const authorization = req.get('authorization');
  const match =
    typeof authorization === 'string' &&
    authorization.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    return next();
  }

  try {
    req.user = await verifyFirebaseIdToken(match[1]);
  } catch (error) {
    return next();
  }

  return next();
});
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
const bearerTokens = {
  'test-token-user-1': { uid: 'user-1' },
  'test-token-user-2': { uid: 'user-2' },
};

beforeEach(() => {
  jest.resetAllMocks();
  verifyFirebaseIdToken.mockImplementation(async (token) => {
    const claims = bearerTokens[token];
    if (!claims) {
      throw new Error('Invalid mocked Firebase ID token');
    }
    return claims;
  });
});

describe('subscription API', () => {
  it('requires an authenticated UID', async () => {
    const response = await request(app).get('/api/subscriptions');

    expect(response.status).toBe(401);
    expect(Subscription.find).not.toHaveBeenCalled();
  });

  it('lists only the authenticated user’s subscriptions', async () => {
    const sort = jest.fn().mockResolvedValue([subscription]);
    Subscription.find.mockReturnValue({ sort });

    const response = await request(app)
      .get('/api/subscriptions')
      .set('Authorization', 'Bearer test-token-user-1');

    expect(response.status).toBe(200);
    expect(response.body.subscriptions).toHaveLength(1);
    expect(Subscription.find).toHaveBeenCalledWith({ userId: 'user-1' });
  });

  it('validates creation and takes ownership from the authenticated UID', async () => {
    Subscription.create.mockResolvedValue(subscription);

    const response = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', 'Bearer test-token-user-1')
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
      .set('Authorization', 'Bearer test-token-user-1')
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
      .set('Authorization', 'Bearer test-token-user-1')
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
      .set('Authorization', 'Bearer test-token-user-1')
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
      .set('Authorization', 'Bearer test-token-user-1');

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
      .set('Authorization', 'Bearer test-token-user-1')
      .send({ serviceName: 'Updated' });

    expect(response.status).toBe(200);
    expect(verifyFirebaseIdToken).toHaveBeenCalledWith('test-token-user-1');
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

  it('does not update a subscription cancelled after the initial read', async () => {
    Subscription.findOne
      .mockResolvedValueOnce(subscription)
      .mockResolvedValueOnce({ ...subscription, status: 'cancelled' });
    Subscription.findOneAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer test-token-user-1')
      .send({ serviceName: 'Updated' });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('Cancelled subscriptions cannot be modified');
    expect(Subscription.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: subscription._id, userId: 'user-1', status: 'active' },
      { $set: expect.objectContaining({ serviceName: 'Updated' }) },
      { new: true, runValidators: true },
    );
    expect(Subscription.findOne).toHaveBeenLastCalledWith({
      _id: subscription._id,
      userId: 'user-1',
    });
  });

  it('returns a subscription by ID only within the authenticated user scope', async () => {
    Subscription.findOne.mockResolvedValue(subscription);

    const response = await request(app)
      .get(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer test-token-user-1');

    expect(response.status).toBe(200);
    expect(response.body.subscription._id).toBe(subscription._id);
    expect(Subscription.findOne).toHaveBeenCalledWith({
      _id: subscription._id,
      userId: 'user-1',
    });
  });

  it('cancels the authenticated user’s active subscription', async () => {
    Subscription.findOne.mockResolvedValueOnce(subscription);
    Subscription.findOneAndUpdate.mockResolvedValue({
      ...subscription,
      status: 'cancelled',
    });

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}/cancel`)
      .set('Authorization', 'Bearer test-token-user-1');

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
      .set('Authorization', 'Bearer test-token-user-2');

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
      .set('Authorization', 'Bearer test-token-user-1');

    expect(response.status).toBe(409);
    expect(Subscription.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('returns 409 when another cancellation wins the conditional update', async () => {
    Subscription.findOne
      .mockResolvedValueOnce(subscription)
      .mockResolvedValueOnce({ ...subscription, status: 'cancelled' });
    Subscription.findOneAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}/cancel`)
      .set('Authorization', 'Bearer test-token-user-1');

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('Subscription is already cancelled');
    expect(Subscription.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: subscription._id, userId: 'user-1', status: 'active' },
      { $set: { status: 'cancelled' } },
      { new: true, runValidators: true },
    );
  });

  it('returns 409 when modifying a cancelled subscription', async () => {
    Subscription.findOne.mockResolvedValue({
      ...subscription,
      status: 'cancelled',
    });

    const response = await request(app)
      .patch(`/api/subscriptions/${subscription._id}`)
      .set('Authorization', 'Bearer test-token-user-1')
      .send({ serviceName: 'Updated' });

    expect(response.status).toBe(409);
    expect(Subscription.findOneAndUpdate).not.toHaveBeenCalled();
  });
});
