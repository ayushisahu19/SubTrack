const express = require('express');
const healthRouter = require('./routes/health.routes');
const subscriptionRouter = require('./routes/subscription.routes');

const app = express();

app.use(express.json());
app.use('/health', healthRouter);
app.use('/api/subscriptions', subscriptionRouter);
app.use((error, req, res, next) => {
  console.error('Request failed');
  return res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
