import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY, setUnauthorizedHandler } from '../api/axios';

// Контекст — "глобальное состояние" React: данные о пользователе доступны
// любому компоненту через useAuth(), без передачи props через все уровни
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // loading = true, пока проверяем сохранённый токен при запуске приложения.
  // Без этого защищённые страницы на секунду решили бы, что мы не залогинены
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  // Вход (и после регистрации): сохраняем токен и пользователя
  const login = useCallback((token, userData) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(userData);
  }, []);

  // Выход: удаляем токен — дальше запросы пойдут без авторизации
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // Обновить данные пользователя (например, после редактирования профиля)
  const updateUser = useCallback((data) => {
    setUser((prev) => ({ ...prev, ...data }));
  }, []);

  // При запуске: если токен есть — узнаём, чей он (GET /users/me)
  useEffect(() => {
    // Любой ответ 401 от сервера = токен больше не действует → выходим
    setUnauthorizedHandler(logout);

    if (!localStorage.getItem(TOKEN_KEY)) return;

    api
      .get('/users/me')
      .then((res) => setUser(res.data))
      .catch(() => {}) // 401 обработает setUnauthorizedHandler; сервер недоступен — токен не теряем
      .finally(() => setLoading(false));
  }, [logout]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// Хук для компонентов: const { user, logout } = useAuth();
// eslint-disable-next-line react/only-export-components
export const useAuth = () => useContext(AuthContext);
