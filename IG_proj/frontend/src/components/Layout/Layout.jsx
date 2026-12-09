import { Fragment, useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useMatch, useNavigate } from 'react-router-dom';
import Sidebar from '../Sidebar/Sidebar';
import Footer from '../Footer/Footer';
import SidePanel from '../SidePanel/SidePanel';
import SearchPanel from '../SearchPanel/SearchPanel';
import NotificationsPanel from '../NotificationsPanel/NotificationsPanel';
import useNotifications from '../../hooks/useNotifications';
import PostForm from '../PostForm/PostForm';
import { useDispatch, useSelector } from 'react-redux';
import { chatOpened, selectUnreadChats } from '../../store/chatSlice';
import { selectUser } from '../../store/authSlice';
import styles from './Layout.module.css';

// Общий каркас всех внутренних страниц: меню слева, страница справа, футер снизу.
// Сама страница подставляется на место <Outlet />
export default function Layout() {
  const location = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const [refreshKey, setRefreshKey] = useState(0);
  // Запоминаем, на какой странице открыли панель: при переходе на другую страницу
  // панель закрывается сама (activePanel вычисляется, а не хранится отдельно)
  const [panel, setPanel] = useState({ name: null, path: null });

  const activePanel = panel.path === location.pathname ? panel.name : null;
  const { notifications, unreadCount, error } = useNotifications(activePanel === 'notifications');

  const unreadChats = useSelector(selectUnreadChats);

  // С кем открыта переписка: id из адреса /messages/:userId (или undefined).
  // Сообщаем store, чтобы новые сообщения от этого человека не считались непрочитанными
  const openChatId = useMatch('/messages/:userId')?.params.userId;
  useEffect(() => {
    dispatch(chatOpened(openChatId));
  }, [openChatId, dispatch]);

  // Новая страница открывается с начала, а не с той прокрутки, что была на прошлой
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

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
        <Sidebar
          activePanel={activePanel}
          onAction={handleAction}
          badges={{ notifications: unreadCount, messages: unreadChats }}
        />
        <main className={styles.content}>
          <Fragment key={refreshKey}>
            <Outlet />
          </Fragment>
        </main>
      </div>
      <Footer onAction={handleAction} />

      {activePanel === 'search' && (
        <SidePanel title="Search" onClose={closePanel}>
          <SearchPanel onClose={closePanel} />
        </SidePanel>
      )}

      {activePanel === 'notifications' && (
        <SidePanel title="Notifications" onClose={closePanel}>
          <NotificationsPanel notifications={notifications} error={error} onClose={closePanel} />
        </SidePanel>
      )}

      {activePanel === 'create' && <PostForm onClose={closePanel} onSaved={handleCreated} />}
    </div>
  );
}
