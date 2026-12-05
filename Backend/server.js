const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Database connection
require('./config/db');

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// Pet Management routes
const petRoutes = require('./routes/petRoutes');
app.use('/api/pets', petRoutes);

// Driver Management routes
const driverRoutes = require('./routes/driverRoutes');
app.use('/api/drivers', driverRoutes);

// Home route
app.get('/', (req, res) => {
    res.send('Welcome to PawStop Backend!');
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`PawStop server is running on port ${PORT}`);
});
