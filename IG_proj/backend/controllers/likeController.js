const Like = require('../models/likeModel');
const Post = require('../models/postModel');

// POST /api/likes/post/:postId — поставить или снять лайк (toggle)
const toggleLike = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const postExists = await Post.exists({ _id: postId });
    if (!postExists) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // 1. Пробуем удалить лайк. Если он был — значит, пользователь снимает лайк
    const removed = await Like.findOneAndDelete({ user: userId, post: postId });

    let liked;
    if (removed) {
      liked = false;
      await Post.updateOne({ _id: postId }, { $inc: { likesCount: -1 } });
    } else {
      // 2. Лайка не было — ставим
      try {
        await Like.create({ user: userId, post: postId });
        await Post.updateOne({ _id: postId }, { $inc: { likesCount: 1 } });
      } catch (error) {
        // 11000 — лайк уже создан параллельным запросом (двойной клик). Счётчик не трогаем
        if (error.code !== 11000) throw error;
      }
      liked = true;
    }

    const post = await Post.findById(postId).select('likesCount');
    res.json({ liked, likesCount: post.likesCount });
  } catch (error) {
    console.error('Toggle like error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/likes/post/:postId — кто лайкнул пост
const getPostLikes = async (req, res) => {
  try {
    const { postId } = req.params;

    const postExists = await Post.exists({ _id: postId });
    if (!postExists) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const likes = await Like.find({ post: postId })
      .sort({ createdAt: -1 })
      .populate('user', 'username fullName avatar');

    // Клиенту нужен список пользователей, а не записи лайков
    res.json(likes.map((like) => like.user));
  } catch (error) {
    console.error('Get likes error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { toggleLike, getPostLikes };
