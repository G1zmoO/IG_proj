import { useCallback, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../Sidebar/Sidebar';
import Footer from '../Footer/Footer';
import SidePanel from '../SidePanel/SidePanel';
import Modal from '../Modal/Modal';
import PagePlaceholder from '../PagePlaceholder/PagePlaceholder';
import styles from './Layout.module.css';

const PANEL_TITLES = { search: 'Search', notifications: 'Notifications' };

// Общий каркас всех внутренних страниц: меню слева, страница справа, футер снизу.
// Сама страница подставляется на место <Outlet />
export default function Layout() {
  const location = useLocation();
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

  return (
    <div className={styles.page}>
      <div className={styles.row}>
        <Sidebar activePanel={activePanel} onAction={handleAction} />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
      <Footer onAction={handleAction} />

      {PANEL_TITLES[activePanel] && (
        <SidePanel title={PANEL_TITLES[activePanel]} onClose={closePanel}>
          {/* Содержимое панелей — этап 15 */}
          <p className={styles.soon}>Coming at stage 15.</p>
        </SidePanel>
      )}

      {activePanel === 'create' && (
        <Modal onClose={closePanel}>
          {/* Форма создания поста — этап 14 */}
          <PagePlaceholder title="Create new post" stage={14} />
        </Modal>
      )}
    </div>
  );
}
