const User = require('../models/User');
const Transaction = require('../models/Transaction');

// @desc    Deduct tokens (Serve Tea)
// @route   POST /api/v1/service/deduct
// @access  Employee (or Admin)
const deductTokens = async (req, res) => {
    const { userId, count } = req.body;
    const tokenCount = Number(count);
    
    if (tokenCount <= 0) {
        return res.status(400).json({ message: 'Count must be positive' });
    }

    const user = await User.findById(userId);
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    // Validation: Overdraft Check
    // Max negative is -100
    // If current balance - count < -100 -> Block
    if ((user.balance - tokenCount) < -100) {
        return res.status(400).json({ 
            message: `Overdraft Limit Exceeded. Current Balance is ${user.balance}. Cannot serve ${tokenCount} teas.` 
        });
    }

    // Atomic Update? Or simple save?
    // Using Save for Middleware hooks if needed, but atomic is safer for concurrency.
    // However, for this scale, locking/atomic findOneAndUpdate is fine.
    // Let's use simple logic for readability.
    
    user.balance -= tokenCount;
    await user.save();

    await Transaction.create({
        userId: user._id,
        type: 'DEBIT',
        amount_tokens: tokenCount,
        performedBy: {
            id: req.user._id,
            role: req.role.toUpperCase()
        }
    });

    res.json({
        message: 'Tea Served',
        newBalance: user.balance
    });
};

const getOfficeBalance = async (req, res) => {
    const user = await User.findById(req.params.id).select('balance name location');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
};

// Reuse logic from Admin controller or duplicate simple find?
// Let's just import User model here.
const getUsersForService = async (req, res) => {
    // Return id, name, username, location, balance.
    const users = await User.find({ isActive: true }).select('name username location balance');
    res.json(users);
};

module.exports = { deductTokens, getOfficeBalance, getUsersForService };
