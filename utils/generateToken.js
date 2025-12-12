const jwt = require('jsonwebtoken');

const generateToken = (id, role, version) => {
    return jwt.sign({ id, role, version }, process.env.JWT_SECRET, {
        expiresIn: '30d'
    });
};

module.exports = generateToken;
