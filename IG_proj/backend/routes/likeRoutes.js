const express = require('express');
const { toggleLike, getPostLikes, toggleCommentLike } = require('../controllers/likeController');
const { protect } = require('../middlewares/authMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');

const router = express.Router();

router.use(protect);

router.post('/post/:postId', validateObjectId('postId'), toggleLike);
router.get('/post/:postId', validateObjectId('postId'), getPostLikes);
router.post('/comment/:commentId', validateObjectId('commentId'), toggleCommentLike);

module.exports = router;
