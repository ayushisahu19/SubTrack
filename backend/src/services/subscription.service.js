
const Subscription = require('../models/Subscription');
const {
  createSubscriptionSchema,
  updateSubscriptionSchema,
} = require('../validators/subscription.validator');
const { getUpcomingRenewals } = require('./renewal.service');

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

async function getSpendingSummary(userId) {
  const subscriptions = await Subscription.find({
    userId,
    status: 'active',
  });

  let monthlyPaise = 0;
  let yearlyPaise = 0;

  for (const subscription of subscriptions) {
  // Always exclude cancelled subscriptions.
  if (subscription.status !== 'active') {
    continue;
  }

  // Free trials contribute zero to spending.
  if (subscription.isTrial) {
    continue;
  }

  if (subscription.billingCycle === 'yearly') {
    yearlyPaise += subscription.amountPaise;
  } else {
    monthlyPaise += subscription.amountPaise;
  }
}

  const monthlyEquivalentPaise = Math.round(
    monthlyPaise + yearlyPaise / 12,
  );

  return {
    monthlyEquivalentPaise,
    annualEquivalentPaise: monthlyEquivalentPaise * 12,
  };
}

async function listUpcomingRenewals(userId, now = new Date()) {
  const subscriptions = await Subscription.find({
    userId,
    status: 'active',
  });

  return getUpcomingRenewals(subscriptions, now);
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
    isTrial: current.isTrial,
    ...updates,

    // Convert the parsed Date back to ISO string before
    // passing the merged object through createSubscriptionSchema.
    lastBilledDate: (
      updates.lastBilledDate ?? current.lastBilledDate
    ).toISOString(),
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

  if (!latest) {
    return null;
  }

  if (latest.status === 'cancelled') {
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

  if (!latest) {
    return null;
  }

  if (latest.status === 'cancelled') {
    return { code: 'CANCELLED', subscription: latest };
  }

  return null;
}

async function deleteSubscription(userId, id) {
  return Subscription.findOneAndDelete({ _id: id, userId });
}

module.exports = {
  listSubscriptions,
  listUpcomingRenewals,
  getSpendingSummary,
  getSubscription,
  createSubscription,
  updateSubscription,
  cancelSubscription,
  deleteSubscription,
};
