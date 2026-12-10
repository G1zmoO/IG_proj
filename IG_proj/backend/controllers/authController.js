const crypto = require('crypto'); // встроенный модуль Node.js: случайные токены и хэши
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const sendEmail = require('../utils/sendEmail');

// Создаём JWT: внутри только id пользователя, подписываем секретом из .env
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// POST /api/auth/register — регистрация
// Что все 4 поля пришли и не пустые, уже проверил validateBody
const register = async (req, res, next) => {
  try {
    const { email, fullName, username, password } = req.body;

    // 1. Email и username не должны быть заняты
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

    // 2. Создаём пользователя (пароль захэширует модель в pre('save')).
    // Плохой email, короткий пароль и т.п. — это ValidationError, её обработает errorHandler
    const user = await User.create({ email, fullName, username, password });

    // 3. Сразу даём токен, чтобы после регистрации человек уже был залогинен
    res.status(201).json({ token: generateToken(user._id), user });
  } catch (error) {
    next(error); // в общий обработчик ошибок
  }
};

// POST /api/auth/login — вход по email или username
const login = async (req, res, next) => {
  try {
    const { login, password } = req.body; // login — это email или username

    const value = login.trim().toLowerCase();
    const user = await User.findOne({ $or: [{ email: value }, { username: value }] });

    // Одно и то же сообщение для "нет такого пользователя" и "неверный пароль",
    // чтобы нельзя было узнать, какие аккаунты есть
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid login or password' });
    }

    res.json({ token: generateToken(user._id), user });
  } catch (error) {
    next(error);
  }
};

// ---------- Сброс пароля ----------

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // ссылка работает 1 час

// В базе храним не сам токен, а его хэш (как с паролем).
// Если базу украдут, по хэшу ссылку не восстановить
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Текст письма: простой (text) и красивый (html)
const resetText = (username, link) =>
  `Hi, ${username}!\n\nWe received a request to reset your ICHGRAM password.\n` +
  `Open this link to choose a new one (it works for 1 hour):\n${link}\n\n` +
  `If you didn't ask for this, just ignore this email — your password won't change.`;

const resetHtml = (username, link) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #000;">
    <h2 style="margin-bottom: 16px;">ICHGRAM</h2>
    <p>Hi, <b>${username}</b>!</p>
    <p>We received a request to reset your ICHGRAM password.</p>
    <p style="margin: 24px 0;">
      <a href="${link}" style="background: #0095f6; color: #fff; padding: 10px 20px;
         border-radius: 8px; text-decoration: none; font-weight: bold;">Reset password</a>
    </p>
    <p style="color: #737373; font-size: 13px;">
      The link works for 1 hour. If you didn't ask for this, just ignore this email —
      your password won't change.
    </p>
  </div>`;

// POST /api/auth/forgot-password — прислать ссылку для сброса. Тело: { login } (email или username)
const forgotPassword = async (req, res, next) => {
  try {
    const value = req.body.login.trim().toLowerCase();
    const user = await User.findOne({ $or: [{ email: value }, { username: value }] });

    if (user) {
      // Случайный одноразовый токен: 64 символа, угадать нельзя
      const token = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = hashToken(token);
      user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
      await user.save();

      const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset/${token}`;
      // Письмо отправляем без await: ответ не ждёт почту (это пара секунд),
      // и по скорости ответа не понять, есть ли такой аккаунт.
      // Если письмо не ушло — ответ тот же, иначе по ошибке тоже было бы видно,
      // что аккаунт существует. Саму ошибку видно в консоли сервера
      sendEmail({
        to: user.email,
        subject: 'Reset your ICHGRAM password',
        text: resetText(user.username, link),
        html: resetHtml(user.username, link),
      }).catch((mailError) => console.error('Reset email failed:', mailError.message));
    }

    // Ответ одинаковый, есть такой пользователь или нет,
    // иначе через эту форму можно было бы проверять, какие аккаунты есть
    res.json({ message: 'If this account exists, we have sent a link to reset the password.' });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/reset-password/:token — новый пароль по ссылке. Тело: { password }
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
    // Ссылка одноразовая: после сброса стираем токен
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    // Сразу входим с новым паролем
    res.json({ token: generateToken(user._id), user });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, forgotPassword, resetPassword };
