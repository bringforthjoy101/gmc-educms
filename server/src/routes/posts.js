'use strict';
const express = require('express');
const router  = express.Router();
const { getPosts, getPost, createPost, updatePost, deletePost } = require('../controllers/postController');
const { protect, isAuthor, isEditor, optionalAuth } = require('../middleware/auth');

router.get('/',        optionalAuth, getPosts);
router.get('/:slug',   optionalAuth, getPost);
router.post('/',       protect, isAuthor, createPost);
router.put('/:id',     protect, isAuthor, updatePost);
router.delete('/:id',  protect, isEditor, deletePost);
module.exports = router;
