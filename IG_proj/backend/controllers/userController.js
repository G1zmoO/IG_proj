const User = require('../models/userModel');
const Post = require('../models/postModel');
const Follow = require('../models/followModel');
const { fileToBase64 } = require('../middlewares/uploadMiddleware');

// Добавляет к профилю счётчики, которые показываются в шапке профиля:
// "129 posts  9 993 followers  59 following", и признак "подписан ли я на него"
const withProfileStats = async (user, currentUserId) => {
  const [postsCount, followersCount, followingCount, isFollowing] = await Promise.all([
    Post.countDocuments({ author: user._id }),
    Follow.countDocuments({ following: user._id }),
    Follow.countDocuments({ follower: user._id }),
    Follow.exists({ follower: currentUserId, following: user._id }),
  ]);

  return {
    ...user.toJSON(),
    postsCount,
    followersCount,
    followingCount,
    isFollowing: Boolean(isFollowing),
  };
};

// GET /api/users/me — свой профиль (пользователя уже нашёл middleware protect)
const getMe = async (req, res) => {
  try {
    res.json(await withProfileStats(req.user, req.user._id));
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Экранируем спецсимволы, чтобы ввод пользователя искался как обычный текст.
// Без этого запрос "a.b" нашёл бы и "axb", а "(" сломал бы регулярное выражение
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/users/search?q=текст — поиск пользователей по username или полному имени
const searchUsers = async (req, res) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query) {
      return res.json([]); // пустая строка поиска — пустой результат
    }

    // 'i' — без учёта регистра; ищем совпадение в любом месте строки
    const regex = new RegExp(escapeRegex(query), 'i');

    const users = await User.find({ $or: [{ username: regex }, { fullName: regex }] })
      .select('username fullName avatar')
      .sort({ username: 1 })
      .limit(20);

    res.json(users);
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/users/:id — профиль любого пользователя по id
// (формат id уже проверил middleware validateObjectId)
const getUserProfile = async (req, res) => {
  try {
    // .select('-password') — не отдаём пароль на клиент
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(await withProfileStats(user, req.user._id));
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/users/me — редактирование своего профиля
// Принимает multipart/form-data: текстовые поля + необязательный файл "avatar"
const updateProfile = async (req, res) => {
  try {
    const { username, fullName, bio, website } = req.body || {};
    const updates = {};

    // Меняем только те поля, которые пришли в запросе
    if (username !== undefined) {
      const newUsername = username.trim().toLowerCase();
      // Username должен оставаться уникальным (кроме самого себя)
      const taken = await User.findOne({ username: newUsername, _id: { $ne: req.user._id } });
      if (taken) {
        return res.status(409).json({ message: 'This username is already taken.' });
      }
      updates.username = newUsername;
    }
    if (fullName !== undefined) updates.fullName = fullName;
    if (bio !== undefined) updates.bio = bio;
    if (website !== undefined) updates.website = website;

    // Новая аватарка: multer положил файл в req.file, переводим его в Base64
    if (req.file) {
      updates.avatar = fileToBase64(req.file);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'Nothing to update' });
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      returnDocument: 'after', // вернуть уже обновлённый документ, а не старый
      runValidators: true, // проверить правила схемы (длина bio, формат username)
    }).select('-password');

    res.json(user);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({ message: firstError.message });
    }
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getMe, searchUsers, getUserProfile, updateProfile };
