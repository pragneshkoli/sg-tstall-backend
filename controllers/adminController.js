const Admin = require('../models/Admin');
const Employee = require('../models/Employee');
const User = require('../models/User');
const Tier = require('../models/Tier');
const Transaction = require('../models/Transaction');
const bcrypt = require('bcryptjs');

// --- Tiers ---
const getTiers = async (req, res) => {
    const tiers = await Tier.find({});
    res.json(tiers);
};

const createTier = async (req, res) => {
    const { name, price } = req.body;
    const tier = await Tier.create({ name, price });
    res.status(201).json(tier);
};

const updateTier = async (req, res) => {
    const tier = await Tier.findById(req.params.id);
    if (!tier) return res.status(404).json({ message: 'Tier not found' });
    
    tier.price = req.body.price || tier.price;
    // Note: Changing price only affects future transactions.
    await tier.save();
    res.json(tier);
};

// --- Employees ---
const getEmployees = async (req, res) => {
    const employees = await Employee.find({}).select('-password');
    res.json(employees);
};

const createEmployee = async (req, res) => {
    const { name, username, password } = req.body;
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const employee = await Employee.create({
        name,
        username,
        password: hashedPassword
    });

    res.status(201).json({ _id: employee._id, name: employee.name, username: employee.username });
};

const deleteEmployee = async (req, res) => {
     await Employee.findByIdAndDelete(req.params.id);
     res.json({ message: 'Employee removed' });
};

// --- Users (Customers) ---
const getUsers = async (req, res) => {
    const users = await User.find({}).populate('tier').select('-password');
    res.json(users);
};

const createUser = async (req, res) => {
    const { name, username, password, location, tierId, balance } = req.body;

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
        name,
        username,
        password: hashedPassword,
        location,
        tier: tierId,
        balance: balance || 0
    });

    res.status(201).json(user);
};

const updateUserTier = async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.tier = req.body.tierId;
    await user.save();
    res.json(user);
};

// --- Recharge (Credit) ---
const rechargeUser = async (req, res) => {
    const { userId, tokenCount, tierId } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Use provided tier or user's current tier
    const appliedTierId = tierId || user.tier;
    const tier = await Tier.findById(appliedTierId);
    if (!tier) return res.status(400).json({ message: 'Invalid Tier' });

    const price = tier.price;
    const totalAmount = price * tokenCount;

    // Credit Balance
    user.balance += Number(tokenCount);
    await user.save();

    // Create Transaction
    await Transaction.create({
        userId: user._id,
        type: 'CREDIT',
        amount_tokens: tokenCount,
        amount_currency: totalAmount,
        tier_price_snapshot: price,
        performedBy: {
            id: req.user._id,
            role: 'ADMIN' // Only Admins can recharge
        }
    });

    res.json({ 
        message: 'Recharge Successful', 
        newBalance: user.balance, 
        totalPrice: totalAmount 
    });
};

// --- Stats ---
const getDashboardStats = async (req, res) => {
    // 1. Total Served Today (Transaction DEBIT, date > today start)
    const startOfDay = new Date();
    startOfDay.setHours(0,0,0,0);
    
    // Aggregate DEBIT tokens
    const todayDebits = await Transaction.aggregate([
        { $match: { type: 'DEBIT', date: { $gte: startOfDay } } },
        { $group: { _id: null, total: { $sum: '$amount_tokens' } } }
    ]);
    const totalTeaServedToday = todayDebits[0]?.total || 0;

    // 2. Total Pending Dues
    // Find users with negative balance
    const debtors = await User.find({ balance: { $lt: 0 } }).populate('tier');
    let totalPendingDues = 0;
    
    debtors.forEach(u => {
        // Due = Abs(Balance) * Current Tier Price
        // Note: This is an estimate based on current tier
        totalPendingDues += Math.abs(u.balance) * u.tier.price; 
    });

    res.json({
        totalTeaServedToday,
        totalPendingDues,
        activeUsers: await User.countDocuments({ isActive: true })
    });
};

const getDetailedUser = async (req, res) => {
    const user = await User.findById(req.params.id).populate('tier');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const history = await Transaction.find({ userId: user._id })
        .sort({ date: -1 })
        .limit(100);

    res.json({
        user,
        history
    });
};

const updateUserProfile = async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { name, phone, location, password } = req.body;

    user.name = name || user.name;
    user.phone = phone || user.phone;
    if (location) {
        user.location.block = location.block || user.location.block;
        user.location.floor = location.floor || user.location.floor;
        user.location.officeNo = location.officeNo || user.location.officeNo;
    }

    if (password) {
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);
    }

    await user.save();
    res.json(user);
};

module.exports = {
    getTiers, createTier, updateTier,
    getEmployees, createEmployee, deleteEmployee,
    getUsers, createUser, updateUserTier, rechargeUser,
    getDashboardStats, getDetailedUser, updateUserProfile
};
