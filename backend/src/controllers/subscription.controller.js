const { ZodError } = require('zod');
const subscriptionService = require('../services/subscription.service');
const { subscriptionIdSchema } = require('../validators/subscription.validator');

function sendError(res, error) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.issues.map(({ path, message }) => ({
        path: path.join('.'),
        message,
      })),
    });
  }

  throw error;
}

function validateId(req, res) {
  const result = subscriptionIdSchema.safeParse(req.params.id);
  if (!result.success) {
    sendError(res, result.error);
    return false;
  }
  return true;
}

async function list(req, res) {
  const subscriptions = await subscriptionService.listSubscriptions(
    req.authenticatedUid,
  );
  return res.status(200).json({ subscriptions });
}

async function get(req, res) {
  if (!validateId(req, res)) return undefined;
  const subscription = await subscriptionService.getSubscription(
    req.authenticatedUid,
    req.params.id,
  );
  if (!subscription) {
    return res.status(404).json({ error: 'Subscription not found' });
  }
  return res.status(200).json({ subscription });
}

async function create(req, res) {
  try {
    const subscription = await subscriptionService.createSubscription(
      req.authenticatedUid,
      req.body,
    );
    return res.status(201).json({ subscription });
  } catch (error) {
    if (error instanceof ZodError) return sendError(res, error);
    throw error;
  }
}

async function update(req, res) {
  if (!validateId(req, res)) return undefined;
  try {
    const subscription = await subscriptionService.updateSubscription(
      req.authenticatedUid,
      req.params.id,
      req.body,
    );
    if (subscription && subscription.code === 'CANCELLED') {
      return res.status(409).json({
        error: 'Cancelled subscriptions cannot be modified',
      });
    }
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    return res.status(200).json({ subscription });
  } catch (error) {
    if (error instanceof ZodError) return sendError(res, error);
    throw error;
  }
}

async function cancel(req, res) {
  if (!validateId(req, res)) return undefined;
  const subscription = await subscriptionService.cancelSubscription(
    req.authenticatedUid,
    req.params.id,
  );
  if (!subscription) {
    return res.status(404).json({ error: 'Subscription not found' });
  }
  if (subscription.code === 'CANCELLED') {
    return res.status(409).json({
      error: 'Subscription is already cancelled',
    });
  }
  return res.status(200).json({ subscription });
}

module.exports = { list, get, create, update, cancel };
