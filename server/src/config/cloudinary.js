// ─────────────────────────────────────────────────────────────────────────────
// src/config/cloudinary.js
// Configures Cloudinary SDK and exports a multer-cloudinary storage engine.
// ─────────────────────────────────────────────────────────────────────────────
'use strict';

const cloudinary              = require('cloudinary').v2;
const { CloudinaryStorage }   = require('multer-storage-cloudinary');
const multer                  = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Storage engine — stores files in the 'educms' folder on Cloudinary
const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder:         'educms',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf'],
    transformation:  [{ width: 1200, crop: 'limit' }],
    public_id:       `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`,
  }),
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg','image/png','image/gif','image/webp','application/pdf'];
    allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error('File type not allowed'));
  },
});

module.exports = { cloudinary, upload };
