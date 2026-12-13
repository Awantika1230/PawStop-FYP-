
const express = require('express');
const router = express.Router();

const {
    addPet,
    getMyPets,
    updatePet,
    deletePet
} = require('../controllers/petController');

const { verifyToken } = require('../middleware/authMiddleware');
const uploadPetImage = require('../middleware/petUpload');

// Add a new pet with an optional picture
router.post(
    '/',
    verifyToken,
    uploadPetImage.single('petImage'),
    addPet
);

// Get all pets belonging to the logged-in user
router.get(
    '/',
    verifyToken,
    getMyPets
);

// Update a pet and optionally replace its picture
router.put(
    '/:id',
    verifyToken,
    uploadPetImage.single('petImage'),
    updatePet
);

// Delete a pet
router.delete(
    '/:id',
    verifyToken,
    deletePet
);

module.exports = router;
