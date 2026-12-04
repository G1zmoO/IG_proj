const express = require('express');
const { getPostComments, addComment, deleteComment } = require('../controllers/commentController');
const { protect } = require('../middlewares/authMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');
const validateBody = require('../middlewares/validateBody');

const router = express.Router();

router.use(protect);

router.get('/post/:postId', validateObjectId('postId'), getPostComments);
router.post(
  '/post/:postId',
  validateObjectId('postId'),
  validateBody({ required: ['text'] }),
  addComment
);
router.delete('/:id', validateObjectId('id'), deleteComment);

module.exports = router;
