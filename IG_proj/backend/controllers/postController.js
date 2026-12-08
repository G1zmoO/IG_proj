const Post = require('../models/postModel');
const User = require('../models/userModel');
const Like = require('../models/likeModel');
const Follow = require('../models/followModel');
const Comment = require('../models/commentModel');
const { createNotification, removeNotifications } = require('./notificationController');
const { fileToBase64 } = require('../middlewares/uploadMiddleware');

// Какие поля автора показывать в постах (без email и пароля)
const AUTHOR_FIELDS = 'username fullName avatar';

// Добавляет к каждому посту то, что зависит от текущего пользователя:
//   isLiked            — лайкнул ли он этот пост
//   author.isFollowing — подписан ли он на автора (для ссылки follow в ленте)
// Два запроса к базе на весь список, а не по запросу на каждый пост
const addViewerInfo = async (allPosts, userId) => {
  // Автора могли удалить из базы вручную — такие посты не показываем
  const posts = allPosts.filter((post) => post.author);

  const [likedPostIds, followedIds] = await Promise.all([
    Like.find({ user: userId, post: { $in: posts.map((post) => post._id) } }).distinct('post'),
    Follow.find({
      follower: userId,
      following: { $in: posts.map((post) => post.author._id) },
    }).distinct('following'),
  ]);
  const likedSet = new Set(likedPostIds.map(String));
  const followedSet = new Set(followedIds.map(String));

  return posts.map((post) => {
    const data = post.toJSON();
    return {
      ...data,
      isLiked: likedSet.has(String(post._id)),
      author: { ...data.author, isFollowing: followedSet.has(String(post.author._id)) },
    };
  });
};

// GET /api/posts?page=1&limit=10 — все посты для ленты, новые сверху
const getAllPosts = async (req, res, next) => {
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
      posts: await addViewerInfo(posts, req.user._id),
      page,
      totalPages: Math.ceil(total / limit),
      total,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/posts/explore?limit=30 — случайные посты для раздела Explore
const getExplorePosts = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 30, 1), 50);

    // $sample — стадия агрегации MongoDB: выбирает limit случайных документов
    const sampled = await Post.aggregate([{ $sample: { size: limit } }]);

    // aggregate возвращает обычные объекты, а не документы Mongoose.
    // hydrate превращает их в документы, чтобы работали populate и toJSON
    const posts = sampled.map((doc) => Post.hydrate(doc));
    await Post.populate(posts, { path: 'author', select: AUTHOR_FIELDS });

    res.json(await addViewerInfo(posts, req.user._id));
  } catch (error) {
    next(error);
  }
};

// GET /api/posts/user/:userId — все посты одного пользователя (сетка в профиле)
const getUserPosts = async (req, res, next) => {
  try {
    const userExists = await User.exists({ _id: req.params.userId });
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    const posts = await Post.find({ author: req.params.userId })
      .sort({ createdAt: -1 })
      .populate('author', AUTHOR_FIELDS);

    res.json(await addViewerInfo(posts, req.user._id));
  } catch (error) {
    next(error);
  }
};

// GET /api/posts/:id — один пост
const getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).populate('author', AUTHOR_FIELDS);
    if (!post || !post.author) {
      return res.status(404).json({ message: 'Post not found' });
    }
    const [postWithLike] = await addViewerInfo([post], req.user._id);
    res.json(postWithLike);
  } catch (error) {
    next(error);
  }
};

// POST /api/posts — создать пост (multipart/form-data: файл "image" + "caption")
const createPost = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Image is required' });
    }

    const post = await Post.create({
      author: req.user._id, // автор — тот, кто залогинен, а не то, что прислал клиент
      image: fileToBase64(req.file),
      caption: req.body?.caption || '',
    });

    // Сообщаем подписчикам о новом посте
    const followerIds = await Follow.find({ following: req.user._id }).distinct('follower');
    await Promise.all(
      followerIds.map((recipient) =>
        createNotification({ recipient, sender: req.user._id, type: 'post', post: post._id })
      )
    );

    await post.populate('author', AUTHOR_FIELDS);
    res.status(201).json(post);
  } catch (error) {
    next(error);
  }
};

// PUT /api/posts/:id — изменить подпись и/или картинку (только автор)
const updatePost = async (req, res, next) => {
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
    next(error);
  }
};

// DELETE /api/posts/:id — удалить пост (только автор)
const deletePost = async (req, res, next) => {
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
    next(error);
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
