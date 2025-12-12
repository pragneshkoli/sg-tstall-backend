const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const Tier = require('../models/Tier');
const User = require('../models/User');
const Employee = require('../models/Employee');
const connectDB = require('../config/db');

dotenv.config(); // Loads .env from CWD (backend/)

// Check if running from utils or root
// If running from backend root: require('dotenv').config() is enough if .env is there.

const importData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        
        console.log('DB Connected...');

        // Clear Data
        await Admin.deleteMany();
        await Tier.deleteMany();
        await User.deleteMany();
        await Employee.deleteMany();
        // await Transaction.deleteMany();

        console.log('Data Destroyed...');

        // 1. Create Admin
        const salt = await bcrypt.genSalt(10);
        const adminHash = await bcrypt.hash('123456', salt);
        
        await Admin.create({
            username: 'admin',
            password: adminHash
        });

        console.log('Admin Created (user: admin, pass: 123456)');

        // 2. Create Tiers
        const regularTier = await Tier.create({ name: 'Regular', price: 10 });
        const premiumTier = await Tier.create({ name: 'Premium', price: 15 });

        console.log('Tiers Created');

        // 3. Create Test User
        const userHash = await bcrypt.hash('123456', salt);
        await User.create({
            name: 'Acme Corp',
            username: 'office101',
            password: userHash,
            location: { block: 'A', floor: '1', officeNo: '101' },
            tier: regularTier._id,
            balance: 100
        });

        console.log('User Created (office101 / 123456)');
        
        // 4. Create Employee
        const empHash = await bcrypt.hash('123456', salt);
        await Employee.create({
            name: 'Ramu Kaka',
            username: 'ramu',
            password: empHash
        });

        console.log('Employee Created (ramu / 123456)');

        console.log('Data Imported!');
        process.exit();
    } catch (error) {
        console.error(`${error}`);
        process.exit(1);
    }
};

importData();
