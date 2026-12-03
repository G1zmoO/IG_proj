const express = require('express');
const { getMe, searchUsers, getUserProfile, updateProfile } = require('../controllers/userController');
const { protect } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');

const router = express.Router();

// Все маршруты профиля только для залогиненных пользователей
router.use(protect);

// /me и /search объявлены раньше /:id, иначе "me" и "search" воспринялись бы как id
router.get('/me', getMe);
router.put('/me', uploadImage('avatar'), updateProfile);
router.get('/search', searchUsers);
router.get('/:id', validateObjectId('id'), getUserProfile);

module.exports = router;
