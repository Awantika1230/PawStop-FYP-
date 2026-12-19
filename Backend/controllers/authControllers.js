
const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const connection = db.promise();

const CURRENT_AGREEMENT_VERSION = '1.1';

// -----------------------------
// USER REGISTRATION
// -----------------------------

const registerUser = async (req, res) => {
    let transactionStarted = false;

    try {
        const {
            fullName,
            email,
            phone,
            password,
            role,
            termsAccepted
        } = req.body;

        // Validate required fields
        if (!fullName || !email || !phone || !password || !role) {
            return res.status(400).json({
                message: 'Please fill in all required fields.'
            });
        }

        // Agreement must be accepted
        if (termsAccepted !== true) {
            return res.status(400).json({
                message: 'Please accept the Guidelines and Terms & Agreement.'
            });
        }

        // Only allow public registration as Pet Owner or Driver
        const allowedRoles = ['pet_owner', 'driver'];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                message: 'Invalid account type selected.'
            });
        }

        // Validate password
        const passwordPattern =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

        if (!passwordPattern.test(password)) {
            return res.status(400).json({
                message: 'Password does not meet the security requirements.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check whether email already exists
        const [existingUsers] = await connection.execute(
            'SELECT user_id FROM users WHERE email = ?',
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: 'This email is already registered.'
            });
        }

        // Find selected role
        const [roleRows] = await connection.execute(
            'SELECT role_id FROM roles WHERE role_name = ?',
            [role]
        );

        if (roleRows.length === 0) {
            return res.status(400).json({
                message: 'Selected role does not exist.'
            });
        }

        const roleId = roleRows[0].role_id;

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Start transaction
        await connection.beginTransaction();
        transactionStarted = true;

        // 1. Create user
        const [userResult] = await connection.execute(
            `INSERT INTO users
            (full_name, email, phone, password, role)
            VALUES (?, ?, ?, ?, ?)`,
            [
                fullName.trim(),
                normalizedEmail,
                phone.trim(),
                hashedPassword,
                role
            ]
        );

        const newUserId = userResult.insertId;

        // 2. Assign role
        await connection.execute(
            `INSERT INTO user_roles (user_id, role_id)
             VALUES (?, ?)`,
            [newUserId, roleId]
        );

        // 3. Record Terms & Agreement acceptance
        await connection.execute(
            `INSERT INTO terms_acceptances
            (user_id, agreement_version)
            VALUES (?, ?)`,
            [newUserId, CURRENT_AGREEMENT_VERSION]
        );

        // Commit transaction
        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            message: 'Registration successful! Welcome to PawStop.'
        });

    } catch (error) {

        if (transactionStarted) {
            await connection.rollback();
        }

        console.error('Registration error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'This email or agreement record already exists.'
            });
        }

        return res.status(500).json({
            message: 'Something went wrong during registration.'
        });
    }
};


// -----------------------------
// USER LOGIN
// -----------------------------

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Please enter your email and password.'
            });
        }

        // Get user, account status and assigned role
        const [users] = await connection.execute(
            `SELECT
                u.user_id,
                u.full_name,
                u.email,
                u.phone,
                u.password,
                u.is_active,
                COALESCE(r.role_name, u.role) AS assigned_role,
                EXISTS (
                    SELECT 1
                    FROM terms_acceptances ta
                    WHERE ta.user_id = u.user_id
                    AND ta.agreement_version = ?
                ) AS has_accepted_current_terms
            FROM users u
            LEFT JOIN user_roles ur ON u.user_id = ur.user_id
            LEFT JOIN roles r ON ur.role_id = r.role_id
            WHERE u.email = ?
            LIMIT 1`,
            [
                CURRENT_AGREEMENT_VERSION,
                email.trim().toLowerCase()
            ]
        );

        // Check whether user exists
        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        // IMPORTANT: Reject deactivated accounts
        if (Number(user.is_active) !== 1) {
            return res.status(403).json({
                message: 'Your PawStop account is deactivated. Please contact the administrator for reactivation.'
            });
        }

        // Check password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // Generate JWT
        const token = jwt.sign(
            {
                userId: user.user_id,
                email: user.email,
                role: user.assigned_role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        return res.status(200).json({
            message: 'Login successful! Welcome back to PawStop.',
            token,

            requiresAgreement: !Boolean(
                user.has_accepted_current_terms
            ),

            user: {
                userId: user.user_id,
                fullName: user.full_name,
                email: user.email,
                phone: user.phone,
                role: user.assigned_role
            }
        });

    } catch (error) {

        console.error('Login error:', error);

        return res.status(500).json({
            message: 'Something went wrong during login.'
        });
    }
};


// -----------------------------
// ACCEPT CURRENT TERMS & AGREEMENT
// -----------------------------

const acceptCurrentTerms = async (req, res) => {
    try {
        const userId = req.user.userId;

        // Check existing acceptance
        const [existingAcceptance] = await connection.execute(
            `SELECT terms_acceptance_id
             FROM terms_acceptances
             WHERE user_id = ?
             AND agreement_version = ?`,
            [userId, CURRENT_AGREEMENT_VERSION]
        );

        if (existingAcceptance.length === 0) {
            await connection.execute(
                `INSERT INTO terms_acceptances
                 (user_id, agreement_version)
                 VALUES (?, ?)`,
                [userId, CURRENT_AGREEMENT_VERSION]
            );
        }

        return res.status(200).json({
            message: 'Terms & Agreement accepted successfully.',
            agreementAccepted: true
        });

    } catch (error) {

        console.error('Agreement acceptance error:', error);

        return res.status(500).json({
            message: 'Unable to save your agreement acceptance.'
        });
    }
};


// -----------------------------
// EXPORT FUNCTIONS
// -----------------------------

module.exports = {
    registerUser,
    loginUser,
    acceptCurrentTerms
};
