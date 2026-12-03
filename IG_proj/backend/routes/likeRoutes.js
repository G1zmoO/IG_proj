const express = require('express');
const { toggleLike, getPostLikes } = require('../controllers/likeController');
const { protect } = require('../middlewares/authMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');

const router = express.Router();

router.use(protect);

router.post('/post/:postId', validateObjectId('postId'), toggleLike);
router.get('/post/:postId', validateObjectId('postId'), getPostLikes);

module.exports = router;
