const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { deductTokens, getOfficeBalance, getUsersForService } = require('../controllers/serviceController');

// Accessible by Employee AND Admin
router.use(protect);
router.use(authorize('employee', 'admin'));

router.get('/users', getUsersForService);
router.post('/deduct', deductTokens);
router.get('/office/:id/balance', getOfficeBalance);

module.exports = router;
