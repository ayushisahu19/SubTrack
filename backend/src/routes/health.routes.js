const express = require('express');

const router = express.Router();

router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'SubTrack API is healthy',
  });
});

module.exports = router;
