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

module.exports = { loginUser };
