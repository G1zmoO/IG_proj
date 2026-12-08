import { useCallback, useEffect, useRef, useState } from 'react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

// Свой хук: список диалогов. Живёт в Layout, поэтому счётчик непрочитанных
// работает на всех страницах. openUserId — с кем сейчас открыта переписка
export default function useConversations(openUserId) {
  const { user } = useAuth();
  const socket = useSocket();
  const [conversations, setConversations] = useState(null); // null — ещё загружаются
  const [error, setError] = useState('');

  // ref, чтобы обработчик сокета видел свежее значение и его не нужно было подключать заново
  const openRef = useRef(openUserId);
  useEffect(() => {
    openRef.current = openUserId;
  }, [openUserId]);

  // Обнулить счётчик диалога: переписку открыли
  const markRead = useCallback((userId) => {
    setConversations(
      (prev) => prev?.map((c) => (c.user._id === userId ? { ...c, unreadCount: 0 } : c)) ?? null
    );
  }, []);

  useEffect(() => {
    if (!socket) return;
    let cancelled = false;

    const load = async () => {
      try {
        const { data } = await api.get('/messages/conversations');
        if (cancelled) return;
        setConversations(
          data.map((c) => (c.user._id === openRef.current ? { ...c, unreadCount: 0 } : c))
        );
        setError('');
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      }
    };

    // Новое сообщение (моё или мне): диалог поднимается наверх списка
    const onMessage = (message) => {
      const isMine = message.sender._id === user._id;
      const other = isMine ? message.recipient : message.sender;

      setConversations((prev) => {
        const list = prev || [];
        const old = list.find((c) => c.user._id === other._id);
        const isUnread = !isMine && openRef.current !== other._id;
        const updated = {
          user: other,
          lastMessage: { ...message, sender: message.sender._id },
          unreadCount: isMine || !isUnread ? 0 : (old?.unreadCount || 0) + 1,
        };
        return [updated, ...list.filter((c) => c.user._id !== other._id)];
      });
    };

    load();
    socket.io.on('reconnect', load); // связь пропадала — загружаем пропущенное
    socket.on('receiveMessage', onMessage);

    return () => {
      cancelled = true;
      socket.io.off('reconnect', load);
      socket.off('receiveMessage', onMessage);
    };
  }, [socket, user._id]);

  // Сколько диалогов с непрочитанными сообщениями — число на пункте Messages
  const unreadChats = conversations?.filter((c) => c.unreadCount > 0).length || 0;

  return { conversations, error, unreadChats, markRead };
}
