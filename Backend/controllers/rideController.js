
const db = require('../config/db');

const connection = db.promise();

// -----------------------------
// CREATE RIDE REQUEST
// -----------------------------

const createRideRequest = async (req, res) => {
    let transactionStarted = false;

    try {
        const ownerId = req.user.userId;

        const {
            petIds,
            pickupAddress,
            pickupLatitude,
            pickupLongitude,
            destinationAddress,
            destinationLatitude,
            destinationLongitude,
            rideType,
            urgencyLevel,
            requestedPickupTime,
            specialInstructions
        } = req.body;

        // Validate required fields
        if (
            !Array.isArray(petIds) ||
            petIds.length === 0 ||
            !pickupAddress ||
            !destinationAddress
        ) {
            return res.status(400).json({
                message: 'Please provide at least one pet, pickup address and destination address.'
            });
        }

        // Validate pet IDs
        const uniquePetIds = [...new Set(petIds.map(Number))];

        if (
            uniquePetIds.some(id => !Number.isInteger(id) || id <= 0)
        ) {
            return res.status(400).json({
                message: 'Invalid pet selection.'
            });
        }

        // Validate ride type
        const allowedRideTypes = ['normal', 'rescue'];

        if (
            rideType &&
            !allowedRideTypes.includes(rideType)
        ) {
            return res.status(400).json({
                message: 'Invalid ride type.'
            });
        }

        // Validate urgency
        const allowedUrgencyLevels = ['normal', 'urgent'];

        if (
            urgencyLevel &&
            !allowedUrgencyLevels.includes(urgencyLevel)
        ) {
            return res.status(400).json({
                message: 'Invalid urgency level.'
            });
        }

        // Validate optional pickup time
        let formattedPickupTime = null;

        if (requestedPickupTime) {
            const pickupDate = new Date(requestedPickupTime);

            if (Number.isNaN(pickupDate.getTime())) {
                return res.status(400).json({
                    message: 'Invalid requested pickup time.'
                });
            }

            formattedPickupTime = pickupDate
                .toISOString()
                .slice(0, 19)
                .replace('T', ' ');
        }

        // Check that all selected pets belong to this owner
        const placeholders = uniquePetIds.map(() => '?').join(',');

        const [ownedPets] = await connection.execute(
            `SELECT pet_id
             FROM pets
             WHERE owner_id = ?
             AND pet_id IN (${placeholders})`,
            [ownerId, ...uniquePetIds]
        );

        if (ownedPets.length !== uniquePetIds.length) {
            return res.status(403).json({
                message: 'One or more selected pets do not belong to your account.'
            });
        }

        // Start transaction
        await connection.beginTransaction();
        transactionStarted = true;

        // Insert ride request
        const [rideResult] = await connection.execute(
            `INSERT INTO ride_requests (
                owner_id,
                pickup_address,
                pickup_latitude,
                pickup_longitude,
                destination_address,
                destination_latitude,
                destination_longitude,
                ride_type,
                urgency_level,
                requested_pickup_time,
                special_instructions
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                ownerId,
                pickupAddress.trim(),
                pickupLatitude ?? null,
                pickupLongitude ?? null,
                destinationAddress.trim(),
                destinationLatitude ?? null,
                destinationLongitude ?? null,
                rideType || 'normal',
                urgencyLevel || 'normal',
                formattedPickupTime,
                specialInstructions || null
            ]
        );

        const requestId = rideResult.insertId;

        // Connect selected pets to this ride request
        for (const petId of uniquePetIds) {
            await connection.execute(
                `INSERT INTO ride_request_pets
                 (request_id, pet_id)
                 VALUES (?, ?)`,
                [requestId, petId]
            );
        }

        // Commit transaction
        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            message: 'Ride request created successfully.',
            requestId,
            status: 'pending',
            selectedPets: uniquePetIds
        });

    } catch (error) {

        if (transactionStarted) {
            await connection.rollback();
        }

        console.error('Create ride request error:', error);

        return res.status(500).json({
            message: 'Unable to create ride request.'
        });
    }
};


// -----------------------------
// GET ALL OWNER RIDE REQUESTS
// -----------------------------

const getOwnerRideRequests = async (req, res) => {
    try {
        const ownerId = req.user.userId;

        const [rows] = await connection.execute(
            `SELECT
                rr.*,
                p.pet_id,
                p.pet_name,
                p.species,
                p.breed
             FROM ride_requests rr
             LEFT JOIN ride_request_pets rrp
                ON rr.request_id = rrp.request_id
             LEFT JOIN pets p
                ON rrp.pet_id = p.pet_id
             WHERE rr.owner_id = ?
             ORDER BY rr.created_at DESC`,
            [ownerId]
        );

        const requestsMap = new Map();

        rows.forEach(row => {
            if (!requestsMap.has(row.request_id)) {
                requestsMap.set(row.request_id, {
                    requestId: row.request_id,
                    ownerId: row.owner_id,
                    pickupAddress: row.pickup_address,
                    pickupLatitude: row.pickup_latitude,
                    pickupLongitude: row.pickup_longitude,
                    destinationAddress: row.destination_address,
                    destinationLatitude: row.destination_latitude,
                    destinationLongitude: row.destination_longitude,
                    rideType: row.ride_type,
                    urgencyLevel: row.urgency_level,
                    requestedPickupTime: row.requested_pickup_time,
                    specialInstructions: row.special_instructions,
                    status: row.status,
                    createdAt: row.created_at,
                    pets: []
                });
            }

            if (row.pet_id !== null) {
                requestsMap.get(row.request_id).pets.push({
                    petId: row.pet_id,
                    petName: row.pet_name,
                    species: row.species,
                    breed: row.breed
                });
            }
        });

        return res.status(200).json({
            message: 'Ride requests retrieved successfully.',
            requests: Array.from(requestsMap.values())
        });

    } catch (error) {
        console.error('Get ride requests error:', error);

        return res.status(500).json({
            message: 'Unable to retrieve ride requests.'
        });
    }
};


// -----------------------------
// GET ONE RIDE REQUEST
// -----------------------------

const getRideRequestById = async (req, res) => {
    try {
        const ownerId = req.user.userId;
        const requestId = Number(req.params.id);

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                message: 'Invalid ride request ID.'
            });
        }

        const [rows] = await connection.execute(
            `SELECT
                rr.*,
                p.pet_id,
                p.pet_name,
                p.species,
                p.breed
             FROM ride_requests rr
             LEFT JOIN ride_request_pets rrp
                ON rr.request_id = rrp.request_id
             LEFT JOIN pets p
                ON rrp.pet_id = p.pet_id
             WHERE rr.request_id = ?
             AND rr.owner_id = ?`,
            [requestId, ownerId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: 'Ride request not found.'
            });
        }

        const request = {
            requestId: rows[0].request_id,
            ownerId: rows[0].owner_id,
            pickupAddress: rows[0].pickup_address,
            pickupLatitude: rows[0].pickup_latitude,
            pickupLongitude: rows[0].pickup_longitude,
            destinationAddress: rows[0].destination_address,
            destinationLatitude: rows[0].destination_latitude,
            destinationLongitude: rows[0].destination_longitude,
            rideType: rows[0].ride_type,
            urgencyLevel: rows[0].urgency_level,
            requestedPickupTime: rows[0].requested_pickup_time,
            specialInstructions: rows[0].special_instructions,
            status: rows[0].status,
            createdAt: rows[0].created_at,
            pets: rows
                .filter(row => row.pet_id !== null)
                .map(row => ({
                    petId: row.pet_id,
                    petName: row.pet_name,
                    species: row.species,
                    breed: row.breed
                }))
        };

        return res.status(200).json({
            message: 'Ride request retrieved successfully.',
            request
        });

    } catch (error) {
        console.error('Get ride request error:', error);

        return res.status(500).json({
            message: 'Unable to retrieve ride request.'
        });
    }
};


// -----------------------------
// CANCEL PENDING RIDE REQUEST
// -----------------------------

const cancelRideRequest = async (req, res) => {
    try {
        const ownerId = req.user.userId;
        const requestId = Number(req.params.id);

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                message: 'Invalid ride request ID.'
            });
        }

        const [result] = await connection.execute(
            `UPDATE ride_requests
             SET status = 'cancelled'
             WHERE request_id = ?
             AND owner_id = ?
             AND status = 'pending'`,
            [requestId, ownerId]
        );

        if (result.affectedRows === 0) {
            const [requests] = await connection.execute(
                `SELECT request_id, status
                 FROM ride_requests
                 WHERE request_id = ?
                 AND owner_id = ?`,
                [requestId, ownerId]
            );

            if (requests.length === 0) {
                return res.status(404).json({
                    message: 'Ride request not found.'
                });
            }

            return res.status(400).json({
                message: 'Only pending ride requests can be cancelled.'
            });
        }

        return res.status(200).json({
            message: 'Ride request cancelled successfully.',
            requestId,
            status: 'cancelled'
        });

    } catch (error) {
        console.error('Cancel ride request error:', error);

        return res.status(500).json({
            message: 'Unable to cancel ride request.'
        });
    }
};


module.exports = {
    createRideRequest,
    getOwnerRideRequests,
    getRideRequestById,
    cancelRideRequest
};
