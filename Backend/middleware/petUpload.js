
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

// Where uploaded pet pictures will be stored
const storage = multer.diskStorage({

    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '../uploads/pets'));
    },

    filename: function (req, file, cb) {

        // Generate a unique filename
        const uniqueName = crypto.randomUUID();

        // Get the original file extension
        const extension = path.extname(file.originalname).toLowerCase();

        cb(null, `pet-${uniqueName}${extension}`);
    }
});

// Accept image files only
const fileFilter = (req, file, cb) => {

    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only JPG, PNG and WEBP images are allowed.'));
    }
};

// Configure Multer
const uploadPetImage = multer({

    storage: storage,

    fileFilter: fileFilter,

    limits: {
        fileSize: 5 * 1024 * 1024 // Maximum 5 MB
    }

});

// Export middleware
module.exports = uploadPetImage;
