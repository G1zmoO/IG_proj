// Проверяем тело запроса до контроллера.
//   required — поля, которые обязательно должны прийти непустой строкой
//   optional — поля, которых может не быть, но если пришли — только строкой
//
// Пример: validateBody({ required: ['login', 'password'] })
//
// Зачем: в JSON вместо строки может прийти число, объект или массив.
// Тогда .trim() в контроллере упадёт, а объект вида { "$ne": null }
// в запросе к базе — это попытка NoSQL-инъекции. Поэтому пропускаем только строки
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
