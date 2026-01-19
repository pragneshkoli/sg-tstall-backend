const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
    getTiers, createTier, updateTier,
    getEmployees, createEmployee, deleteEmployee,
    getUsers, createUser, updateUserTier, rechargeUser,
    getDashboardStats, getDetailedUser, updateUserProfile
} = require('../controllers/adminController');

// All routes here require Admin role
router.use(protect);
router.use(authorize('admin'));

router.get('/stats', getDashboardStats);

router.route('/tier').get(getTiers).post(createTier);
router.put('/tier/:id', updateTier);

router.route('/employee').get(getEmployees).post(createEmployee);
router.delete('/employee/:id', deleteEmployee);

router.route('/user').get(getUsers).post(createUser);
router.route('/user/:id').get(getDetailedUser).put(updateUserProfile);
router.put('/user/:id/tier', updateUserTier);

router.post('/recharge', rechargeUser);

module.exports = router;
