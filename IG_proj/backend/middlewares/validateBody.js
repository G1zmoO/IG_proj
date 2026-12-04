// Проверка тела запроса до контроллера.
//   required — поля, которые обязаны прийти непустой строкой
//   optional — поля, которые можно не присылать, но если прислали — только строкой
//
// Пример: validateBody({ required: ['login', 'password'] })
//
// Зачем: из JSON может прийти число, объект или массив вместо строки.
// Тогда вызов .trim() в контроллере упадёт, а объект вида { "$ne": null }
// в запросе к базе — это попытка NoSQL-инъекции. Пропускаем дальше только строки.
const validateBody = ({ required = [], optional = [] } = {}) => (req, res, next) => {
  const body = req.body || {};

  for (const field of required) {
    const value = body[field];
    if (typeof value !== 'string' || !value.trim()) {
      return res.status(400).json({ message: `${field} is required` });
    }
  }

  for (const field of optional) {
    const value = body[field];
    if (value !== undefined && typeof value !== 'string') {
      return res.status(400).json({ message: `${field} must be a string` });
    }
  }

  next();
};

module.exports = validateBody;
