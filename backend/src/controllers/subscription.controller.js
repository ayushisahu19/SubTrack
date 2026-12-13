const { ZodError } = require('zod');
const leakageService = require('../services/leakage.service');
const subscriptionService = require('../services/subscription.service');
const { calculateNextRenewal } = require('../services/renewal.service');
const { subscriptionIdSchema } = require('../validators/subscription.validator');

function serializeSubscription(subscription) {
  const data =
    typeof subscription.toObject === 'function'
      ? subscription.toObject()
      : subscription;

  return {
    ...data,
    nextRenewalDate:
      data.status === 'active'
        ? calculateNextRenewal(data.lastBilledDate, data.billingCycle)
        : null,
  };
}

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
  return res
    .status(200)
    .json({ subscriptions: subscriptions.map(serializeSubscription) });
}

async function summary(req, res) {
  const spendingSummary = await subscriptionService.getSpendingSummary(
    req.authenticatedUid,
  );
  return res.status(200).json({ summary: spendingSummary });
}

async function upcoming(req, res) {
  const renewals = await subscriptionService.listUpcomingRenewals(
    req.authenticatedUid,
  );
  return res
    .status(200)
    .json({ upcomingRenewals: renewals.map(serializeSubscription) });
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
  return res.status(200).json({ subscription: serializeSubscription(subscription) });
}

async function create(req, res) {
  try {
    const subscription = await subscriptionService.createSubscription(
      req.authenticatedUid,
      req.body,
    );
    return res
      .status(201)
      .json({ subscription: serializeSubscription(subscription) });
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
    return res
      .status(200)
      .json({ subscription: serializeSubscription(subscription) });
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
  return res
    .status(200)
    .json({ subscription: serializeSubscription(subscription) });
}

async function remove(req, res) {
  if (!validateId(req, res)) return undefined;
  const subscription = await subscriptionService.deleteSubscription(
    req.authenticatedUid,
    req.params.id,
  );
  if (!subscription) {
    return res.status(404).json({ error: 'Subscription not found' });
  }
  return res.status(200).json({ subscription: serializeSubscription(subscription) });
}
async function leakage(req, res) {
  try {
    const report = await leakageService.getLeakageReport(
      req.authenticatedUid
    );

    return res.status(200).json(report);
  } catch (error) {
    return sendError(res, error);
  }
}

module.exports = { list, summary, upcoming, get, create, update, cancel, remove, leakage};
