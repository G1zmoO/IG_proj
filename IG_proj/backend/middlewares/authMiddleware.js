const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Защищает маршрут: пропускает дальше только запросы с валидным JWT.
// Токен приходит в заголовке:  Authorization: Bearer <token>
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const token = authHeader.split(' ')[1];

    // Проверяем подпись и срок жизни. Если токен поддельный или истёк — будет ошибка
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Токен верный, но пользователь мог быть удалён — проверяем, что он есть в базе
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user not found' });
    }

    req.user = user; // теперь контроллеры знают, кто делает запрос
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
