const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');

const ensureAdmin = async () => {
    try {
        const adminCount = await Admin.countDocuments();
        
        if (adminCount === 0) {
            console.log('No Admin found. Creating default Admin from .env...');
            
            const username = process.env.ADMIN_USERNAME;
            const password = process.env.ADMIN_PASSWORD;

            if (!username || !password) {
                console.warn('Warning: ADMIN_USERNAME or ADMIN_PASSWORD not set in .env. Skipping Admin creation.');
                return;
            }

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            await Admin.create({
                username,
                password: hashedPassword
            });

            console.log(`Default Admin created: ${username}`);
        } else {
            console.log('Admin account already exists.');
        }
    } catch (error) {
        console.error(`Error ensuring admin: ${error.message}`);
    }
};

module.exports = ensureAdmin;
