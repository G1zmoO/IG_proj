// Ответ на запрос к несуществующему маршруту (вместо стандартной HTML-страницы Express)
const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Единый обработчик ошибок. Сюда попадает всё, что контроллеры передали через next(error),
// и всё, что выбросили middleware (например, express.json при битом JSON).
// У обработчика ошибок в Express ровно 4 параметра — по ним Express его и узнаёт.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Наша "ожидаемая" ошибка с готовым кодом (createError ниже): 400, 403, 404...
  if (err.statusCode) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Битый JSON в теле запроса
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }

  // Тело запроса больше лимита из express.json({ limit })
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }

  // Данные не прошли правила схемы Mongoose (required, maxlength, match...)
  if (err.name === 'ValidationError') {
    const firstError = Object.values(err.errors)[0];
    return res.status(400).json({ message: firstError.message });
  }

  // Значение не удалось привести к типу поля (например, объект вместо строки)
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }

  // Нарушен уникальный индекс (email, username, повторный лайк и т.п.)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    return res.status(409).json({ message: `This ${field} already exists` });
  }

  // Всё остальное — непредвиденная ошибка. Подробности только в лог сервера,
  // клиенту — общее сообщение (детали ошибки могут раскрыть устройство сервера)
  console.error(`${req.method} ${req.originalUrl} error:`, err);
  res.status(500).json({ message: 'Server error' });
};

// Создаёт ошибку с HTTP-кодом. Нужна там, где код работает и для REST, и для сокетов
// (функция не знает про res): бросаем createError(404, 'User not found'),
// а REST-обработчик или сокет сам решает, как её отдать клиенту
const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

module.exports = { notFound, errorHandler, createError };
