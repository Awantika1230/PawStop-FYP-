
const express = require('express');
const router = express.Router();

const {
    createRideRequest,
    getOwnerRideRequests,
    getRideRequestById,
    cancelRideRequest
} = require('../controllers/rideController');

const {
    verifyToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// All ride request routes require an authenticated Pet Owner
router.use(verifyToken);
router.use(authorizeRole('pet_owner'));

// Create a ride request
router.post('/', createRideRequest);

// Get all ride requests belonging to the logged-in owner
router.get('/', getOwnerRideRequests);

// Get one ride request
router.get('/:id', getRideRequestById);

// Cancel a pending ride request
router.put('/:id/cancel', cancelRideRequest);

module.exports = router;
