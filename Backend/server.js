
const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const https = require('https');

require('dotenv').config();

const app = express();

// Database connection
require('./config/db');

// HTTPS certificate and private key
const sslOptions = {
    key: fs.readFileSync(
        path.join(__dirname, 'certificates', 'localhost-key.pem')
    ),
    cert: fs.readFileSync(
        path.join(__dirname, 'certificates', 'localhost.pem')
    )
};

// Middleware
app.use(cors({
    origin: 'https://localhost:5000'
}));

app.use(express.json());

// Serve uploaded pet pictures
app.use(
    '/uploads',
    express.static(path.join(__dirname, 'uploads'))
);

// Serve PawStop frontend files
app.use(express.static(
    path.join(__dirname, '..', 'Frontend')
));

// Authentication routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// Pet Management routes
const petRoutes = require('./routes/petRoutes');
app.use('/api/pets', petRoutes);

// Driver Management routes
const driverRoutes = require('./routes/driverRoutes');
app.use('/api/drivers', driverRoutes);

// Notification routes
const notificationRoutes = require('./routes/notificationRoutes');
app.use('/api/notifications', notificationRoutes);

// Ride Booking routes
const rideRoutes = require('./routes/rideRoutes');
app.use('/api/rides', rideRoutes);

// Home route
app.get('/', (req, res) => {
    res.sendFile(
        path.join(__dirname, '..', 'Frontend', 'index.html')
    );
});

// Handle image upload and server errors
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

// Start HTTPS server
const PORT = process.env.PORT || 5000;

https.createServer(sslOptions, app).listen(PORT, () => {
    console.log('====================================');
    console.log('       PawStop HTTPS Server');
    console.log('====================================');
    console.log(`PawStop is running at https://localhost:${PORT}`);
    console.log('HTTPS connection enabled!');
});
