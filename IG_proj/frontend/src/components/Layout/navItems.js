import {
  HomeIcon,
  SearchIcon,
  ExploreIcon,
  MessagesIcon,
  HeartIcon,
  CreateIcon,
} from '../icons/Icons';

// Пункты меню в одном месте: их показывают и Sidebar, и Footer.
//   to     — пункт-ссылка на страницу
//   action — пункт-кнопка: открывает панель (поиск, уведомления) или окно создания поста
export const NAV_ITEMS = [
  { label: 'Home', to: '/', icon: HomeIcon },
  { label: 'Search', action: 'search', icon: SearchIcon },
  { label: 'Explore', to: '/explore', icon: ExploreIcon },
  { label: 'Messages', to: '/messages', icon: MessagesIcon },
  { label: 'Notifications', action: 'notifications', icon: HeartIcon },
  { label: 'Create', action: 'create', icon: CreateIcon },
];
