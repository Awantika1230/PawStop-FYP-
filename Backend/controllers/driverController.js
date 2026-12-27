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



// Helper: safely convert JSON fields from the database into arrays
const parseDriverArray = (value) => {
    try {
        if (Array.isArray(value)) return value;
        if (!value) return [];
        return JSON.parse(value);
    } catch (error) {
        return [];
    }
};


// Get pending ride requests suitable for the logged-in driver
const getAvailableRideRequests = async (req, res) => {
    try {
        const userId = req.user.userId;
        const promiseDb = db.promise();

        // Get driver profile and vehicle details
        const [driverRows] = await promiseDb.execute(
            `SELECT
                d.driver_id,
                d.accepted_species,
                d.accepted_sizes,
                d.emergency_willingness,
                d.is_available,
                v.pet_capacity,
                v.max_pet_weight
             FROM drivers d
             JOIN driver_vehicles v ON d.driver_id = v.driver_id
             WHERE d.user_id = ?`,
            [userId]
        );

        if (driverRows.length === 0) {
            return res.status(404).json({
                message: 'Please complete your driver profile and vehicle details first.'
            });
        }

        const driver = driverRows[0];

        if (!driver.is_available) {
            return res.status(403).json({
                message: 'You are currently unavailable. Turn on your availability to view ride requests.'
            });
        }

        const acceptedSpecies = parseDriverArray(driver.accepted_species)
            .map(item => String(item).toLowerCase());

        const acceptedSizes = parseDriverArray(driver.accepted_sizes)
            .map(item => String(item).toLowerCase());

        // Get pending requests, their pets and owner information
        const [rows] = await promiseDb.execute(
            `SELECT
                r.request_id,
                r.owner_id,
                r.pickup_address,
                r.destination_address,
                r.ride_type,
                r.urgency_level,
                r.requested_pickup_time,
                r.special_instructions,
                r.created_at,
                u.full_name AS owner_name,
                p.pet_id,
                p.pet_name,
                p.species,
                p.breed,
                p.size,
                p.weight_kg,
                p.special_requirements
             FROM ride_requests r
             JOIN ride_request_pets rp ON r.request_id = rp.request_id
             JOIN pets p ON rp.pet_id = p.pet_id
             JOIN users u ON r.owner_id = u.user_id
             WHERE r.status = 'pending'
               AND r.driver_id IS NULL
               AND NOT EXISTS (
                   SELECT 1
                   FROM driver_ride_responses dr
                   WHERE dr.request_id = r.request_id
                     AND dr.driver_id = ?
               )
             ORDER BY
                CASE WHEN r.urgency_level = 'urgent' THEN 0 ELSE 1 END,
                r.created_at ASC`,
            [driver.driver_id]
        );

        // Group multiple pets belonging to the same request
        const requestsMap = new Map();

        for (const row of rows) {
            if (!requestsMap.has(row.request_id)) {
                requestsMap.set(row.request_id, {
                    requestId: row.request_id,
                    ownerId: row.owner_id,
                    ownerName: row.owner_name,
                    pickupAddress: row.pickup_address,
                    destinationAddress: row.destination_address,
                    rideType: row.ride_type,
                    urgencyLevel: row.urgency_level,
                    requestedPickupTime: row.requested_pickup_time,
                    specialInstructions: row.special_instructions,
                    createdAt: row.created_at,
                    pets: []
                });
            }

            requestsMap.get(row.request_id).pets.push({
                petId: row.pet_id,
                petName: row.pet_name,
                species: row.species,
                breed: row.breed,
                size: row.size,
                weightKg: row.weight_kg,
                specialRequirements: row.special_requirements
            });
        }

        // Filter requests according to driver and vehicle compatibility
        const suitableRequests = [];

        for (const request of requestsMap.values()) {
            const speciesCompatible = request.pets.every(pet =>
                acceptedSpecies.includes(String(pet.species).toLowerCase())
            );

            const sizesCompatible = request.pets.every(pet =>
                !pet.size ||
                acceptedSizes.includes(String(pet.size).toLowerCase())
            );

            const capacityCompatible =
                request.pets.length <= Number(driver.pet_capacity);

            const totalWeight = request.pets.reduce(
                (total, pet) => total + Number(pet.weightKg || 0),
                0
            );

            const weightCompatible =
                driver.max_pet_weight === null ||
                totalWeight <= Number(driver.max_pet_weight);

            const emergencyCompatible =
                request.rideType !== 'rescue' &&
                request.urgencyLevel !== 'urgent'
                    ? true
                    : driver.emergency_willingness !== 'no';

            if (
                speciesCompatible &&
                sizesCompatible &&
                capacityCompatible &&
                weightCompatible &&
                emergencyCompatible
            ) {
                suitableRequests.push(request);
            }
        }

        return res.status(200).json({
            message: 'Available ride requests retrieved successfully.',
            requests: suitableRequests
        });

    } catch (error) {
        console.error('Get available ride requests error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve ride requests.'
        });
    }
};


// Accept a ride request
const acceptRideRequest = async (req, res) => {
    let connection;

    try {
        const userId = req.user.userId;
        const requestId = Number(req.params.id);

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                message: 'Invalid ride request ID.'
            });
        }

        connection = db.promise();
        await connection.beginTransaction();

        const [drivers] = await connection.execute(
            `SELECT driver_id, is_available
             FROM drivers
             WHERE user_id = ?`,
            [userId]
        );

        if (drivers.length === 0 || !drivers[0].is_available) {
            await connection.rollback();

            return res.status(403).json({
                message: 'Your driver profile is unavailable.'
            });
        }

        const driverId = drivers[0].driver_id;

        // Lock the request so two drivers cannot accept it simultaneously
        const [requests] = await connection.execute(
            `SELECT request_id, owner_id, status, driver_id
             FROM ride_requests
             WHERE request_id = ?
             FOR UPDATE`,
            [requestId]
        );

        if (
            requests.length === 0 ||
            requests[0].status !== 'pending' ||
            requests[0].driver_id !== null
        ) {
            await connection.rollback();

            return res.status(409).json({
                message: 'This ride request is no longer available.'
            });
        }

        // Check whether this driver previously rejected the request
        const [previousResponses] = await connection.execute(
            `SELECT response_id
             FROM driver_ride_responses
             WHERE request_id = ? AND driver_id = ?`,
            [requestId, driverId]
        );

        if (previousResponses.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                message: 'You have already rejected this ride request.'
            });
        }

        await connection.execute(
            `UPDATE ride_requests
             SET driver_id = ?, status = 'accepted'
             WHERE request_id = ? AND status = 'pending'`,
            [driverId, requestId]
        );

        await connection.commit();

        // Notify the pet owner after the ride is successfully accepted
        const ownerId = requests[0].owner_id;

        try {
            await createNotification(
                ownerId,
                'Driver Accepted Your Ride',
                `A driver has accepted your ride request #${requestId}.`,
                'ride'
            );
        } catch (notificationError) {
            console.error('Ride acceptance notification error:', notificationError);
        }

        return res.status(200).json({
            message: 'Ride request accepted successfully.'
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error('Accept ride request error:', error);

        return res.status(500).json({
            message: 'Failed to accept ride request.'
        });

    } 
};


// Reject a ride request
const rejectRideRequest = async (req, res) => {
    let connection;

    try {
        const userId = req.user.userId;
        const requestId = Number(req.params.id);

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                message: 'Invalid ride request ID.'
            });
        }

        connection = db.promise();
        await connection.beginTransaction();

        const [drivers] = await connection.execute(
            `SELECT driver_id
             FROM drivers
             WHERE user_id = ?`,
            [userId]
        );

        if (drivers.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: 'Driver profile not found.'
            });
        }

        const driverId = drivers[0].driver_id;

        // Lock the request before recording the rejection
        const [requests] = await connection.execute(
            `SELECT request_id, status, driver_id
             FROM ride_requests
             WHERE request_id = ?
             FOR UPDATE`,
            [requestId]
        );

        if (
            requests.length === 0 ||
            requests[0].status !== 'pending' ||
            requests[0].driver_id !== null
        ) {
            await connection.rollback();

            return res.status(409).json({
                message: 'This ride request is no longer available.'
            });
        }

        await connection.execute(
            `INSERT INTO driver_ride_responses
             (request_id, driver_id, response)
             VALUES (?, ?, 'rejected')`,
            [requestId, driverId]
        );

        await connection.commit();

        return res.status(200).json({
            message: 'Ride request rejected successfully.'
        });

    } catch (error) {
        if (connection) await connection.rollback();

        // Error code 1062 means this driver already rejected this request
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'You have already rejected this ride request.'
            });
        }

        console.error('Reject ride request error:', error);

        return res.status(500).json({
            message: 'Failed to reject ride request.'
        });

    } 
};


// Get all rides assigned to the logged-in driver
const getDriverRideHistory = async (req, res) => {
    try {
        // Find the driver's driver_id
        const [driverRows] = await db.promise().execute(
            'SELECT driver_id FROM drivers WHERE user_id = ?',
            [req.user.userId]
        );

        if (driverRows.length === 0) {
            return res.status(404).json({
                message: 'Driver profile not found.'
            });
        }

        const driverId = driverRows[0].driver_id;

        // Get all ride requests assigned to this driver
        const [rows] = await db.promise().execute(
            `SELECT
                rr.request_id,
                rr.pickup_address,
                rr.destination_address,
                rr.ride_type,
                rr.urgency_level,
                rr.requested_pickup_time,
                rr.special_instructions,
                rr.status,
                rr.created_at,
                u.full_name AS owner_name,
                u.phone AS owner_phone,
                p.pet_id,
                p.pet_name,
                p.species,
                p.breed,
                p.size,
                p.weight_kg,
                p.special_requirements
            FROM ride_requests rr
            JOIN users u ON rr.owner_id = u.user_id
            LEFT JOIN ride_request_pets rrp
                ON rr.request_id = rrp.request_id
            LEFT JOIN pets p
                ON rrp.pet_id = p.pet_id
            WHERE rr.driver_id = ?
            ORDER BY rr.created_at DESC`,
            [driverId]
        );

        // Group pets belonging to the same ride request
        const rides = {};

        rows.forEach(row => {
            if (!rides[row.request_id]) {
                rides[row.request_id] = {
                    request_id: row.request_id,
                    pickup_address: row.pickup_address,
                    destination_address: row.destination_address,
                    ride_type: row.ride_type,
                    urgency_level: row.urgency_level,
                    requested_pickup_time: row.requested_pickup_time,
                    special_instructions: row.special_instructions,
                    status: row.status,
                    created_at: row.created_at,
                    owner_name: row.owner_name,
                    owner_phone: row.owner_phone,
                    pets: []
                };
            }

            if (row.pet_id) {
                rides[row.request_id].pets.push({
                    pet_id: row.pet_id,
                    pet_name: row.pet_name,
                    species: row.species,
                    breed: row.breed,
                    size: row.size,
                    weight_kg: row.weight_kg,
                    special_requirements: row.special_requirements
                });
            }
        });

        return res.status(200).json({
            message: 'Driver ride history retrieved successfully.',
            rides: Object.values(rides)
        });

    } catch (error) {
        console.error('Get driver ride history error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve driver ride history.'
        });
    }
};



// Update ride status (Driver)
const updateDriverRideStatus = async (req, res, expectedStatus, newStatus, notificationTitle, notificationMessage) => {
    try {
        const requestId = req.params.id;
        const userId = req.user.userId;

        if (!requestId || isNaN(Number(requestId))) {
            return res.status(400).json({
                message: 'Invalid ride request ID.'
            });
        }

        // Find the ride assigned to this driver
        const [rides] = await db.promise().execute(
            `SELECT rr.request_id, rr.owner_id, rr.status, d.driver_id
             FROM ride_requests rr
             JOIN drivers d ON rr.driver_id = d.driver_id
             WHERE rr.request_id = ? AND d.user_id = ?`,
            [requestId, userId]
        );

        if (rides.length === 0) {
            return res.status(404).json({
                message: 'Ride not found or not assigned to you.'
            });
        }

        const ride = rides[0];

        // Check whether the status transition is allowed
        if (ride.status !== expectedStatus) {
            return res.status(400).json({
                message: `This ride cannot be updated. Current status: ${ride.status}.`
            });
        }

        // Update only if the ride still has the expected status
        const [result] = await db.promise().execute(
            `UPDATE ride_requests
             SET status = ?, updated_at = NOW()
             WHERE request_id = ?
             AND driver_id = ?
             AND status = ?`,
            [newStatus, requestId, ride.driver_id, expectedStatus]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                message: 'Ride status has already changed. Please refresh.'
            });
        }

        // Notify the pet owner
        await createNotification(
            ride.owner_id,
            notificationTitle,
            notificationMessage,
            'ride'
        );

        return res.status(200).json({
            message: `Ride status updated to ${newStatus} successfully.`,
            status: newStatus
        });

    } catch (error) {
        console.error('Update driver ride status error:', error);

        return res.status(500).json({
            message: 'Failed to update ride status.'
        });
    }
};


// Start an accepted ride
const startRide = async (req, res) => {
    return updateDriverRideStatus(
        req,
        res,
        'accepted',
        'in_progress',
        'Your Ride Has Started',
        `Your driver has started ride request #${req.params.id}.`
    );
};


// Complete an ongoing ride
const completeRide = async (req, res) => {
    return updateDriverRideStatus(
        req,
        res,
        'in_progress',
        'completed',
        'Your Ride Has Been Completed',
        `Your ride request #${req.params.id} has been completed.`
    );
};


// Export controller functions
module.exports = {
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
};





