
const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// User Registration
const registerUser = async (req, res) => {
    try {
        const { fullName, email, phone, password, role } = req.body;

        // Validate required fields
        if (!fullName || !email || !phone || !password || !role) {
            return res.status(400).json({
                message: 'Please fill in all required fields.'
            });
        }

        // Only allow public registration as Pet Owner or Driver
        const allowedRoles = ['pet_owner', 'driver'];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                message: 'Invalid account type selected.'
            });
        }

        // Check whether email already exists
        const [existingUsers] = await db.promise().execute(
            'SELECT user_id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: 'This email is already registered.'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save user with selected role
        await db.promise().execute(
            `INSERT INTO users (full_name, email, phone, password, role)
             VALUES (?, ?, ?, ?, ?)`,
            [fullName, email, phone, hashedPassword, role]
        );

        return res.status(201).json({
            message: 'Registration successful! Welcome to PawStop.'
        });

    } catch (error) {
        console.error('Registration error:', error);

        return res.status(500).json({
            message: 'Something went wrong during registration.'
        });
    }
};

// User Login
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Please enter your email and password.'
            });
        }

        const [users] = await db.promise().execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const token = jwt.sign(
            {
                userId: user.user_id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        return res.status(200).json({
            message: 'Login successful! Welcome back to PawStop.',
            token,
            user: {
                userId: user.user_id,
                fullName: user.full_name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            message: 'Something went wrong during login.'
        });
    }
};

module.exports = { registerUser, loginUser };
