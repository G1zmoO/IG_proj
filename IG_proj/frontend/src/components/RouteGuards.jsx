import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectUser } from '../store/authSlice';

// Защищённые страницы: только для залогиненных.
// Не залогинен → отправляем на /login и запоминаем, куда он хотел попасть (state.from),
// чтобы после входа вернуть его туда
export function ProtectedRoute() {
  const user = useSelector(selectUser);
  const loading = useSelector((state) => state.auth.loading);
  const location = useLocation();

  if (loading) return null; // ещё проверяем токен — ничего не показываем
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  // Outlet — место, куда React Router подставит вложенный маршрут
  return <Outlet />;
}

// Страницы входа, регистрации и сброса пароля: залогиненному там делать нечего.
// Как только пользователь вошёл, отправляем его туда, куда он шёл до входа, или на главную
export function PublicOnlyRoute() {
  const user = useSelector(selectUser);
  const loading = useSelector((state) => state.auth.loading);
  const location = useLocation();

  if (loading) return null;
  if (user) return <Navigate to={location.state?.from?.pathname || '/'} replace />;

  return <Outlet />;
}
