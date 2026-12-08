const Like = require('../models/likeModel');
const Comment = require('../models/commentModel');
const Post = require('../models/postModel');
const { createNotification, removeNotifications } = require('./notificationController');

// POST /api/likes/post/:postId — поставить или снять лайк (toggle)
const toggleLike = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    // Автор поста нужен, чтобы отправить ему уведомление
    const post = await Post.findById(postId).select('author');
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // 1. Пробуем удалить лайк. Если он был — значит, пользователь снимает лайк
    const removed = await Like.findOneAndDelete({ user: userId, post: postId });

    let liked;
    if (removed) {
      liked = false;
      await Post.updateOne({ _id: postId }, { $inc: { likesCount: -1 } });
      // Лайк снят — уведомление о нём больше не актуально
      await removeNotifications({ type: 'like', sender: userId, post: postId });
    } else {
      // 2. Лайка не было — ставим
      try {
        await Like.create({ user: userId, post: postId });
        await Post.updateOne({ _id: postId }, { $inc: { likesCount: 1 } });
        await createNotification({ recipient: post.author, sender: userId, type: 'like', post: postId });
      } catch (error) {
        // 11000 — лайк уже создан параллельным запросом (двойной клик). Счётчик не трогаем
        if (error.code !== 11000) throw error;
      }
      liked = true;
    }

    const updated = await Post.findById(postId).select('likesCount');
    res.json({ liked, likesCount: updated ? updated.likesCount : 0 });
  } catch (error) {
    next(error);
  }
};

// GET /api/likes/post/:postId — кто лайкнул пост
const getPostLikes = async (req, res, next) => {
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
    next(error);
  }
};

// POST /api/likes/comment/:commentId — поставить или снять лайк с комментария (toggle)
const toggleCommentLike = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const userId = req.user._id;
    const options = { returnDocument: 'after' };

    // 1. Ищем комментарий, где наш id уже есть в likes, и убираем его ($pull)
    let comment = await Comment.findOneAndUpdate(
      { _id: commentId, likes: userId },
      { $pull: { likes: userId } },
      options
    );
    const liked = !comment;

    // 2. Не нашли — лайка не было, ставим.
    // $addToSet не добавит id второй раз, даже при двойном клике
    if (!comment) {
      comment = await Comment.findByIdAndUpdate(commentId, { $addToSet: { likes: userId } }, options);
    }
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    res.json({ liked, likesCount: comment.likes.length });
  } catch (error) {
    next(error);
  }
};

module.exports = { toggleLike, getPostLikes, toggleCommentLike };
