const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Создаём JWT-токен: внутри только id пользователя, подпись — секретом из .env
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// POST /api/auth/register — регистрация
// Что все 4 поля пришли непустыми строками, уже проверил validateBody в маршруте
const register = async (req, res, next) => {
  try {
    const { email, fullName, username, password } = req.body;

    // 1. Email и username должны быть свободны
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
    });
    if (existingUser) {
      const message =
        existingUser.email === email.toLowerCase()
          ? 'This email is already registered.'
          : 'This username is already taken.';
      return res.status(409).json({ message });
    }

    // 2. Создаём пользователя (пароль захэшируется в модели, в pre('save')).
    //    Неверный формат email, короткий пароль и т.п. — ValidationError, его ответит errorHandler
    const user = await User.create({ email, fullName, username, password });

    // 3. Сразу выдаём токен, чтобы после регистрации пользователь был залогинен
    res.status(201).json({ token: generateToken(user._id), user });
  } catch (error) {
    next(error); // в единый обработчик ошибок
  }
};

// POST /api/auth/login — вход по email или username
const login = async (req, res, next) => {
  try {
    const { login, password } = req.body; // login — это email или username

    const value = login.trim().toLowerCase();
    const user = await User.findOne({ $or: [{ email: value }, { username: value }] });

    // Одинаковое сообщение для "нет такого пользователя" и "неверный пароль",
    // чтобы нельзя было узнать, какие аккаунты существуют
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid login or password' });
    }

    res.json({ token: generateToken(user._id), user });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login };
