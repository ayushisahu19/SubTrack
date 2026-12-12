
const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
    },

    serviceName: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function (value) {
          const isTrial = this.get('isTrial') ?? this.isTrial;
          return (
            Number.isInteger(value) &&
            value >= 0 &&
            (value > 0 || isTrial === true)
          );
        },
        message: 'Price must be a positive integer unless it is a free trial',
      },
    },

    billingCycle: {
      type: String,
      required: true,
      enum: ['monthly', 'yearly'],
    },

    lastBilledDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ['active', 'cancelled'],
      default: 'active',
    },

    isTrial: {
      type: Boolean,
      default: false,
    },

    lastUsedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fetching a user's active subscriptions efficiently.
subscriptionSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
