
const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');

require('dotenv').config();

const app = express();

// Database connection
require('./config/db');

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded pet pictures
app.use(
    '/uploads',
    express.static(path.join(__dirname, 'uploads'))
);

// Authentication routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// Pet Management routes
const petRoutes = require('./routes/petRoutes');
app.use('/api/pets', petRoutes);

// Driver Management routes
const driverRoutes = require('./routes/driverRoutes');
app.use('/api/drivers', driverRoutes);

const notificationRoutes = require('./routes/notificationRoutes');
app.use('/api/notifications', notificationRoutes);

// Home route
app.get('/', (req, res) => {
    res.send('Welcome to PawStop Backend!');
});

// Handle image upload errors
app.use((err, req, res, next) => {

    if (err instanceof multer.MulterError) {

        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                message: 'Pet image must not exceed 5 MB.'
            });
        }

        return res.status(400).json({
            message: 'There was a problem uploading the pet image.'
        });
    }

    if (
        err.message ===
        'Only JPG, PNG and WEBP images are allowed.'
    ) {
        return res.status(400).json({
            message: err.message
        });
    }

    console.error('Server error:', err);

    return res.status(500).json({
        message: 'An unexpected server error occurred.'
    });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`PawStop server is running on port ${PORT}`);
});
