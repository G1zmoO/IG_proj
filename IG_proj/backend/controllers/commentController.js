const Comment = require('../models/commentModel');
const Post = require('../models/postModel');
const { createNotification, removeNotifications } = require('./notificationController');

const AUTHOR_FIELDS = 'username fullName avatar';

// GET /api/comments/post/:postId — все комментарии к посту, старые сверху (как в Instagram)
const getPostComments = async (req, res) => {
  try {
    const { postId } = req.params;

    const postExists = await Post.exists({ _id: postId });
    if (!postExists) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comments = await Comment.find({ post: postId })
      .sort({ createdAt: 1 })
      .populate('author', AUTHOR_FIELDS);

    res.json(comments);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/comments/post/:postId — добавить комментарий. Тело: { text }
const addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const text = req.body?.text;

    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    // Автор поста нужен, чтобы отправить ему уведомление
    const post = await Post.findById(postId).select('author');
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = await Comment.create({ post: postId, author: req.user._id, text });
    await Post.updateOne({ _id: postId }, { $inc: { commentsCount: 1 } });
    await createNotification({
      recipient: post.author,
      sender: req.user._id,
      type: 'comment',
      post: postId,
      comment: comment._id,
    });

    await comment.populate('author', AUTHOR_FIELDS);
    res.status(201).json(comment);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({ message: firstError.message });
    }
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/comments/:id — удалить комментарий.
// Может автор комментария или автор поста (как в Instagram)
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const userId = req.user._id.toString();
    const post = await Post.findById(comment.post).select('author');
    const isCommentAuthor = comment.author.toString() === userId;
    const isPostAuthor = post && post.author.toString() === userId;

    if (!isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ message: 'You cannot delete this comment' });
    }

    // Уменьшаем счётчик, только если комментарий действительно удалили сейчас:
    // при двух одновременных запросах на удаление второй уже ничего не удалит
    const { deletedCount } = await Comment.deleteOne({ _id: comment._id });
    if (deletedCount === 1) {
      await Post.updateOne({ _id: comment.post }, { $inc: { commentsCount: -1 } });
      await removeNotifications({ comment: comment._id });
    }

    res.json({ message: 'Comment deleted', id: comment._id });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getPostComments, addComment, deleteComment };
