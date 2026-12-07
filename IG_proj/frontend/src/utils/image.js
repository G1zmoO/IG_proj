// Те же ограничения, что и на сервере (uploadMiddleware): ошибка видна сразу, без загрузки файла
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 МБ

export const IMAGE_ACCEPT = TYPES.join(',');

export const validateImage = (file) => {
  if (!TYPES.includes(file.type)) return 'Only JPG, PNG, WEBP or GIF images are allowed';
  if (file.size > MAX_SIZE) return 'Image must be smaller than 5 MB';
  return '';
};
