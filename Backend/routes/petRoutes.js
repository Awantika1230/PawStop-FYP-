
const express = require('express');
const router = express.Router();

const {
    addPet,
    getMyPets,
    updatePet,
    deletePet
} = require('../controllers/petController');

const { verifyToken } = require('../middleware/authMiddleware');

// Add a new pet
router.post('/', verifyToken, addPet);

// Get all pets belonging to the logged-in user
router.get('/', verifyToken, getMyPets);

// Update a pet
router.put('/:id', verifyToken, updatePet);

// Delete a pet
router.delete('/:id', verifyToken, deletePet);

module.exports = router;
