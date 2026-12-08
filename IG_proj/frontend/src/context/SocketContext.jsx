import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { TOKEN_KEY } from '../api/axios';
import { useAuth } from './AuthContext';

// Одно подключение Socket.io на всё приложение: для уведомлений и чата
const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const userId = user?._id;

  // Вошли — подключаемся, вышли (или сменили аккаунт) — отключаемся
  useEffect(() => {
    if (!userId) return;

    // Сервер узнаёт нас по тому же токену, что и в обычных запросах
    const newSocket = io(SOCKET_URL, { auth: { token: localStorage.getItem(TOKEN_KEY) } });
    // Отдаём компонентам, только когда связь установлена
    newSocket.on('connect', () => setSocket(newSocket));

    return () => {
      newSocket.disconnect();
      setSocket(null);
    };
  }, [userId]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

// Хук для компонентов: const socket = useSocket(); (null, пока подключения нет)
// eslint-disable-next-line react/only-export-components
export const useSocket = () => useContext(SocketContext);
