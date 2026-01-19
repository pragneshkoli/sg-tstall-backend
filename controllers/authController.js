const Admin = require('../models/Admin');
const Employee = require('../models/Employee');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
// Note: In real app, use bcrypt.compare
// For this demo, assuming plain text or implementing bcrypt here.
// I will implement NO HASHING for simplicity if user didn't ask, BUT `backend.md` assumes hash. 
// I will assume passwords are plain text for simplicity as per "minimal" requirements? 
// No, security best practice: I'll use bcryptjs.

const bcrypt = require('bcryptjs');

// @desc    Auth user & get token
// @route   POST /api/v1/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { username, password } = req.body;
    let user;
    let role;

    // Try finding in Admin
    user = await Admin.findOne({ username });
    if (user) {
        role = 'admin';
    } else {
        // Try Employee
        user = await Employee.findOne({ username });
        if (user) {
            role = 'employee';
        } else {
            // Try Customer
            user = await User.findOne({ username });
            if (user) {
                role = 'customer';
            }
        }
    }

    if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Check Password
    if (await bcrypt.compare(password, user.password)) {
        let version = 0;
        
        if (role === 'admin' || role === 'employee') {
            user.tokenVersion = (user.tokenVersion || 0) + 1;
            await user.save();
            version = user.tokenVersion;
        }
        
        if (role === 'employee' && !user.isActive) {
            return res.status(401).json({ message: 'Account Disabled' });
        }
         if (role === 'customer' && !user.isActive) {
            return res.status(401).json({ message: 'Account Disabled' });
        }

        res.json({
            _id: user._id,
            username: user.username,
            name: user.name || 'Admin',
            role: role, // Return detected role
            token: generateToken(user._id, role, version),
        });
    } else {
        res.status(401).json({ message: 'Invalid credentials' });
    }
};

// @desc    Get user profile
// @route   GET /api/v1/auth/profile
// @access  Private
const getProfile = async (req, res) => {
    const user = req.user;
    if (user) {
        res.json({
            _id: user._id,
            username: user.username,
            name: user.name,
            phone: user.phone,
            role: req.role
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// @desc    Update user profile
// @route   PUT /api/v1/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
    const { name, phone } = req.body;
    const user = req.user;

    if (user) {
        user.name = name || user.name;
        user.phone = phone || user.phone;
        await user.save();
        res.json({
            _id: user._id,
            username: user.username,
            name: user.name,
            phone: user.phone,
            role: req.role
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// @desc    Change user password
// @route   PUT /api/v1/auth/password
// @access  Private
const changePassword = async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const user = req.user;

    // We need to re-fetch with password because middleware excludes it
    let model;
    if (req.role === 'admin') model = Admin;
    else if (req.role === 'employee') model = Employee;
    else model = User;

    const dbUser = await model.findById(user._id);

    if (dbUser && (await bcrypt.compare(oldPassword, dbUser.password))) {
        dbUser.password = await bcrypt.hash(newPassword, 10);
        await dbUser.save();
        res.json({ message: 'Password updated successfully' });
    } else {
        res.status(401).json({ message: 'Invalid old password' });
    }
};

module.exports = { loginUser, getProfile, updateProfile, changePassword };
