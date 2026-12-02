const multer = require('multer');

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 МБ
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// memoryStorage: файл не пишется на диск, а остаётся в памяти (req.file.buffer)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
      return cb(null, true); // файл подходит
    }
    const error = new Error('Only JPG, PNG, WEBP or GIF images are allowed');
    error.code = 'INVALID_FILE_TYPE';
    cb(error); // файл отклонён
  },
});

// Сообщения для ошибок загрузки
const UPLOAD_ERRORS = {
  INVALID_FILE_TYPE: 'Only JPG, PNG, WEBP or GIF images are allowed',
  LIMIT_FILE_SIZE: 'Image must be smaller than 5 MB',
  LIMIT_UNEXPECTED_FILE: 'Unexpected file field',
};

// Принимает один файл из поля fieldName и превращает ошибки загрузки в ответ 400
const uploadImage = (fieldName) => (req, res, next) => {
  upload.single(fieldName)(req, res, (error) => {
    if (!error) return next();

    const message = UPLOAD_ERRORS[error.code];
    if (message) {
      return res.status(400).json({ message });
    }
    next(error); // неизвестная ошибка — пусть её обработает Express
  });
};

// Буфер файла -> строка Base64 с префиксом типа, например "data:image/png;base64,iVBOR..."
// Такую строку браузер сразу показывает в <img src="...">
const fileToBase64 = (file) => {
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
};

module.exports = { uploadImage, fileToBase64 };
