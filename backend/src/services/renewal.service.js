
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const UPCOMING_WINDOW_IN_DAYS = 7;

function getMonthlyRenewalDate(anchorDate, monthsToAdd) {
  const year = anchorDate.getUTCFullYear();
  const month = anchorDate.getUTCMonth() + monthsToAdd;
  const day = anchorDate.getUTCDate();

  // Find the last day of the target month.
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  return new Date(Date.UTC(year, month, Math.min(day, lastDay)));
}

function getYearlyRenewalDate(anchorDate, yearsToAdd) {
  const year = anchorDate.getUTCFullYear() + yearsToAdd;
  const month = anchorDate.getUTCMonth();
  const day = anchorDate.getUTCDate();

  // Clamp dates such as February 29 to the target month's last day.
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  return new Date(Date.UTC(year, month, Math.min(day, lastDay)));
}

function calculateNextRenewal(lastBilledDate, billingCycle, now = new Date()) {
  const anchorDate = new Date(lastBilledDate);
  const currentDate = new Date(now);

  if (
    Number.isNaN(anchorDate.getTime()) ||
    Number.isNaN(currentDate.getTime())
  ) {
    throw new Error('Invalid date provided');
  }

  if (!['monthly', 'yearly'].includes(billingCycle)) {
    throw new Error('Invalid billing cycle');
  }

  if (billingCycle === 'monthly') {
    const monthDifference =
      (currentDate.getUTCFullYear() - anchorDate.getUTCFullYear()) * 12 +
      currentDate.getUTCMonth() -
      anchorDate.getUTCMonth();

    let renewalDate = getMonthlyRenewalDate(anchorDate, monthDifference);

    if (renewalDate <= currentDate) {
      renewalDate = getMonthlyRenewalDate(anchorDate, monthDifference + 1);
    }

    return renewalDate;
  }

  let yearsDifference =
    currentDate.getUTCFullYear() - anchorDate.getUTCFullYear();

  let renewalDate = getYearlyRenewalDate(anchorDate, yearsDifference);

  if (renewalDate <= currentDate) {
    renewalDate = getYearlyRenewalDate(anchorDate, yearsDifference + 1);
  }

  return renewalDate;
}

function getUpcomingRenewals(subscriptions, now = new Date()) {
  const currentDate = new Date(now);
  if (Number.isNaN(currentDate.getTime())) {
    throw new Error('Invalid date provided');
  }

  const currentTime = currentDate.getTime();
  const windowEnd =
    currentTime + UPCOMING_WINDOW_IN_DAYS * DAY_IN_MILLISECONDS;

  return subscriptions
    .map((subscription) => {
      const data =
        typeof subscription.toObject === 'function'
          ? subscription.toObject()
          : subscription;

      if (data.status !== 'active') {
        return null;
      }

      const nextRenewalDate = calculateNextRenewal(
        data.lastBilledDate,
        data.billingCycle,
        currentDate,
      );
      const timeToRenewal = nextRenewalDate.getTime() - currentTime;

      if (timeToRenewal < 0 || nextRenewalDate.getTime() > windowEnd) {
        return null;
      }

      return {
        ...data,
        nextRenewalDate,
        remainingDays: Math.ceil(timeToRenewal / DAY_IN_MILLISECONDS),
      };
    })
    .filter(Boolean)
    .sort(
      (left, right) =>
        left.nextRenewalDate.getTime() - right.nextRenewalDate.getTime(),
    );
}

module.exports = { calculateNextRenewal, getUpcomingRenewals };
