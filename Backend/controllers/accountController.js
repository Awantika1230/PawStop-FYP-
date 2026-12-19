
const db = require('../config/db');

const connection = db.promise();

// Deactivate the currently logged-in user's account
const deactivateAccount = async (req, res) => {

    try {

        const userId = req.user.userId;

        // Check whether the account exists and is active
        const [users] = await connection.execute(
            `SELECT user_id, is_active
             FROM users
             WHERE user_id = ?
             LIMIT 1`,
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: 'User account not found.'
            });
        }

        if (users[0].is_active !== 1) {
            return res.status(400).json({
                message: 'Your account is already deactivated.'
            });
        }

        // Deactivate account without deleting existing records
        await connection.execute(
            `UPDATE users
             SET is_active = 0,
                 deactivated_at = NOW()
             WHERE user_id = ?`,
            [userId]
        );

        return res.status(200).json({
            message: 'Your PawStop account has been deactivated successfully.',
            accountDeactivated: true
        });

    } catch (error) {

        console.error('Account deactivation error:', error);

        return res.status(500).json({
            message: 'Unable to deactivate your account. Please try again.'
        });
    }
};

module.exports = {
    deactivateAccount
};
