'use strict';
const express = require('express');
const router  = express.Router({ mergeParams: true });
const { getComments, createComment, moderateComment, getAllComments, deleteComment } = require('../controllers/commentController');
const { protect, isEditor, optionalAuth } = require('../middleware/auth');

router.get('/all',          protect, isEditor, getAllComments);
router.get('/',             optionalAuth, getComments);
router.post('/',            optionalAuth, createComment);
router.put('/:id/status',   protect, isEditor, moderateComment);
router.delete('/:id',       protect, isEditor, deleteComment);
module.exports = router;
