// Ответ на несуществующий маршрут (вместо стандартной HTML-страницы Express)
const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Общий обработчик ошибок. Сюда приходит всё, что контроллеры передали в next(error),
// и ошибки из middleware (например, express.json при битом JSON).
// Express узнаёт обработчик ошибок по 4 параметрам
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Наша ошибка с готовым кодом (createError ниже): 400, 403, 404...
  if (err.statusCode) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Битый JSON в запросе
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }

  // Запрос больше лимита из express.json({ limit })
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }

  // Данные не прошли правила схемы Mongoose (required, maxlength, match...)
  if (err.name === 'ValidationError') {
    const firstError = Object.values(err.errors)[0];
    return res.status(400).json({ message: firstError.message });
  }

  // Значение не того типа (например, объект вместо строки)
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }

  // Повтор там, где должно быть уникальное (email, username, второй лайк и т.п.)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    return res.status(409).json({ message: `This ${field} already exists` });
  }

  // Всё остальное — неожиданная ошибка. Подробности пишем только в лог сервера,
  // а клиенту — общее сообщение (детали могут выдать, как устроен сервер)
  console.error(`${req.method} ${req.originalUrl} error:`, err);
  res.status(500).json({ message: 'Server error' });
};

// Создаёт ошибку с HTTP-кодом. Нужна в коде, который работает и для REST, и для сокетов
// (там нет res): бросаем createError(404, 'User not found'),
// а REST или сокет сам решает, как отдать её клиенту
const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

module.exports = { notFound, errorHandler, createError };
