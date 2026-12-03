const express = require('express');
const {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
} = require('../controllers/followController');
const { protect } = require('../middlewares/authMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');

const router = express.Router();

router.use(protect);

router.post('/:userId', validateObjectId('userId'), followUser);
router.delete('/:userId', validateObjectId('userId'), unfollowUser);
router.get('/:userId/followers', validateObjectId('userId'), getFollowers);
router.get('/:userId/following', validateObjectId('userId'), getFollowing);

module.exports = router;
