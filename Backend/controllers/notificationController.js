
const db = require('../config/db');
const connection = db.promise();

// Get notifications for the logged-in user
const getNotifications = async (req, res) => {
    try {
        const userId = req.user.userId;

        const [notifications] = await connection.query(
            `SELECT notification_id, title, message,
                    notification_type, is_read, created_at
             FROM notifications
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [userId]
        );

        const unreadCount = notifications.filter(
            notification => notification.is_read === 0
        ).length;

        res.status(200).json({
            message: 'Notifications retrieved successfully.',
            unreadCount,
            notifications
        });

    } catch (error) {
        console.error('Get notifications error:', error);

        res.status(500).json({
            message: 'Unable to retrieve notifications.'
        });
    }
};


// Mark one notification as read
const markNotificationRead = async (req, res) => {
    try {
        const userId = req.user.userId;
        const notificationId = req.params.id;

        const [result] = await connection.query(
            `UPDATE notifications
             SET is_read = 1
             WHERE notification_id = ?
             AND user_id = ?`,
            [notificationId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Notification not found.'
            });
        }

        res.status(200).json({
            message: 'Notification marked as read.'
        });

    } catch (error) {
        console.error('Mark notification read error:', error);

        res.status(500).json({
            message: 'Unable to update notification.'
        });
    }
};


// Mark all notifications as read
const markAllNotificationsRead = async (req, res) => {
    try {
        const userId = req.user.userId;

        await connection.query(
            `UPDATE notifications
             SET is_read = 1
             WHERE user_id = ? AND is_read = 0`,
            [userId]
        );

        res.status(200).json({
            message: 'All notifications marked as read.'
        });

    } catch (error) {
        console.error('Mark all notifications read error:', error);

        res.status(500).json({
            message: 'Unable to update notifications.'
        });
    }
};


// Create a notification for a user
const createNotification = async (
    userId,
    title,
    message,
    notificationType = 'system'
) => {
    const allowedTypes = ['booking', 'ride', 'rescue', 'system'];

    if (!allowedTypes.includes(notificationType)) {
        throw new Error('Invalid notification type.');
    }

    const [result] = await connection.query(
        `INSERT INTO notifications
         (user_id, title, message, notification_type)
         VALUES (?, ?, ?, ?)`,
        [userId, title, message, notificationType]
    );

    return result.insertId;
};


module.exports = {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    createNotification
};
