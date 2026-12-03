const express = require('express');
const {
  getAllPosts,
  getExplorePosts,
  getUserPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');
const { protect } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');

const router = express.Router();

router.use(protect);

router.get('/', getAllPosts);
router.post('/', uploadImage('image'), createPost);

// Конкретные маршруты объявляем раньше маршрутов с параметром (:id).
// Для /explore это обязательно: иначе GET /explore попал бы в /:id с id = "explore"
router.get('/explore', getExplorePosts);
router.get('/user/:userId', validateObjectId('userId'), getUserPosts);

router.get('/:id', validateObjectId('id'), getPostById);
router.put('/:id', validateObjectId('id'), uploadImage('image'), updatePost);
router.delete('/:id', validateObjectId('id'), deletePost);

module.exports = router;
