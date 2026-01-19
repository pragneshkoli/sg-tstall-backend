const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { 
    deductTokens, 
    getOfficeBalance, 
    getBlocks,
    getFloors,
    getOffices,
    getHistoryLimited,
    updateTransaction
} = require('../controllers/serviceController');

// Accessible by Employee AND Admin
router.use(protect);
router.use(authorize('employee', 'admin'));

router.get('/blocks', getBlocks);
router.get('/floors/:block', getFloors);
router.get('/offices/:block/:floor', getOffices);
router.get('/history-limited/:userId', getHistoryLimited);
router.put('/transaction/:id', updateTransaction);

router.post('/deduct', deductTokens);
router.get('/office/:id/balance', getOfficeBalance);

module.exports = router;
