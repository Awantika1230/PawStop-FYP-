
const express = require('express');
const router = express.Router();

const {
    saveDriverProfile,
    getDriverProfile,
    updateDriverProfile,
    updateDriverAvailability,
    getAvailableRideRequests,
    acceptRideRequest,
    rejectRideRequest,
    getDriverRideHistory,
    startRide,
    completeRide
} = require('../controllers/driverController');

const {
    verifyToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// All routes require an authenticated driver
router.use(verifyToken);
router.use(authorizeRole('driver'));

// Driver profile
router.get('/profile', getDriverProfile);
router.post('/profile', saveDriverProfile);
router.put('/profile', updateDriverProfile);

// Driver availability
router.patch('/availability', updateDriverAvailability);

// Driver ride requests
router.get('/ride-requests', getAvailableRideRequests);
router.patch('/ride-requests/:id/accept', acceptRideRequest);
router.patch('/ride-requests/:id/reject', rejectRideRequest);
router.get('/ride-history', getDriverRideHistory);
router.patch('/ride-requests/:id/start', startRide);
router.patch('/ride-requests/:id/complete', completeRide);
module.exports = router;
