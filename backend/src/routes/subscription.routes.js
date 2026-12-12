const express = require('express');
const requireAuthenticatedUid = require('../middleware/authenticated-uid.middleware');
const controller = require('../controllers/subscription.controller');

const router = express.Router();

router.use(requireAuthenticatedUid);
router.get('/', controller.list);
router.post('/', controller.create);
router.get('/:id', controller.get);
router.patch('/:id', controller.update);
router.patch('/:id/cancel', controller.cancel);

module.exports = router;
