const Subscription = require('../models/Subscription');
const {
  createSubscriptionSchema,
  updateSubscriptionSchema,
} = require('../validators/subscription.validator');

async function listSubscriptions(userId) {
  return Subscription.find({ userId }).sort({ createdAt: -1 });
}

async function getSubscription(userId, id) {
  return Subscription.findOne({ _id: id, userId });
}

async function createSubscription(userId, input) {
  const data = createSubscriptionSchema.parse(input);
  return Subscription.create({ ...data, userId });
}

async function updateSubscription(userId, id, input) {
  const updates = updateSubscriptionSchema.parse(input);
  const current = await Subscription.findOne({ _id: id, userId });

  if (!current) {
    return null;
  }
  if (current.status === 'cancelled') {
    return { code: 'CANCELLED' };
  }

  const merged = {
    serviceName: current.serviceName,
    category: current.category,
    amountPaise: current.amountPaise,
    billingCycle: current.billingCycle,
    lastBilledDate: current.lastBilledDate.toISOString(),
    isTrial: current.isTrial,
    ...updates,
  };
  const validated = createSubscriptionSchema.parse(merged);

  const updated = await Subscription.findOneAndUpdate(
    { _id: id, userId, status: 'active' },
    { $set: validated },
    { new: true, runValidators: true },
  );

  if (updated) {
    return updated;
  }

  const latest = await Subscription.findOne({ _id: id, userId });
  if (latest && latest.status === 'cancelled') {
    return { code: 'CANCELLED' };
  }

  return null;
}

async function cancelSubscription(userId, id) {
  const current = await Subscription.findOne({ _id: id, userId });

  if (!current) {
    return null;
  }
  if (current.status === 'cancelled') {
    return { code: 'CANCELLED', subscription: current };
  }

  const cancelled = await Subscription.findOneAndUpdate(
    { _id: id, userId, status: 'active' },
    { $set: { status: 'cancelled' } },
    { new: true, runValidators: true },
  );

  if (cancelled) {
    return cancelled;
  }

  const latest = await Subscription.findOne({ _id: id, userId });
  if (latest && latest.status === 'cancelled') {
    return { code: 'CANCELLED', subscription: latest };
  }

  return null;
}

module.exports = {
  listSubscriptions,
  getSubscription,
  createSubscription,
  updateSubscription,
  cancelSubscription,
};
