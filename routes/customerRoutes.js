const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { getMyProfile, getMyHistory } = require('../controllers/customerController');

router.use(protect);
router.use(authorize('customer'));

router.get('/me', getMyProfile);
router.get('/history', getMyHistory);

module.exports = router;
