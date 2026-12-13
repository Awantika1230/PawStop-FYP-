
const express = require('express');
const router = express.Router();

const {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
} = require('../controllers/notificationController');

const { verifyToken } = require('../middleware/authMiddleware');

// All notification routes require login
router.get('/', verifyToken, getNotifications);

router.patch('/read-all', verifyToken, markAllNotificationsRead);

router.patch('/:id/read', verifyToken, markNotificationRead);

module.exports = router;
