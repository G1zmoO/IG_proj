const express = require('express');
const {
  getConversations,
  getMessages,
  sendMessage,
  markConversationAsRead,
} = require('../controllers/messageController');
const { protect } = require('../middlewares/authMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');
const validateBody = require('../middlewares/validateBody');

const router = express.Router();

router.use(protect);

// /conversations раньше /:userId, иначе "conversations" принялось бы за id
router.get('/conversations', getConversations);
router.get('/:userId', validateObjectId('userId'), getMessages);
router.post('/:userId', validateObjectId('userId'), validateBody({ required: ['text'] }), sendMessage);
router.patch('/:userId/read', validateObjectId('userId'), markConversationAsRead);

module.exports = router;
