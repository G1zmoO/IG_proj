const express = require('express');
const {
  getNotifications,
  markAllAsRead,
  markAsRead,
} = require('../controllers/notificationController');
const { protect } = require('../middlewares/authMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');

const router = express.Router();

router.use(protect);

router.get('/', getNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', validateObjectId('id'), markAsRead);

module.exports = router;
