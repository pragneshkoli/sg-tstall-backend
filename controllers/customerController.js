const User = require('../models/User');
const Transaction = require('../models/Transaction');

const getMyProfile = async (req, res) => {
    const user = await User.findById(req.user._id).populate('tier', 'name price');
    res.json({ success: true, data: user });
};

const getMyHistory = async (req, res) => {
    const history = await Transaction.find({ userId: req.user._id })
        .sort({ date: -1 })
        .limit(50);
        
    res.json({ success: true, data: history });
};

module.exports = { getMyProfile, getMyHistory };
