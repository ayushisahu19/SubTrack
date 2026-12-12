
const { calculateNextRenewal } = require('../src/services/renewal.service');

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
});
