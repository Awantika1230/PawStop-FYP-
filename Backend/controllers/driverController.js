const db = require('../config/db');
const { createNotification } = require('./notificationController');

// Send a notification without interrupting driver profile operations
const sendDriverNotification = async (userId, title, message) => {
    try {
        await createNotification(
            userId,
            title,
            message,
            'system'
        );

        console.log('Driver notification created successfully.');

    } catch (error) {
        console.error('Driver notification error:', error);
    }
};

// ==========================================
// Save Driver Profile
// ==========================================

const saveDriverProfile = (req, res) => {

    const userId = req.user.userId;

    const {
        fullName,
        phone,
        licenseNumber,
        experience,
        vehicleType,
        vehicleModel,
        registrationNumber,
        availableSeats,
        petCapacity,
        maxPetWeight,
        acceptedSpecies,
        acceptedSizes,
        carrierAvailable,
        seatBeltAvailable,
        extraSpace,
        driverNotes,
        emergencyWillingness,
        emergencyTypes,
        emergencyNotes,
        isAvailable
    } = req.body;

    // Basic validation
    if (
        !fullName ||
        !phone ||
        !licenseNumber ||
        !experience ||
        !vehicleType ||
        !vehicleModel ||
        !registrationNumber ||
        !availableSeats ||
        !petCapacity ||
        !acceptedSpecies ||
        !acceptedSizes ||
        !emergencyWillingness
    ) {
        return res.status(400).json({
            message: 'Please provide all required driver details.'
        });
    }

    if (
        !Array.isArray(acceptedSpecies) ||
        acceptedSpecies.length === 0 ||
        !Array.isArray(acceptedSizes) ||
        acceptedSizes.length === 0
    ) {
        return res.status(400).json({
            message: 'Please select accepted animal species and pet sizes.'
        });
    }

    if (!['yes', 'no', 'case'].includes(emergencyWillingness)) {
        return res.status(400).json({
            message: 'Invalid emergency transportation preference.'
        });
    }

    if (
        emergencyTypes !== undefined &&
        !Array.isArray(emergencyTypes)
    ) {
        return res.status(400).json({
            message: 'Invalid emergency ride types.'
        });
    }

    // Start MySQL transaction
    db.beginTransaction((transactionError) => {

        if (transactionError) {
            return res.status(500).json({
                message: 'Could not start database transaction.'
            });
        }

        // Update registered user's name and phone
        const updateUserSql = `
            UPDATE users
            SET full_name = ?, phone = ?
            WHERE user_id = ?
        `;

        db.query(
            updateUserSql,
            [fullName, phone, userId],
            (userError) => {

                if (userError) {
                    return db.rollback(() => {
                        res.status(500).json({
                            message: 'Could not update user information.',
                            error: userError.message
                        });
                    });
                }

                // Insert driver profile
                const driverSql = `
                    INSERT INTO drivers (
                        user_id,
                        driving_license_number,
                        driving_experience,
                        accepted_species,
                        accepted_sizes,
                        carrier_available,
                        seat_belt_available,
                        extra_space,
                        driver_notes,
                        emergency_willingness,
                        emergency_types,
                        emergency_notes,
                        is_available
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `;

                const driverValues = [
                    userId,
                    licenseNumber,
                    experience,
                    JSON.stringify(acceptedSpecies),
                    JSON.stringify(acceptedSizes),
                    carrierAvailable ? 1 : 0,
                    seatBeltAvailable ? 1 : 0,
                    extraSpace ? 1 : 0,
                    driverNotes || null,
                    emergencyWillingness,
                    JSON.stringify(emergencyTypes || []),
                    emergencyNotes || null,
                    isAvailable ? 1 : 0
                ];

                db.query(
                    driverSql,
                    driverValues,
                    (driverError, driverResult) => {

                        if (driverError) {
                            return db.rollback(() => {
                                res.status(
                                    driverError.code === 'ER_DUP_ENTRY'
                                        ? 409
                                        : 500
                                ).json({
                                    message:
                                        driverError.code === 'ER_DUP_ENTRY'
                                            ? 'A driver profile or licence number already exists.'
                                            : 'Could not save driver profile.',
                                    error: driverError.message
                                });
                            });
                        }

                        const driverId = driverResult.insertId;

                        // Insert vehicle information
                        const vehicleSql = `
                            INSERT INTO driver_vehicles (
                                driver_id,
                                vehicle_type,
                                vehicle_model,
                                registration_number,
                                available_seats,
                                pet_capacity,
                                max_pet_weight
                            )
                            VALUES (?, ?, ?, ?, ?, ?, ?)
                        `;

                        const vehicleValues = [
                            driverId,
                            vehicleType,
                            vehicleModel,
                            registrationNumber,
                            availableSeats,
                            petCapacity,
                            maxPetWeight || null
                        ];

                        db.query(
                            vehicleSql,
                            vehicleValues,
                            (vehicleError) => {

                                if (vehicleError) {
                                    return db.rollback(() => {
                                        res.status(
                                            vehicleError.code === 'ER_DUP_ENTRY'
                                                ? 409
                                                : 500
                                        ).json({
                                            message:
                                                vehicleError.code === 'ER_DUP_ENTRY'
                                                    ? 'This vehicle registration number already exists.'
                                                    : 'Could not save vehicle information.',
                                            error: vehicleError.message
                                        });
                                    });
                                }

                                // Commit transaction
                                db.commit((commitError) => {

                                    if (commitError) {
                                        return db.rollback(() => {
                                            res.status(500).json({
                                                message: 'Could not complete driver profile registration.'
                                            });
                                        });
                                    }

                                    sendDriverNotification(
                                        userId,
                                        'Driver Profile Created! 🐾',
                                        'Your driver profile and vehicle information have been successfully registered with PawStop.'
                                    ).then(() => {
                                        res.status(201).json({
                                            message: 'Driver profile saved successfully!',
                                            driverId: driverId
                                        });
                                    });

                                });

                            }
                        );

                    }
                );

            }
        );

    });

};



// ==========================================
// Get Existing Driver Profile
// ==========================================

const getDriverProfile = (req, res) => {

    const userId = req.user.userId;

    const sql = `
        SELECT
            u.full_name AS fullName,
            u.email AS email,
            u.phone AS phone,

            d.driver_id AS driverId,
            d.driving_license_number AS licenseNumber,
            d.driving_experience AS experience,
            d.accepted_species AS acceptedSpecies,
            d.accepted_sizes AS acceptedSizes,
            d.carrier_available AS carrierAvailable,
            d.seat_belt_available AS seatBeltAvailable,
            d.extra_space AS extraSpace,
            d.driver_notes AS driverNotes,
            d.emergency_willingness AS emergencyWillingness,
            d.emergency_types AS emergencyTypes,
            d.emergency_notes AS emergencyNotes,
            d.is_available AS isAvailable,

            v.vehicle_type AS vehicleType,
            v.vehicle_model AS vehicleModel,
            v.registration_number AS registrationNumber,
            v.available_seats AS availableSeats,
            v.pet_capacity AS petCapacity,
            v.max_pet_weight AS maxPetWeight

        FROM users u

        INNER JOIN drivers d
            ON u.user_id = d.user_id

        INNER JOIN driver_vehicles v
            ON d.driver_id = v.driver_id

        WHERE u.user_id = ?
    `;

    db.query(sql, [userId], (error, results) => {

        if (error) {
            console.error("Get driver profile error:", error);

            return res.status(500).json({
                message: "Could not retrieve driver profile."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Driver profile not found. Please complete your profile."
            });
        }

        const profile = results[0];

        // Convert JSON fields into arrays if necessary
        const parseArray = (value) => {
            if (Array.isArray(value)) {
                return value;
            }

            if (typeof value === "string") {
                try {
                    return JSON.parse(value);
                } catch (error) {
                    return [];
                }
            }

            return [];
        };

        profile.acceptedSpecies = parseArray(profile.acceptedSpecies);
        profile.acceptedSizes = parseArray(profile.acceptedSizes);
        profile.emergencyTypes = parseArray(profile.emergencyTypes);

        // Return saved driver profile
        res.status(200).json({
            message: "Driver profile retrieved successfully!",
            driver: profile
        });

    });

};


// ==========================================
// Update Existing Driver Profile
// ==========================================

const updateDriverProfile = (req, res) => {

    const userId = req.user.userId;

    const {
        fullName,
        phone,
        licenseNumber,
        experience,
        vehicleType,
        vehicleModel,
        registrationNumber,
        availableSeats,
        petCapacity,
        maxPetWeight,
        acceptedSpecies,
        acceptedSizes,
        carrierAvailable,
        seatBeltAvailable,
        extraSpace,
        driverNotes,
        emergencyWillingness,
        emergencyTypes,
        emergencyNotes,
        isAvailable
    } = req.body;

    // Validate required fields
    if (
        !fullName ||
        !phone ||
        !licenseNumber ||
        !experience ||
        !vehicleType ||
        !vehicleModel ||
        !registrationNumber ||
        !Number.isInteger(Number(availableSeats)) ||
        Number(availableSeats) < 1 ||
        !Number.isInteger(Number(petCapacity)) ||
        Number(petCapacity) < 1 ||
        !Array.isArray(acceptedSpecies) ||
        acceptedSpecies.length === 0 ||
        !Array.isArray(acceptedSizes) ||
        acceptedSizes.length === 0 ||
        !['yes', 'no', 'case'].includes(emergencyWillingness)
    ) {
        return res.status(400).json({
            message: 'Please provide valid driver profile details.'
        });
    }

    if (
        maxPetWeight !== null &&
        maxPetWeight !== undefined &&
        maxPetWeight !== '' &&
        (!Number.isFinite(Number(maxPetWeight)) || Number(maxPetWeight) <= 0)
    ) {
        return res.status(400).json({
            message: 'Maximum pet weight must be greater than zero.'
        });
    }

    if (
        emergencyTypes !== undefined &&
        !Array.isArray(emergencyTypes)
    ) {
        return res.status(400).json({
            message: 'Invalid emergency ride types.'
        });
    }

    // Start transaction
    db.beginTransaction((transactionError) => {

        if (transactionError) {
            return res.status(500).json({
                message: 'Could not start database transaction.'
            });
        }

        // Find this driver's existing profile
        const findDriverSql = `
            SELECT driver_id
            FROM drivers
            WHERE user_id = ?
        `;

        db.query(findDriverSql, [userId], (findError, results) => {

            if (findError) {
                return db.rollback(() => {
                    res.status(500).json({
                        message: 'Could not find driver profile.'
                    });
                });
            }

            if (results.length === 0) {
                return db.rollback(() => {
                    res.status(404).json({
                        message: 'Driver profile not found. Please save your profile first.'
                    });
                });
            }

            const driverId = results[0].driver_id;

            // Update user information
            const updateUserSql = `
                UPDATE users
                SET full_name = ?, phone = ?
                WHERE user_id = ?
            `;

            db.query(
                updateUserSql,
                [fullName, phone, userId],
                (userError) => {

                    if (userError) {
                        return db.rollback(() => {
                            res.status(500).json({
                                message: 'Could not update user information.'
                            });
                        });
                    }

                    // Update driver information
                    const updateDriverSql = `
                        UPDATE drivers
                        SET
                            driving_license_number = ?,
                            driving_experience = ?,
                            accepted_species = ?,
                            accepted_sizes = ?,
                            carrier_available = ?,
                            seat_belt_available = ?,
                            extra_space = ?,
                            driver_notes = ?,
                            emergency_willingness = ?,
                            emergency_types = ?,
                            emergency_notes = ?,
                            is_available = ?
                        WHERE driver_id = ?
                    `;

                    const driverValues = [
                        licenseNumber,
                        experience,
                        JSON.stringify(acceptedSpecies),
                        JSON.stringify(acceptedSizes),
                        carrierAvailable ? 1 : 0,
                        seatBeltAvailable ? 1 : 0,
                        extraSpace ? 1 : 0,
                        driverNotes || null,
                        emergencyWillingness,
                        JSON.stringify(emergencyTypes || []),
                        emergencyNotes || null,
                        isAvailable ? 1 : 0,
                        driverId
                    ];

                    db.query(
                        updateDriverSql,
                        driverValues,
                        (driverError) => {

                            if (driverError) {
                                return db.rollback(() => {
                                    res.status(
                                        driverError.code === 'ER_DUP_ENTRY' ? 409 : 500
                                    ).json({
                                        message:
                                            driverError.code === 'ER_DUP_ENTRY'
                                                ? 'This driving licence number is already registered.'
                                                : 'Could not update driver profile.'
                                    });
                                });
                            }

                            // Update vehicle information
                            const updateVehicleSql = `
                                UPDATE driver_vehicles
                                SET
                                    vehicle_type = ?,
                                    vehicle_model = ?,
                                    registration_number = ?,
                                    available_seats = ?,
                                    pet_capacity = ?,
                                    max_pet_weight = ?
                                WHERE driver_id = ?
                            `;

                            const vehicleValues = [
                                vehicleType,
                                vehicleModel,
                                registrationNumber,
                                Number(availableSeats),
                                Number(petCapacity),
                                maxPetWeight === '' || maxPetWeight === null
                                    ? null
                                    : Number(maxPetWeight),
                                driverId
                            ];

                            db.query(
                                updateVehicleSql,
                                vehicleValues,
                                (vehicleError, vehicleResult) => {

                                    if (vehicleError) {
                                        return db.rollback(() => {
                                            res.status(
                                                vehicleError.code === 'ER_DUP_ENTRY' ? 409 : 500
                                            ).json({
                                                message:
                                                    vehicleError.code === 'ER_DUP_ENTRY'
                                                        ? 'This vehicle registration number is already registered.'
                                                        : 'Could not update vehicle information.'
                                            });
                                        });
                                    }

                                    if (vehicleResult.affectedRows === 0) {
                                        return db.rollback(() => {
                                            res.status(404).json({
                                                message: 'Vehicle record not found.'
                                            });
                                        });
                                    }

                                    // Commit transaction
                                    db.commit((commitError) => {

                                        if (commitError) {
                                            return db.rollback(() => {
                                                res.status(500).json({
                                                    message: 'Could not complete profile update.'
                                                });
                                            });
                                        }

                                        sendDriverNotification(
                                            userId,
                                            'Driver Profile Updated! ✏️',
                                            'Your driver profile and vehicle information have been updated successfully.'
                                        ).then(() => {
                                            res.status(200).json({
                                                message: 'Driver profile updated successfully!',
                                                driverId: driverId
                                            });
                                        });

                                    });

                                }
                            );

                        }
                    );

                }
            );

        });

    });

};

// ==========================================
// Update Driver Availability
// ==========================================

const updateDriverAvailability = (req, res) => {

    const userId = req.user.userId;
    const { isAvailable } = req.body;

    // Validate availability value
    if (typeof isAvailable !== 'boolean') {
        return res.status(400).json({
            message: 'Please provide a valid availability status.'
        });
    }

    // Check current driver availability
    const findDriverSql = `
        SELECT is_available
        FROM drivers
        WHERE user_id = ?
    `;

    db.query(findDriverSql, [userId], (findError, results) => {

        if (findError) {
            console.error('Availability lookup error:', findError);

            return res.status(500).json({
                message: 'Could not retrieve driver availability.'
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: 'Driver profile not found.'
            });
        }

        const newStatus = isAvailable ? 1 : 0;
        const currentStatus = Number(results[0].is_available);

        // Do not create duplicate notifications
        if (currentStatus === newStatus) {
            return res.status(200).json({
                message: 'Your availability has not changed.',
                isAvailable: Boolean(currentStatus)
            });
        }

        // Update availability
        const updateSql = `
            UPDATE drivers
            SET is_available = ?
            WHERE user_id = ?
        `;

        db.query(updateSql, [newStatus, userId], (updateError) => {

            if (updateError) {
                console.error('Availability update error:', updateError);

                return res.status(500).json({
                    message: 'Could not update your availability.'
                });
            }

            const title = newStatus
                ? 'You are now Available! 🐾'
                : 'You are now Unavailable';

            const message = newStatus
                ? 'Your PawStop driver status is now Available. You can receive suitable ride requests.'
                : 'Your PawStop driver status is now Unavailable. You will not receive new ride requests while unavailable.';

            sendDriverNotification(userId, title, message).then(() => {

                res.status(200).json({
                    message: 'Availability updated successfully!',
                    isAvailable: Boolean(newStatus)
                });

            });

        });

    });

};

// Export controller functions
module.exports = {
    saveDriverProfile,
    getDriverProfile,
    updateDriverProfile,
    updateDriverAvailability
};



