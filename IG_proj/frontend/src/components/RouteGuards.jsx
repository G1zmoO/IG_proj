import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectUser } from '../store/authSlice';

// Страницы только для залогиненных.
// Не залогинен → отправляем на /login и запоминаем, куда он шёл (state.from),
// чтобы после входа вернуть его туда
export function ProtectedRoute() {
  const user = useSelector(selectUser);
  const loading = useSelector((state) => state.auth.loading);
  const location = useLocation();

  if (loading) return null; // ещё проверяем токен — пока ничего не показываем
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  // Outlet — место, куда React Router подставит вложенную страницу
  return <Outlet />;
}

// Вход, регистрация и сброс пароля: залогиненному тут делать нечего.
// Как только вошёл — отправляем туда, куда он шёл до входа, или на главную
export function PublicOnlyRoute() {
  const user = useSelector(selectUser);
  const loading = useSelector((state) => state.auth.loading);
  const location = useLocation();

  if (loading) return null;
  if (user) return <Navigate to={location.state?.from?.pathname || '/'} replace />;

  return <Outlet />;
}
