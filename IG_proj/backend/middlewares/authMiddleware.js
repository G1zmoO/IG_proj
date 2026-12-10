const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Пускает дальше только запросы с правильным JWT.
// Токен приходит в заголовке:  Authorization: Bearer <token>
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const token = authHeader.split(' ')[1];

    // Проверяем подпись и срок. Токен поддельный или истёк — будет ошибка
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Токен верный, но пользователя могли удалить — проверяем, что он есть в базе
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user not found' });
    }

    req.user = user; // дальше в коде знаем, кто сделал запрос
    next();
  } catch (error) {
    const message =
      error.name === 'TokenExpiredError'
        ? 'Not authorized, token expired'
        : 'Not authorized, invalid token';
    res.status(401).json({ message });
  }
};

module.exports = { protect };
