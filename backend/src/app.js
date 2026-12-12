const express = require('express');
const healthRouter = require('./routes/health.routes');
const subscriptionRouter = require('./routes/subscription.routes');

const app = express();

app.use(express.json());
app.use('/health', healthRouter);
app.use('/api/subscriptions', subscriptionRouter);

module.exports = app;
