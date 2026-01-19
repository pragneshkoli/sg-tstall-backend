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

// --- Hierarchy & Restricted History ---

const getBlocks = async (req, res) => {
    const blocks = await User.distinct('location.block', { isActive: true });
    res.json(blocks.filter(b => b != null).sort());
};

const getFloors = async (req, res) => {
    const { block } = req.params;
    const floors = await User.distinct('location.floor', { 'location.block': block, isActive: true });
    res.json(floors.filter(f => f != null).sort());
};

const getOffices = async (req, res) => {
    const { block, floor } = req.params;
    const offices = await User.find({ 
        'location.block': block, 
        'location.floor': floor, 
        isActive: true 
    }).select('name location balance username tier');
    res.json(offices);
};

const getHistoryLimited = async (req, res) => {
    const { userId } = req.params;
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    threeDaysAgo.setHours(0,0,0,0);
    
    const history = await Transaction.find({
        userId,
        date: { $gte: threeDaysAgo }
    })
    .populate('performedBy.id', 'name')
    .sort({ date: -1 });
    
    res.json(history);
};

const updateTransaction = async (req, res) => {
    const { id } = req.params;
    const { amount_tokens } = req.body;
    
    const transaction = await Transaction.findById(id);
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
    
    // Check if it's today
    const txnDate = new Date(transaction.date).setHours(0,0,0,0);
    const today = new Date().setHours(0,0,0,0);
    
    if (txnDate !== today) {
        return res.status(400).json({ message: 'Only today\'s transactions can be edited' });
    }
    
    const user = await User.findById(transaction.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    // Update logic: Adjust user balance
    if (transaction.type === 'DEBIT') {
        user.balance += transaction.amount_tokens; // Revert
        user.balance -= Number(amount_tokens); // Apply new
        transaction.amount_tokens = Number(amount_tokens);
    } else {
        // CREDIT (Recharge) edit? Usually admin does this, but requirement says "edit transaction"
        user.balance -= transaction.amount_tokens; // Revert
        user.balance += Number(amount_tokens); // Apply new
        transaction.amount_tokens = Number(amount_tokens);
    }
    
    await user.save();
    await transaction.save();
    
    res.json({ message: 'Transaction updated', transaction, newBalance: user.balance });
};

module.exports = { 
    deductTokens, 
    getOfficeBalance, 
    getBlocks, 
    getFloors, 
    getOffices, 
    getHistoryLimited, 
    updateTransaction 
};
