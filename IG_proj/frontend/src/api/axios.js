import axios from 'axios';

// Ключ, под которым токен лежит в localStorage
export const TOKEN_KEY = 'ichgram_token';

// Один настроенный экземпляр axios на всё приложение:
// базовый адрес берём из .env (VITE_API_URL), чтобы не писать его в каждом запросе
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Interceptor запроса: перед КАЖДЫМ запросом добавляет заголовок с токеном.
// Поэтому в компонентах не нужно думать об авторизации — просто api.get('/posts')
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Что делать, если сервер ответил 401 (токен истёк или неверный).
// Функцию сюда передаёт store (src/store/index.js) — он знает, как разлогинить пользователя
let onUnauthorized = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

// Interceptor ответа: ловит 401 от любого запроса в одном месте
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

// Текст ошибки для показа пользователю: сообщение сервера { message } или общее
export const getErrorMessage = (error) =>
  error.response?.data?.message || 'Something went wrong. Please try again.';

export default api;

// Такой страницы нет: 404 — не найдено, 400 — неправильный id в адресе
export const isNotFound = (error) => [400, 404].includes(error.response?.status);
