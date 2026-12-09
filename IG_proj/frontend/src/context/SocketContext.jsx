import { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { TOKEN_KEY } from '../api/axios';
import { selectUser } from '../store/authSlice';
import { fetchNotifications, notificationReceived } from '../store/notificationsSlice';
import {
  fetchConversations,
  messageReceived,
  onlineUsersReceived,
  userOffline,
  userOnline,
} from '../store/chatSlice';

// Одно подключение Socket.io на всё приложение: для уведомлений и чата.
// Сам объект сокета хранится в контексте, а не в Redux: в store кладут только
// простые данные (объекты, массивы, строки), а сокет — "живое" соединение с методами.
// Данные, которые приходят по сокету, наоборот, отправляем в store через dispatch
const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const dispatch = useDispatch();
  const userId = useSelector(selectUser)?._id;
  const [socket, setSocket] = useState(null);

  // Вошли — подключаемся, вышли (или сменили аккаунт) — отключаемся
  useEffect(() => {
    if (!userId) return;

    // Сервер узнаёт нас по тому же токену, что и в обычных запросах
    const newSocket = io(SOCKET_URL, { auth: { token: localStorage.getItem(TOKEN_KEY) } });
    let requests = [];

    // connect срабатывает при первом подключении и после каждого переподключения:
    // загружаем уведомления и диалоги (заодно то, что пропустили, пока связи не было)
    newSocket.on('connect', () => {
      setSocket(newSocket); // отдаём компонентам, только когда связь установлена
      requests = [dispatch(fetchNotifications()), dispatch(fetchConversations())];
    });

    // События сервера → actions Redux
    newSocket.on('newNotification', (n) => dispatch(notificationReceived(n)));
    newSocket.on('receiveMessage', (message) => dispatch(messageReceived({ message, myId: userId })));
    // Кто онлайн: сначала приходит весь список, потом — только изменения
    newSocket.on('onlineUsers', (ids) => dispatch(onlineUsersReceived(ids)));
    newSocket.on('userOnline', (id) => dispatch(userOnline(id)));
    newSocket.on('userOffline', (id) => dispatch(userOffline(id)));
    newSocket.on('disconnect', () => dispatch(onlineUsersReceived([])));

    return () => {
      requests.forEach((request) => request.abort()); // ответы для старого подключения не нужны
      newSocket.off(); // снимаем все обработчики
      newSocket.disconnect();
      setSocket(null);
      dispatch(onlineUsersReceived([]));
    };
  }, [userId, dispatch]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

// Хук для компонентов: const socket = useSocket(); — подключение (null, пока его нет)
// eslint-disable-next-line react/only-export-components
export const useSocket = () => useContext(SocketContext);
