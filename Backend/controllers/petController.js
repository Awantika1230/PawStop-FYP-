
const db = require('../config/db');

const {
    createNotification
} = require('./notificationController');


// Helper function to create notifications
// Notification failure will not cancel a successful pet action.
async function sendPetNotification(userId, title, message) {
    try {
        await createNotification(
            userId,
            title,
            message,
            'system'
        );
    } catch (error) {
        console.error('Pet notification error:', error);
    }
}


// Add a new pet
const addPet = async (req, res) => {
    try {
        const {
            petName,
            species,
            breed,
            age,
            weight,
            size,
            requirements
        } = req.body;

        if (!petName || !species) {
            return res.status(400).json({
                message: 'Pet name and species are required.'
            });
        }

        const ownerId = req.user.userId;

        const petImage = req.file
            ? `/uploads/pets/${req.file.filename}`
            : null;

        const [result] = await db.promise().execute(
            `INSERT INTO pets
            (owner_id, pet_name, species, breed, age_years,
             weight_kg, size, special_requirements, pet_image)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                ownerId,
                petName,
                species,
                breed || null,
                age !== '' && age != null ? age : null,
                weight !== '' && weight != null ? weight : null,
                size || null,
                requirements || null,
                petImage
            ]
        );

        // Automatically notify the pet owner
        await sendPetNotification(
            ownerId,
            'Pet added successfully! 🐾',
            `Your pet ${petName} has been added to your PawStop profile.`
        );

        return res.status(201).json({
            message: 'Pet added successfully!',
            petId: result.insertId,
            petImage
        });

    } catch (error) {
        console.error('Add pet error:', error);

        return res.status(500).json({
            message: 'Something went wrong while adding the pet.'
        });
    }
};


// Get pets belonging to the logged-in user
const getMyPets = async (req, res) => {
    try {
        const ownerId = req.user.userId;

        const [pets] = await db.promise().execute(
            `SELECT *
             FROM pets
             WHERE owner_id = ?
             ORDER BY created_at DESC`,
            [ownerId]
        );

        return res.status(200).json({
            message: 'Pets retrieved successfully!',
            pets
        });

    } catch (error) {
        console.error('Get pets error:', error);

        return res.status(500).json({
            message: 'Something went wrong while retrieving pets.'
        });
    }
};


// Update an existing pet
const updatePet = async (req, res) => {
    try {
        const petId = req.params.id;
        const ownerId = req.user.userId;

        const {
            petName,
            species,
            breed,
            age,
            weight,
            size,
            requirements
        } = req.body;

        if (!petName || !species) {
            return res.status(400).json({
                message: 'Pet name and species are required.'
            });
        }

        const petImage = req.file
            ? `/uploads/pets/${req.file.filename}`
            : null;

        const [result] = await db.promise().execute(
            `UPDATE pets
             SET pet_name = ?,
                 species = ?,
                 breed = ?,
                 age_years = ?,
                 weight_kg = ?,
                 size = ?,
                 special_requirements = ?,
                 pet_image = COALESCE(?, pet_image)
             WHERE pet_id = ? AND owner_id = ?`,
            [
                petName,
                species,
                breed || null,
                age !== '' && age != null ? age : null,
                weight !== '' && weight != null ? weight : null,
                size || null,
                requirements || null,
                petImage,
                petId,
                ownerId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Pet not found or you do not have permission to edit it.'
            });
        }

        // Automatically notify the pet owner
        await sendPetNotification(
            ownerId,
            'Pet profile updated! ✏️',
            `Your pet ${petName}'s profile has been updated successfully.`
        );

        return res.status(200).json({
            message: 'Pet updated successfully!',
            petImage
        });

    } catch (error) {
        console.error('Update pet error:', error);

        return res.status(500).json({
            message: 'Something went wrong while updating the pet.'
        });
    }
};


// Delete an existing pet
const deletePet = async (req, res) => {
    try {
        const petId = req.params.id;
        const ownerId = req.user.userId;

        // Get the pet name before deleting it
        const [pets] = await db.promise().execute(
            `SELECT pet_name
             FROM pets
             WHERE pet_id = ? AND owner_id = ?`,
            [petId, ownerId]
        );

        if (pets.length === 0) {
            return res.status(404).json({
                message: 'Pet not found or you do not have permission to delete it.'
            });
        }

        const petName = pets[0].pet_name;

        const [result] = await db.promise().execute(
            'DELETE FROM pets WHERE pet_id = ? AND owner_id = ?',
            [petId, ownerId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Pet not found or you do not have permission to delete it.'
            });
        }

        // Automatically notify the pet owner
        await sendPetNotification(
            ownerId,
            'Pet profile deleted',
            `Your pet ${petName} has been removed from your PawStop profile.`
        );

        return res.status(200).json({
            message: 'Pet deleted successfully!'
        });

    } catch (error) {
        console.error('Delete pet error:', error);

        return res.status(500).json({
            message: 'Something went wrong while deleting the pet.'
        });
    }
};


module.exports = {
    addPet,
    getMyPets,
    updatePet,
    deletePet
};
