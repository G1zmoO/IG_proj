const Post = require('../models/postModel');
const User = require('../models/userModel');
const Like = require('../models/likeModel');
const Comment = require('../models/commentModel');
const { removeNotifications } = require('./notificationController');
const { fileToBase64 } = require('../middlewares/uploadMiddleware');

// Какие поля автора показывать в постах (без email и пароля)
const AUTHOR_FIELDS = 'username fullName avatar';

// Добавляет к каждому посту поле isLiked: лайкнул ли его текущий пользователь.
// Одним запросом к базе для всех постов сразу, а не по запросу на каждый пост
const addIsLiked = async (posts, userId) => {
  const postIds = posts.map((post) => post._id);
  const likedPostIds = await Like.find({ user: userId, post: { $in: postIds } }).distinct('post');
  const likedSet = new Set(likedPostIds.map((id) => id.toString()));

  return posts.map((post) => ({
    ...post.toJSON(),
    isLiked: likedSet.has(post._id.toString()),
  }));
};

// Ответ на ошибку валидации схемы или непредвиденную ошибку
const handleError = (res, error, context) => {
  if (error.name === 'ValidationError') {
    const firstError = Object.values(error.errors)[0];
    return res.status(400).json({ message: firstError.message });
  }
  console.error(`${context} error:`, error);
  res.status(500).json({ message: 'Server error' });
};

// GET /api/posts?page=1&limit=10 — все посты для ленты, новые сверху
const getAllPosts = async (req, res) => {
  try {
    // Пагинация: картинки в Base64 тяжёлые, поэтому отдаём ленту частями
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

    const [posts, total] = await Promise.all([
      Post.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('author', AUTHOR_FIELDS),
      Post.countDocuments(),
    ]);

    res.json({
      posts: await addIsLiked(posts, req.user._id),
      page,
      totalPages: Math.ceil(total / limit),
      total,
    });
  } catch (error) {
    handleError(res, error, 'Get all posts');
  }
};

// GET /api/posts/explore?limit=30 — случайные посты для раздела Explore
const getExplorePosts = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 30, 1), 50);

    // $sample — стадия агрегации MongoDB: выбирает limit случайных документов
    const sampled = await Post.aggregate([{ $sample: { size: limit } }]);

    // aggregate возвращает обычные объекты, а не документы Mongoose.
    // hydrate превращает их в документы, чтобы работали populate и toJSON
    const posts = sampled.map((doc) => Post.hydrate(doc));
    await Post.populate(posts, { path: 'author', select: AUTHOR_FIELDS });

    res.json(await addIsLiked(posts, req.user._id));
  } catch (error) {
    handleError(res, error, 'Get explore posts');
  }
};

// GET /api/posts/user/:userId — все посты одного пользователя (сетка в профиле)
const getUserPosts = async (req, res) => {
  try {
    const userExists = await User.exists({ _id: req.params.userId });
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    const posts = await Post.find({ author: req.params.userId })
      .sort({ createdAt: -1 })
      .populate('author', AUTHOR_FIELDS);

    res.json(await addIsLiked(posts, req.user._id));
  } catch (error) {
    handleError(res, error, 'Get user posts');
  }
};

// GET /api/posts/:id — один пост
const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate('author', AUTHOR_FIELDS);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    const [postWithLike] = await addIsLiked([post], req.user._id);
    res.json(postWithLike);
  } catch (error) {
    handleError(res, error, 'Get post');
  }
};

// POST /api/posts — создать пост (multipart/form-data: файл "image" + "caption")
const createPost = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Image is required' });
    }

    const post = await Post.create({
      author: req.user._id, // автор — тот, кто залогинен, а не то, что прислал клиент
      image: fileToBase64(req.file),
      caption: req.body?.caption || '',
    });

    await post.populate('author', AUTHOR_FIELDS);
    res.status(201).json(post);
  } catch (error) {
    handleError(res, error, 'Create post');
  }
};

// PUT /api/posts/:id — изменить подпись и/или картинку (только автор)
const updatePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Сравниваем id как строки: ObjectId — это объекты, === для них не работает
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can edit only your own posts' });
    }

    const caption = req.body?.caption;
    if (caption === undefined && !req.file) {
      return res.status(400).json({ message: 'Nothing to update' });
    }

    if (caption !== undefined) post.caption = caption;
    if (req.file) post.image = fileToBase64(req.file);

    await post.save(); // save() запускает валидацию схемы
    await post.populate('author', AUTHOR_FIELDS);
    res.json(post);
  } catch (error) {
    handleError(res, error, 'Update post');
  }
};

// DELETE /api/posts/:id — удалить пост (только автор)
const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can delete only your own posts' });
    }

    // Вместе с постом удаляем его лайки, комментарии и уведомления о нём,
    // чтобы в базе не осталось "сирот"
    await Promise.all([
      post.deleteOne(),
      Like.deleteMany({ post: post._id }),
      Comment.deleteMany({ post: post._id }),
      removeNotifications({ post: post._id }),
    ]);
    res.json({ message: 'Post deleted', id: post._id });
  } catch (error) {
    handleError(res, error, 'Delete post');
  }
};

module.exports = {
  getAllPosts,
  getExplorePosts,
  getUserPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
};
