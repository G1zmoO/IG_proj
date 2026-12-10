import {
  HomeIcon,
  SearchIcon,
  ExploreIcon,
  MessagesIcon,
  HeartIcon,
  CreateIcon,
} from '../icons/Icons';

// Пункты меню в одном месте: их показывают и Sidebar, и Footer.
//   to     — ссылка на страницу
//   action — кнопка: открывает панель (поиск, уведомления) или окно нового поста
export const NAV_ITEMS = [
  { label: 'Home', to: '/', icon: HomeIcon },
  { label: 'Search', action: 'search', icon: SearchIcon },
  { label: 'Explore', to: '/explore', icon: ExploreIcon },
  { label: 'Messages', to: '/messages', icon: MessagesIcon },
  { label: 'Notifications', action: 'notifications', icon: HeartIcon },
  { label: 'Create', action: 'create', icon: CreateIcon },
];
