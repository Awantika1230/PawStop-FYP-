const express = require('express');
const router = express.Router();

const {
    registerUser,
    loginUser,
    acceptCurrentTerms
} = require('../controllers/authControllers');

const { verifyToken, authorizeRole } = require('../middleware/authMiddleware');

const {
    deactivateAccount
} = require('../controllers/accountController');

// Registration route
router.post('/register', registerUser);

// Login route
router.post('/login', loginUser);


// Accept updated Terms & Agreement 
router.post('/accept-terms', verifyToken, acceptCurrentTerms);

// Deactivate account route
router.post('/deactivate', verifyToken, deactivateAccount);


// Protected profile route
router.get('/profile', verifyToken, (req, res) => {
    res.status(200).json({
        message: 'Authentication successful!',
        user: req.user
    });
});

// Temporary Driver-only test route
router.get('/driver-test', verifyToken, authorizeRole('driver'), (req, res) => {
    res.status(200).json({
        message: 'Welcome, Driver! Access granted.'
    });
});

module.exports = router;

