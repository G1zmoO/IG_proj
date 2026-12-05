const crypto = require('crypto'); // встроенный модуль Node.js: случайные токены и хэши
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

// ---------- Сброс пароля ----------

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // ссылка действует 1 час

// В базе храним не сам токен, а его SHA-256 хэш — как с паролем:
// если базу украдут, по хэшам ссылки сброса не восстановить
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// POST /api/auth/forgot-password — запросить ссылку для сброса. Тело: { login } (email или username)
const forgotPassword = async (req, res, next) => {
  try {
    const value = req.body.login.trim().toLowerCase();
    const user = await User.findOne({ $or: [{ email: value }, { username: value }] });

    if (user) {
      // Случайный одноразовый токен: 32 байта → 64 hex-символа, угадать невозможно
      const token = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = hashToken(token);
      user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
      await user.save();

      const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset/${token}`;
      // Здесь должно быть письмо на user.email (например, через nodemailer).
      // Почтового сервера в учебном проекте нет, поэтому ссылка печатается в консоль сервера
      console.log(`Password reset link for ${user.email}: ${link}`);
    }

    // Ответ одинаковый, есть такой пользователь или нет —
    // иначе через эту форму можно было бы проверять, какие аккаунты существуют
    res.json({ message: 'If this account exists, we have sent a link to reset the password.' });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/reset-password/:token — задать новый пароль по ссылке. Тело: { password }
const resetPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({
      resetPasswordToken: hashToken(req.params.token),
      resetPasswordExpires: { $gt: new Date() }, // ссылка ещё не просрочена
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired' });
    }

    user.password = req.body.password; // захэшируется в pre('save'), длину проверит схема
    // Ссылка одноразовая: после использования стираем токен
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    // Сразу входим под новым паролем
    res.json({ token: generateToken(user._id), user });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, forgotPassword, resetPassword };
