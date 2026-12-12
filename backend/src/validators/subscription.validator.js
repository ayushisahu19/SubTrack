const { z } = require('zod');

const subscriptionFields = {
  serviceName: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(50),
  amountPaise: z.number().int().nonnegative(),
  billingCycle: z.enum(['monthly', 'yearly']),
  lastBilledDate: z
    .union([z.iso.datetime({ offset: true }), z.iso.date()])
    .transform((value) => new Date(value)),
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
