
const db = require('../config/db');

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

        const [result] = await db.promise().execute(
            `INSERT INTO pets
            (owner_id, pet_name, species, breed, age_years,
             weight_kg, size, special_requirements)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                ownerId,
                petName,
                species,
                breed || null,
                age !== '' && age != null ? age : null,
                weight !== '' && weight != null ? weight : null,
                size || null,
                requirements || null
            ]
        );

        return res.status(201).json({
            message: 'Pet added successfully!',
            petId: result.insertId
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
            'SELECT * FROM pets WHERE owner_id = ? ORDER BY created_at DESC',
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

        const [result] = await db.promise().execute(
            `UPDATE pets
             SET pet_name = ?,
                 species = ?,
                 breed = ?,
                 age_years = ?,
                 weight_kg = ?,
                 size = ?,
                 special_requirements = ?
             WHERE pet_id = ? AND owner_id = ?`,
            [
                petName,
                species,
                breed || null,
                age !== '' && age != null ? age : null,
                weight !== '' && weight != null ? weight : null,
                size || null,
                requirements || null,
                petId,
                ownerId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Pet not found or you do not have permission to edit it.'
            });
        }

        return res.status(200).json({
            message: 'Pet updated successfully!'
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

        const [result] = await db.promise().execute(
            'DELETE FROM pets WHERE pet_id = ? AND owner_id = ?',
            [petId, ownerId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Pet not found or you do not have permission to delete it.'
            });
        }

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
