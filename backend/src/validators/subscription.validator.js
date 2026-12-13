
const { z } = require('zod');

const lastBilledDateSchema = z
  .string()
  .refine(
    (value) => {
      // Accept YYYY-MM-DD date-only strings.
      const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);

      // Accept ISO datetime strings with timezone.
      const dateTime = /^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/.test(value);

      if (!dateOnly && !dateTime) return false;

      const datePart = value.slice(0, 10);
      const [year, month, day] = datePart.split('-').map(Number);

      const parsed = new Date(Date.UTC(year, month - 1, day));

      if (
        parsed.getUTCFullYear() !== year ||
        parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day
      ) {
        return false;
      }

      return !Number.isNaN(Date.parse(value));
    },
    { message: 'Invalid date. Use YYYY-MM-DD format.' },
  )
  .transform((value) => new Date(value));

const subscriptionFields = {
  serviceName: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(50),
  amountPaise: z.number().int().nonnegative(),
  billingCycle: z.enum(['monthly', 'yearly']),
  lastBilledDate: lastBilledDateSchema,
  isTrial: z.boolean().optional(),
};

const createSubscriptionSchema = z
  .object(subscriptionFields)
  .strict()
  .refine(
    (subscription) =>
      subscription.amountPaise > 0 || subscription.isTrial === true,
    {
      message: 'Price must be positive unless it is a free trial',
      path: ['amountPaise'],
    },
  );

const updateSubscriptionSchema = z
  .object(subscriptionFields)
  .strict()
  .partial()
  .refine((subscription) => Object.keys(subscription).length > 0, {
    message: 'At least one field must be provided',
  });

const subscriptionIdSchema = z.string().regex(/^[a-f\d]{24}$/i, {
  message: 'Invalid subscription ID',
});

module.exports = {
  createSubscriptionSchema,
  updateSubscriptionSchema,
  subscriptionIdSchema,
};
