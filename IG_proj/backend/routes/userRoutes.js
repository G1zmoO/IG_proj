const express = require('express');
const { getMe, getUserProfile, updateProfile } = require('../controllers/userController');
const { protect } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');

const router = express.Router();

// Все маршруты профиля только для залогиненных пользователей
router.use(protect);

// /me объявлен раньше /:id, иначе "me" воспринялось бы как id
router.get('/me', getMe);
router.put('/me', uploadImage('avatar'), updateProfile);
router.get('/:id', validateObjectId('id'), getUserProfile);

module.exports = router;
