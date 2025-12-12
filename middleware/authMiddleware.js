const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Employee = require('../models/Employee');
const User = require('../models/User');

const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            let user;
            if (decoded.role === 'admin') {
                user = await Admin.findById(decoded.id).select('-password');
                // Check version
                if (user && decoded.version !== user.tokenVersion) {
                    throw new Error('Session Expired');
                }
            } else if (decoded.role === 'employee') {
                user = await Employee.findById(decoded.id).select('-password');
                if (user && decoded.version !== user.tokenVersion) {
                    throw new Error('Session Expired');
                }
                if (user && !user.isActive) {
                  return res.status(401).json({ message: 'Account Disabled' });
                }
            } else if (decoded.role === 'customer') {
                user = await User.findById(decoded.id).select('-password');
                // Customer multi-session allowed, skipping version check or implementing loose check
                if (user && !user.isActive) {
                    return res.status(401).json({ message: 'Account Disabled' });
                }
            }

            if (!user) {
                return res.status(401).json({ message: 'Not authorized, user not found' });
            }

            req.user = user;
            req.role = decoded.role;
            next();
        } catch (error) {
            console.error(error);
            res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        res.status(401).json({ message: 'Not authorized, no token' });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.role)) {
            return res.status(403).json({ 
                message: `User role ${req.role} is not authorized`
            });
        }
        next();
    };
};

module.exports = { protect, authorize };
