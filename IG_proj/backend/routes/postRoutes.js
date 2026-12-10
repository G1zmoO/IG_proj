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
const validateBody = require('../middlewares/validateBody');

const router = express.Router();

// caption необязательна, но если пришла — только строкой.
// validateBody после uploadImage: поля формы появляются в req.body только после multer
const checkCaption = validateBody({ optional: ['caption'] });

router.use(protect);

router.get('/', getAllPosts);
router.post('/', uploadImage('image'), checkCaption, createPost);

// Маршруты без параметров пишем выше маршрутов с :id.
// Для /explore это важно: иначе GET /explore попал бы в /:id с id = "explore"
router.get('/explore', getExplorePosts);
router.get('/user/:userId', validateObjectId('userId'), getUserPosts);

router.get('/:id', validateObjectId('id'), getPostById);
router.put('/:id', validateObjectId('id'), uploadImage('image'), checkCaption, updatePost);
router.delete('/:id', validateObjectId('id'), deletePost);

module.exports = router;
