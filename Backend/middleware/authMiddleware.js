
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const connection = db.promise();

// Verify user authentication and account status
const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Check whether token exists
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Access denied. Please log in first.'
            });
        }

        // Extract and verify token
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Check whether account is active
        const [users] = await connection.execute(
            `SELECT is_active
             FROM users
             WHERE user_id = ?
             LIMIT 1`,
            [decoded.userId]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'User account not found.'
            });
        }

        if (users[0].is_active !== 1) {
            return res.status(403).json({
                message: 'Your account is deactivated. Please contact the administrator.'
            });
        }

        // Store authenticated user details
        req.user = decoded;

        next();

    } catch (error) {

        console.error('Authentication error:', error);

        return res.status(401).json({
            message: 'Invalid or expired token. Please log in again.'
        });
    }
};

// Check user role
const authorizeRole = (...allowedRoles) => {

    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                message: 'Please log in first.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'Access denied. You do not have permission.'
            });
        }

        next();
    };
};

module.exports = {
    verifyToken,
    authorizeRole
};
