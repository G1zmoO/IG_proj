import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { markAllRead, shownAsRead } from '../store/notificationsSlice';

// Свой хук: уведомления из store и поведение панели. isOpen — открыта ли сейчас панель.
// Загрузку и новые уведомления через сокет делает SocketProvider
export default function useNotifications(isOpen) {
  const dispatch = useDispatch();
  const { items, unreadCount, error } = useSelector((state) => state.notifications);

  // Панель открыта и есть непрочитанные — сообщаем серверу, что всё прочитано
  useEffect(() => {
    if (isOpen && unreadCount > 0) dispatch(markAllRead());
  }, [isOpen, unreadCount, dispatch]);

  // Пока панель открыта, новые остаются в разделе New. Закрыли — переходят в Earlier
  useEffect(() => {
    if (!isOpen) return;
    return () => dispatch(shownAsRead());
  }, [isOpen, dispatch]);

  // Пока панель открыта, счётчик не показываем
  return { notifications: items, unreadCount: isOpen ? 0 : unreadCount, error };
}
