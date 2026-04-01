'use strict';
const express = require('express');
const router  = express.Router();
const { uploadMedia, getMedia, deleteMedia, updateMedia } = require('../controllers/mediaController');
const { protect, isAuthor } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

router.post('/upload',  protect, isAuthor, upload.single('file'), uploadMedia);
router.get('/',         protect, isAuthor, getMedia);
router.put('/:id',      protect, isAuthor, updateMedia);
router.delete('/:id',   protect, isAuthor, deleteMedia);
module.exports = router;
