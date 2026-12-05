import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Защищённые страницы: только для залогиненных.
// Не залогинен → отправляем на /login и запоминаем, куда он хотел попасть (state.from),
// чтобы после входа вернуть его туда
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null; // ещё проверяем токен — ничего не показываем
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  // Outlet — место, куда React Router подставит вложенный маршрут
  return <Outlet />;
}

// Страницы входа и регистрации: залогиненному там делать нечего → на главную
export function PublicOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (user) return <Navigate to="/" replace />;

  return <Outlet />;
}
