const express = require('express');
const requireFirebaseUser = require('../middleware/firebase-auth.middleware');
const requireAuthenticatedUid = require('../middleware/authenticated-uid.middleware');
const controller = require('../controllers/subscription.controller');

const router = express.Router();
router.use(requireFirebaseUser, requireAuthenticatedUid);

router.get('/', controller.list);
router.post('/', controller.create);
router.get('/summary', controller.summary);
router.get('/upcoming', controller.upcoming);

// IMPORTANT: leakage must be before /:id
router.get('/leakage', controller.leakage);

router.get('/:id', controller.get);
router.patch('/:id', controller.update);
router.patch('/:id/cancel', controller.cancel);
router.delete('/:id', controller.remove);
module.exports = router;
