const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Создаём JWT-токен: внутри только id пользователя, подпись — секретом из .env
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// POST /api/auth/register — регистрация
const register = async (req, res) => {
  try {
    // req.body может быть undefined, если запрос пришёл без JSON-тела (Express 5)
    const { email, fullName, username, password } = req.body || {};

    // 1. Все поля обязательны
    if (!email || !fullName || !username || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // 2. Email и username должны быть свободны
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

    // 3. Создаём пользователя (пароль захэшируется в модели, в pre('save'))
    const user = await User.create({ email, fullName, username, password });

    // 4. Сразу выдаём токен, чтобы после регистрации пользователь был залогинен
    res.status(201).json({ token: generateToken(user._id), user });
  } catch (error) {
    // Ошибки валидации из схемы (неверный email, короткий пароль и т.п.)
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({ message: firstError.message });
    }
    // Дубликат уникального поля (если два запроса пришли одновременно)
    if (error.code === 11000) {
      return res.status(409).json({ message: 'User with this email or username already exists.' });
    }
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/login — вход по email или username
const login = async (req, res) => {
  try {
    const { login, password } = req.body || {}; // login — это email или username

    if (!login || !password) {
      return res.status(400).json({ message: 'Login and password are required' });
    }

    const value = login.trim().toLowerCase();
    const user = await User.findOne({ $or: [{ email: value }, { username: value }] });

    // Одинаковое сообщение для "нет такого пользователя" и "неверный пароль",
    // чтобы нельзя было узнать, какие аккаунты существуют
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid login or password' });
    }

    res.json({ token: generateToken(user._id), user });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { register, login };
