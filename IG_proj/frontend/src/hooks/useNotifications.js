import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/axios';
import { useSocket } from '../context/SocketContext';

// Повторный лайк или подписка того же человека: сервер удалил старое уведомление,
// когда лайк сняли, — значит, и из списка на экране старое нужно убрать
const isRepeat = (a, b) =>
  a.type === b.type &&
  a.type !== 'comment' &&
  a.sender._id === b.sender._id &&
  a.post?._id === b.post?._id;

// Свой хук: список уведомлений и число непрочитанных. isOpen — открыта ли сейчас панель
export default function useNotifications(isOpen) {
  const socket = useSocket();
  const [notifications, setNotifications] = useState(null); // null — ещё загружаются
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState('');

  // 1. Список с сервера и новые уведомления через сокет
  useEffect(() => {
    if (!socket) return;
    let cancelled = false;

    const load = async () => {
      try {
        const { data } = await api.get('/notifications');
        if (cancelled) return;
        setNotifications(data.notifications.filter((n) => n.sender));
        setUnreadCount(data.unreadCount);
        setError('');
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      }
    };

    const onNew = (notification) => {
      setNotifications((prev) => [
        notification,
        ...(prev || []).filter((n) => n._id !== notification._id && !isRepeat(n, notification)),
      ]);
      setUnreadCount((n) => n + 1);
    };

    load();
    // Связь пропадала и восстановилась — загружаем то, что пропустили
    socket.io.on('reconnect', load);
    socket.on('newNotification', onNew);

    return () => {
      cancelled = true;
      socket.io.off('reconnect', load);
      socket.off('newNotification', onNew);
    };
  }, [socket]);

  // 2. Панель открыта и есть непрочитанные — сообщаем серверу, что всё прочитано
  useEffect(() => {
    if (!isOpen || unreadCount === 0) return;
    api
      .patch('/notifications/read-all')
      .then(() => setUnreadCount(0))
      .catch(() => {}); // не получилось — счётчик останется, попробуем при следующем открытии
  }, [isOpen, unreadCount]);

  // 3. Пока панель открыта, новые остаются в разделе New. Закрыли — переходят в Earlier
  useEffect(() => {
    if (!isOpen) return;
    return () => setNotifications((prev) => prev?.map((n) => ({ ...n, read: true })) ?? null);
  }, [isOpen]);

  return { notifications, unreadCount: isOpen ? 0 : unreadCount, error };
}
