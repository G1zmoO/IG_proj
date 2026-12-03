const mongoose = require('mongoose');

// Проверяет, что параметр маршрута (например :id) — правильный MongoDB id.
// Иначе Mongoose бросил бы CastError, а мы отвечаем понятным 400.
const validateObjectId = (paramName = 'id') => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params[paramName])) {
    return res.status(400).json({ message: `Invalid ${paramName}` });
  }
  next();
};

module.exports = validateObjectId;
