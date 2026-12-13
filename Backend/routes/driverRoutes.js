
const express = require('express');
const router = express.Router();

const {
    saveDriverProfile,
    getDriverProfile,
    updateDriverProfile,
    updateDriverAvailability
} = require('../controllers/driverController');

const {
    verifyToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// Get existing driver profile
router.get(
    '/profile',
    verifyToken,
    authorizeRole('driver'),
    getDriverProfile
);

// Save new driver profile
router.post(
    '/profile',
    verifyToken,
    authorizeRole('driver'),
    saveDriverProfile
);

// Update existing driver profile
router.put(
    '/profile',
    verifyToken,
    authorizeRole('driver'),
    updateDriverProfile
);

// Update driver availability
router.patch(
    '/availability',
    verifyToken,
    authorizeRole('driver'),
    updateDriverAvailability
);

module.exports = router;
