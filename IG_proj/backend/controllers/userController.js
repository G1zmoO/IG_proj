const mongoose = require('mongoose');
const User = require('../models/userModel');
const { fileToBase64 } = require('../middlewares/uploadMiddleware');

// GET /api/users/me — свой профиль (пользователя уже нашёл middleware protect)
const getMe = async (req, res) => {
  res.json(req.user);
};

// GET /api/users/:id — профиль любого пользователя по id
const getUserProfile = async (req, res) => {
  try {
    const { id } = req.params;

    // Неправильный формат id — сразу 400, иначе Mongoose бросит CastError
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }

    // .select('-password') — не отдаём пароль на клиент
    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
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

module.exports = { getMe, getUserProfile, updateProfile };
