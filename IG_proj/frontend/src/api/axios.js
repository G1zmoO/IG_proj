import axios from 'axios';

// Под этим ключом токен лежит в localStorage
export const TOKEN_KEY = 'ichgram_token';

// Один настроенный axios на всё приложение.
// Адрес сервера берём из .env (VITE_API_URL), чтобы не писать его в каждом запросе
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Перед каждым запросом добавляем заголовок с токеном.
// Поэтому в компонентах про токен думать не нужно — просто api.get('/posts')
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Что делать, если сервер ответил 401 (токен истёк или неверный).
// Эту функцию сюда передаёт store (src/store/index.js): он умеет выходить из аккаунта
let onUnauthorized = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

// Ловим 401 от любого запроса в одном месте
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

// Текст ошибки для пользователя: сообщение сервера { message } или общее
export const getErrorMessage = (error) =>
  error.response?.data?.message || 'Something went wrong. Please try again.';

export default api;

// Такой страницы нет: 404 — не найдено, 400 — неправильный id в адресе
export const isNotFound = (error) => [400, 404].includes(error.response?.status);
