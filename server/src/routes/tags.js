'use strict';
const express = require('express');
const router  = express.Router();
const { getTags, createTag, updateTag, deleteTag } = require('../controllers/tagController');
const { protect, isEditor } = require('../middleware/auth');

router.get('/',        getTags);
router.post('/',       protect, isEditor, createTag);
router.put('/:id',     protect, isEditor, updateTag);
router.delete('/:id',  protect, isEditor, deleteTag);
module.exports = router;
