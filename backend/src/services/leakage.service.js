
const Subscription = require('../models/Subscription');
const {
  overlapGroups,
  bundles,
  normalizeServiceName,
} = require('../data/service-catalog');

function getAnnualCost(subscription) {
  if (subscription.isTrial || subscription.status !== 'active') {
    return 0;
  }

  return subscription.billingCycle === 'yearly'
    ? subscription.amountPaise
    : subscription.amountPaise * 12;
}

async function getLeakageReport(userId, now = new Date()) {
  const subscriptions = await Subscription.find({
    userId,
    status: 'active',
  }).lean();

  const findings = [];
  const potentialSavingsIds = new Set();

  // Detect curated functional overlaps.
  for (const group of overlapGroups) {
    const matches = subscriptions.filter((subscription) =>
      group.services.includes(normalizeServiceName(subscription.serviceName)),
    );

    if (matches.length < 2) continue;

    const paidMatches = matches.filter(
      (subscription) => getAnnualCost(subscription) > 0,
    );

    if (paidMatches.length >= 2) {
      // Keep the most expensive service as the primary one.
      const sorted = [...paidMatches].sort(
        (a, b) => getAnnualCost(b) - getAnnualCost(a),
      );

      sorted.slice(1).forEach((subscription) => {
        potentialSavingsIds.add(String(subscription._id));
      });
    }

    findings.push({
      type: 'functional_overlap',
      severity: 'medium',
      title: group.label,
      description: `You have multiple subscriptions offering similar functionality: ${matches.map((s) => s.serviceName).join(', ')}.`,
      subscriptionIds: matches.map((s) => s._id),
    });
  }

  // Detect subscriptions included in another active plan.
  for (const bundle of bundles) {
    const parent = subscriptions.find(
      (s) => normalizeServiceName(s.serviceName) === bundle.parent,
    );

    const included = subscriptions.find(
      (s) => normalizeServiceName(s.serviceName) === bundle.included[0],
    );

    if (!parent || !included) continue;

    if (getAnnualCost(included) > 0) {
      potentialSavingsIds.add(String(included._id));
    }

    findings.push({
      type: 'bundle_overlap',
      severity: 'high',
      title: bundle.label,
      description: `${bundle.included[0]} may already be included in ${bundle.parent}. Check your plan benefits before cancelling either subscription.`,
      subscriptionIds: [parent._id, included._id],
    });
  }

  // Detect subscriptions not used for 60 or more days.
  for (const subscription of subscriptions) {
    if (!subscription.lastUsedAt) continue;

    const daysSinceUse = Math.floor(
      (now.getTime() - new Date(subscription.lastUsedAt).getTime()) /
        (24 * 60 * 60 * 1000),
    );

    if (daysSinceUse >= 60) {
      findings.push({
        type: 'dormant',
        severity: 'low',
        title: `${subscription.serviceName} may be dormant`,
        description: `This subscription has not been used for ${daysSinceUse} days.`,
        subscriptionIds: [subscription._id],
      });

      if (getAnnualCost(subscription) > 0) {
        potentialSavingsIds.add(String(subscription._id));
      }
    }
  }

  const potentialAnnualSavingsPaise = subscriptions
    .filter((s) => potentialSavingsIds.has(String(s._id)))
    .reduce((total, s) => total + getAnnualCost(s), 0);

  return {
    findings,
    potentialAnnualSavingsPaise,
    currency: 'INR',
    analyzedSubscriptions: subscriptions.length,
  };
}

module.exports = { getLeakageReport };
