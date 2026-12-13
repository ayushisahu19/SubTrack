
const {
  calculateNextRenewal,
  getUpcomingRenewals,
} = require('../src/services/renewal.service');

describe('calculateNextRenewal', () => {
  test('monthly renewal from January 31 should become February 28', () => {
    const result = calculateNextRenewal(
      new Date('2025-01-31T00:00:00.000Z'),
      'monthly',
      new Date('2025-02-15T00:00:00.000Z')
    );

    expect(result.toISOString()).toBe('2025-02-28T00:00:00.000Z');
  });

  test('monthly renewal should return to March 31 without date drift', () => {
    const result = calculateNextRenewal(
      new Date('2025-01-31T00:00:00.000Z'),
      'monthly',
      new Date('2025-02-28T00:00:00.000Z')
    );

    expect(result.toISOString()).toBe('2025-03-31T00:00:00.000Z');
  });

  test('monthly renewal should handle February 29 in a leap year', () => {
    const result = calculateNextRenewal(
      new Date('2024-01-31T00:00:00.000Z'),
      'monthly',
      new Date('2024-02-01T00:00:00.000Z')
    );

    expect(result.toISOString()).toBe('2024-02-29T00:00:00.000Z');
  });

  test('yearly renewal from February 29 should become February 28', () => {
    const result = calculateNextRenewal(
      new Date('2024-02-29T00:00:00.000Z'),
      'yearly',
      new Date('2025-01-01T00:00:00.000Z')
    );

    expect(result.toISOString()).toBe('2025-02-28T00:00:00.000Z');
  });

  test('yearly renewal should calculate the next year after the renewal date passes', () => {
    const result = calculateNextRenewal(
      new Date('2024-02-29T00:00:00.000Z'),
      'yearly',
      new Date('2025-03-01T00:00:00.000Z')
    );

    expect(result.toISOString()).toBe('2026-02-28T00:00:00.000Z');
  });

  test('renewal on the current date should return the following cycle', () => {
    const result = calculateNextRenewal(
      new Date('2025-01-15T00:00:00.000Z'),
      'monthly',
      new Date('2025-02-15T00:00:00.000Z')
    );

    expect(result.toISOString()).toBe('2025-03-15T00:00:00.000Z');
  });

  test('should reject an invalid billing cycle', () => {
    expect(() =>
      calculateNextRenewal(
        new Date('2025-01-01T00:00:00.000Z'),
        'weekly',
        new Date('2025-01-10T00:00:00.000Z')
      )
    ).toThrow('Invalid billing cycle');
  });

  test('should reject invalid dates', () => {
    expect(() =>
      calculateNextRenewal(
        new Date('invalid'),
        'monthly',
        new Date('2025-01-10T00:00:00.000Z')
      )
    ).toThrow('Invalid date provided');
  });

  test('includes renewals exactly seven days away and excludes those beyond the window', () => {
    const now = new Date('2025-03-01T00:00:00.000Z');
    const result = getUpcomingRenewals(
      [
        {
          serviceName: 'At boundary',
          status: 'active',
          billingCycle: 'monthly',
          lastBilledDate: new Date('2025-02-08T00:00:00.000Z'),
        },
        {
          serviceName: 'Outside window',
          status: 'active',
          billingCycle: 'monthly',
          lastBilledDate: new Date('2025-02-09T00:00:00.000Z'),
        },
        {
          serviceName: 'Cancelled',
          status: 'cancelled',
          billingCycle: 'monthly',
          lastBilledDate: new Date('2025-02-08T00:00:00.000Z'),
        },
      ],
      now,
    );

    expect(result).toHaveLength(1);
    expect(result[0].serviceName).toBe('At boundary');
    expect(result[0].nextRenewalDate.toISOString()).toBe(
      '2025-03-08T00:00:00.000Z',
    );
    expect(result[0].remainingDays).toBe(7);
  });

  test('recalculates remaining renewal days from the supplied current date', () => {
    const subscription = {
      status: 'active',
      billingCycle: 'monthly',
      lastBilledDate: new Date('2025-02-08T00:00:00.000Z'),
    };

    const first = getUpcomingRenewals(
      [subscription],
      new Date('2025-03-01T00:00:00.000Z'),
    );
    const later = getUpcomingRenewals(
      [subscription],
      new Date('2025-03-02T12:00:00.000Z'),
    );

    expect(first[0].remainingDays).toBe(7);
    expect(later[0].remainingDays).toBe(6);
  });
});
