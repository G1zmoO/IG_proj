import { Fragment, useCallback, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../Sidebar/Sidebar';
import Footer from '../Footer/Footer';
import SidePanel from '../SidePanel/SidePanel';
import PostForm from '../PostForm/PostForm';
import { useAuth } from '../../context/AuthContext';
import styles from './Layout.module.css';

const PANEL_TITLES = { search: 'Search', notifications: 'Notifications' };

// Общий каркас всех внутренних страниц: меню слева, страница справа, футер снизу.
// Сама страница подставляется на место <Outlet />
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  // Запоминаем, на какой странице открыли панель: при переходе на другую страницу
  // панель закрывается сама (activePanel вычисляется, а не хранится отдельно)
  const [panel, setPanel] = useState({ name: null, path: null });

  const activePanel = panel.path === location.pathname ? panel.name : null;

  // Клик по пункту-кнопке в меню или футере
  const handleAction = (action) => {
    // Повторный клик по открытой панели закрывает её
    setPanel(
      activePanel === action
        ? { name: null, path: null }
        : { name: action, path: location.pathname }
    );
  };

  // useCallback — чтобы функция не создавалась заново на каждый рендер
  // (от неё зависит useEffect внутри SidePanel и Modal)
  const closePanel = useCallback(() => setPanel({ name: null, path: null }), []);

  // Пост опубликован: идём в свой профиль, где он стоит первым.
  // Если мы уже в профиле, адрес не изменится — поэтому меняем key, и страница загрузится заново
  const handleCreated = () => {
    closePanel();
    setRefreshKey((k) => k + 1);
    navigate(`/profile/${user._id}`);
  };

  return (
    <div className={styles.page}>
      <div className={styles.row}>
        <Sidebar activePanel={activePanel} onAction={handleAction} />
        <main className={styles.content}>
          <Fragment key={refreshKey}>
            <Outlet />
          </Fragment>
        </main>
      </div>
      <Footer onAction={handleAction} />

      {PANEL_TITLES[activePanel] && (
        <SidePanel title={PANEL_TITLES[activePanel]} onClose={closePanel}>
          {/* Содержимое панелей — этап 15 */}
          <p className={styles.soon}>Coming at stage 15.</p>
        </SidePanel>
      )}

      {activePanel === 'create' && <PostForm onClose={closePanel} onSaved={handleCreated} />}
    </div>
  );
}
