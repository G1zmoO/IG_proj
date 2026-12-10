const Follow = require('../models/followModel');
const User = require('../models/userModel');
const { createNotification, removeNotifications } = require('./notificationController');

const USER_FIELDS = 'username fullName avatar';

// Сколько сейчас подписчиков у пользователя
const countFollowers = (userId) => Follow.countDocuments({ following: userId });

// POST /api/follows/:userId — подписаться
const followUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    try {
      await Follow.create({ follower: req.user._id, following: userId });
    } catch (error) {
      // 11000 — такая подписка уже есть (уникальный индекс)
      if (error.code === 11000) {
        return res.status(409).json({ message: 'You already follow this user' });
      }
      throw error;
    }

    await createNotification({ recipient: userId, sender: req.user._id, type: 'follow' });

    res.status(201).json({ following: true, followersCount: await countFollowers(userId) });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/follows/:userId — отписаться
const unfollowUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const { deletedCount } = await Follow.deleteOne({ follower: req.user._id, following: userId });
    if (deletedCount === 0) {
      return res.status(404).json({ message: 'You do not follow this user' });
    }

    // Отписались — уведомление "started following you" больше не нужно
    await removeNotifications({ type: 'follow', sender: req.user._id, recipient: userId });

    res.json({ following: false, followersCount: await countFollowers(userId) });
  } catch (error) {
    next(error);
  }
};

// GET /api/follows/:userId/followers — кто подписан на пользователя
const getFollowers = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Ищем, где пользователь — following, и берём тех, кто на него подписался (follower)
    const follows = await Follow.find({ following: userId })
      .sort({ createdAt: -1 })
      .populate('follower', USER_FIELDS);

    res.json(follows.map((follow) => follow.follower));
  } catch (error) {
    next(error);
  }
};

// GET /api/follows/:userId/following — на кого подписан пользователь
const getFollowing = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Ищем, где пользователь — follower, и берём тех, на кого он подписан (following)
    const follows = await Follow.find({ follower: userId })
      .sort({ createdAt: -1 })
      .populate('following', USER_FIELDS);

    res.json(follows.map((follow) => follow.following));
  } catch (error) {
    next(error);
  }
};

module.exports = { followUser, unfollowUser, getFollowers, getFollowing };
