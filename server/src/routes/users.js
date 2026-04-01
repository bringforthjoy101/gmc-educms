'use strict';
const express = require('express');
const router  = express.Router();
const { getUsers, getUser, updateUser, deleteUser, getAnalytics } = require('../controllers/userController');
const { protect, isAdmin, isEditor } = require('../middleware/auth');

router.get('/analytics',  protect, isEditor, getAnalytics);
router.get('/',           protect, isAdmin, getUsers);
router.get('/:id',        protect, isAdmin, getUser);
router.put('/:id',        protect, isAdmin, updateUser);
router.delete('/:id',     protect, isAdmin, deleteUser);
module.exports = router;
