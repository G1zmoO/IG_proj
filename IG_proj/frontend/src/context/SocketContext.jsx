import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { TOKEN_KEY } from '../api/axios';
import { useAuth } from './AuthContext';

// Одно подключение Socket.io на всё приложение: для уведомлений и чата
const SocketContext = createContext({ socket: null, onlineIds: [] });

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineIds, setOnlineIds] = useState([]); // id пользователей, которые сейчас на сайте
  const userId = user?._id;

  // Вошли — подключаемся, вышли (или сменили аккаунт) — отключаемся
  useEffect(() => {
    if (!userId) return;

    // Сервер узнаёт нас по тому же токену, что и в обычных запросах
    const newSocket = io(SOCKET_URL, { auth: { token: localStorage.getItem(TOKEN_KEY) } });
    // Отдаём компонентам, только когда связь установлена
    newSocket.on('connect', () => setSocket(newSocket));

    // Кто онлайн: сначала приходит весь список, потом — только изменения
    newSocket.on('onlineUsers', setOnlineIds);
    newSocket.on('userOnline', (id) => setOnlineIds((prev) => [...prev.filter((x) => x !== id), id]));
    newSocket.on('userOffline', (id) => setOnlineIds((prev) => prev.filter((x) => x !== id)));
    newSocket.on('disconnect', () => setOnlineIds([]));

    return () => {
      newSocket.off(); // снимаем все обработчики
      newSocket.disconnect();
      setSocket(null);
      setOnlineIds([]);
    };
  }, [userId]);

  return (
    <SocketContext.Provider value={{ socket, onlineIds }}>{children}</SocketContext.Provider>
  );
}

// Хуки для компонентов:
//   const socket = useSocket();          — подключение (null, пока его нет)
//   const isOnline = useIsOnline(id);    — на сайте ли сейчас пользователь
// eslint-disable-next-line react/only-export-components
export const useSocket = () => useContext(SocketContext).socket;
// eslint-disable-next-line react/only-export-components
export const useIsOnline = (userId) => useContext(SocketContext).onlineIds.includes(userId);
