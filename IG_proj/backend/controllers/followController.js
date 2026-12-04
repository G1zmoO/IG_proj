const Follow = require('../models/followModel');
const User = require('../models/userModel');
const { createNotification, removeNotifications } = require('./notificationController');

const USER_FIELDS = 'username fullName avatar';

// Сколько подписчиков у пользователя сейчас
const countFollowers = (userId) => Follow.countDocuments({ following: userId });

// POST /api/follows/:userId — подписаться на пользователя
const followUser = async (req, res) => {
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
      // 11000 — такая пара уже есть благодаря уникальному индексу
      if (error.code === 11000) {
        return res.status(409).json({ message: 'You already follow this user' });
      }
      throw error;
    }

    await createNotification({ recipient: userId, sender: req.user._id, type: 'follow' });

    res.status(201).json({ following: true, followersCount: await countFollowers(userId) });
  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/follows/:userId — отписаться
const unfollowUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const { deletedCount } = await Follow.deleteOne({ follower: req.user._id, following: userId });
    if (deletedCount === 0) {
      return res.status(404).json({ message: 'You do not follow this user' });
    }

    // Отписались — уведомление "started following you" больше не актуально
    await removeNotifications({ type: 'follow', sender: req.user._id, recipient: userId });

    res.json({ following: false, followersCount: await countFollowers(userId) });
  } catch (error) {
    console.error('Unfollow error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/follows/:userId/followers — кто подписан на пользователя
const getFollowers = async (req, res) => {
  try {
    const { userId } = req.params;

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Пользователь здесь — объект подписки (following), берём тех, кто подписался (follower)
    const follows = await Follow.find({ following: userId })
      .sort({ createdAt: -1 })
      .populate('follower', USER_FIELDS);

    res.json(follows.map((follow) => follow.follower));
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/follows/:userId/following — на кого подписан пользователь
const getFollowing = async (req, res) => {
  try {
    const { userId } = req.params;

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Пользователь здесь — субъект подписки (follower), берём тех, на кого он подписан
    const follows = await Follow.find({ follower: userId })
      .sort({ createdAt: -1 })
      .populate('following', USER_FIELDS);

    res.json(follows.map((follow) => follow.following));
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { followUser, unfollowUser, getFollowers, getFollowing };
