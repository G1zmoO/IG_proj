const express = require('express');
const { getMe, searchUsers, getUserProfile, updateProfile } = require('../controllers/userController');
const { protect } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');
const validateBody = require('../middlewares/validateBody');

const router = express.Router();

// Все маршруты профиля — только для залогиненных
router.use(protect);

// /me и /search выше /:id, иначе "me" и "search" посчитались бы id
router.get('/me', getMe);
// validateBody после uploadImage: поля формы появляются в req.body только после multer
router.put(
  '/me',
  uploadImage('avatar'),
  validateBody({ optional: ['username', 'fullName', 'bio', 'website'] }),
  updateProfile
);
router.get('/search', searchUsers);
router.get('/:id', validateObjectId('id'), getUserProfile);

module.exports = router;
