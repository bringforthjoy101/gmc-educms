'use strict';
const express = require('express');
const router  = express.Router();
const { getCategories, getCategory, createCategory, updateCategory, deleteCategory } = require('../controllers/categoryController');
const { protect, isEditor } = require('../middleware/auth');

router.get('/',        getCategories);
router.get('/:slug',   getCategory);
router.post('/',       protect, isEditor, createCategory);
router.put('/:id',     protect, isEditor, updateCategory);
router.delete('/:id',  protect, isEditor, deleteCategory);
module.exports = router;
