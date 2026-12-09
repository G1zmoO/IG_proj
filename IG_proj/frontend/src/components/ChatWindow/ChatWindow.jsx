import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage, isNotFound } from '../../api/axios';
import { useSelector } from 'react-redux';
import { selectUser } from '../../store/authSlice';
import { useSocket } from '../../context/SocketContext';
import { selectIsOnline } from '../../store/chatSlice';
import { formatDateTime } from '../../utils/date';
import Avatar from '../Avatar/Avatar';
import CommentForm from '../CommentForm/CommentForm';
import { BackIcon } from '../icons/Icons';
import styles from './ChatWindow.module.css';

const PAGE_SIZE = 30;
const HOUR = 60 * 60 * 1000;
const TYPING_SEND = 2000; // как часто сообщаем, что печатаем, мс
const TYPING_SHOW = 3000; // сколько показываем "typing...", мс

// Из сокета sender приходит объектом, а из REST — просто id. Приводим к одному виду
const normalize = (m) => ({ ...m, sender: m.sender._id || m.sender });

// Объединить два списка без повторов и поставить по времени
const merge = (a, b) =>
  [...new Map([...a, ...b].map((m) => [m._id, m])).values()].sort((x, y) =>
    x.createdAt.localeCompare(y.createdAt)
  );

// Переписка с одним пользователем (правая часть макета Messages)
export default function ChatWindow({ userId, onRead }) {
  const me = useSelector(selectUser);
  const socket = useSocket();
  const isOnline = useSelector(selectIsOnline(userId));
  const [other, setOther] = useState(null); // собеседник
  const [messages, setMessages] = useState([]); // старые сверху
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [loadError, setLoadError] = useState(null); // не открылась вся переписка
  const [error, setError] = useState(''); // не отправилось сообщение
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const lastTyping = useRef(0);

  // 1. Загрузка собеседника и последних сообщений
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [userRes, messagesRes] = await Promise.all([
          api.get(`/users/${userId}`),
          api.get(`/messages/${userId}`, { params: { limit: PAGE_SIZE } }),
        ]);
        if (cancelled) return;
        setOther(userRes.data);
        setMessages((prev) => merge(prev, messagesRes.data));
        setHasMore(messagesRes.data.length === PAGE_SIZE);
        setLoadError(null);

        // Открыли переписку — значит, всё прочитали
        await api.patch(`/messages/${userId}/read`).catch(() => {});
        if (!cancelled) onRead(userId);
      } catch (err) {
        if (!cancelled) setLoadError(err);
      }
    };

    load();
    socket?.io.on('reconnect', load); // связь пропадала — загружаем пропущенное
    return () => {
      cancelled = true;
      socket?.io.off('reconnect', load);
    };
  }, [userId, socket, onRead]);

  // 2. События сокета: новое сообщение, "прочитано", "печатает"
  useEffect(() => {
    if (!socket) return;
    let typingTimer;

    const onMessage = (message) => {
      const fromOther = message.sender._id === userId;
      // Приходят сообщения из всех диалогов — берём только из этого
      if (!fromOther && message.recipient._id !== userId) return;

      setMessages((prev) => merge(prev, [normalize(message)]));
      if (fromOther) {
        setIsTyping(false);
        api.patch(`/messages/${userId}/read`).catch(() => {});
      }
    };

    const onMessagesRead = ({ by }) => {
      if (by !== userId) return;
      setMessages((prev) => prev.map((m) => (m.sender === userId ? m : { ...m, read: true })));
    };

    const onTyping = ({ from }) => {
      if (from !== userId) return;
      setIsTyping(true);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => setIsTyping(false), TYPING_SHOW);
    };

    socket.on('receiveMessage', onMessage);
    socket.on('messagesRead', onMessagesRead);
    socket.on('typing', onTyping);
    return () => {
      clearTimeout(typingTimer);
      socket.off('receiveMessage', onMessage);
      socket.off('messagesRead', onMessagesRead);
      socket.off('typing', onTyping);
    };
  }, [socket, userId]);

  // Отправить: через сокет, а если связи нет — обычным запросом
  const send = async (text) => {
    setError('');
    try {
      let message;
      if (socket?.connected) {
        // emitWithAck ждёт ответ сервера, но не дольше 5 секунд
        const reply = await socket.timeout(5000).emitWithAck('sendMessage', { to: userId, text });
        if (!reply.ok) {
          setError(reply.error);
          return false;
        }
        message = reply.message;
      } else {
        message = (await api.post(`/messages/${userId}`, { text })).data;
      }
      setMessages((prev) => merge(prev, [normalize(message)]));
      if (listRef.current) listRef.current.scrollTop = 0; // 0 — самый низ, см. стили .scroll
      return true; // форма очистит поле
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    }
  };

  // "Печатает..." отправляем не на каждую букву, а раз в 2 секунды
  const handleType = () => {
    const now = Date.now();
    if (!socket?.connected || now - lastTyping.current < TYPING_SEND) return;
    lastTyping.current = now;
    socket.emit('typing', { to: userId });
  };

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const { data } = await api.get(`/messages/${userId}`, {
        params: { limit: PAGE_SIZE, before: messages[0].createdAt },
      });
      setMessages((prev) => merge(data, prev));
      setHasMore(data.length === PAGE_SIZE);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  };

  if (loadError && !other) {
    return (
      <p className={styles.status}>
        {isNotFound(loadError) ? 'User not found' : getErrorMessage(loadError)}
      </p>
    );
  }
  if (!other) return <p className={styles.status}>Loading...</p>;

  const last = messages[messages.length - 1];

  return (
    <div className={styles.chat}>
      <header className={styles.header}>
        <Link to="/messages" className={styles.back} aria-label="Back to chats">
          <BackIcon />
        </Link>
        <Link to={`/profile/${userId}`} className={styles.user}>
          <Avatar src={other.avatar} size={44} alt="" />
          <span>
            {other.username}
            <span className={styles.state}>
              {isTyping ? 'typing...' : isOnline ? 'Online' : ''}
            </span>
          </span>
        </Link>
      </header>

      <div className={styles.scroll} ref={listRef}>
        <div className={styles.messages}>
          {hasMore ? (
            <button type="button" className={styles.more} onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Loading...' : 'Show earlier messages'}
            </button>
          ) : (
            <div className={styles.intro}>
              <Avatar src={other.avatar} size={96} alt="" />
              <b>{other.username}</b>
              <span className={styles.secondary}>{other.fullName} · ICHgram</span>
              <Link to={`/profile/${userId}`} className={styles.profile}>
                View profile
              </Link>
            </div>
          )}

          {messages.map((m, i) => {
            const isMine = m.sender === me._id;
            // Дату пишем перед первым сообщением и после паузы больше часа
            const prev = messages[i - 1];
            const showDate = !prev || new Date(m.createdAt) - new Date(prev.createdAt) > HOUR;
            return (
              <Fragment key={m._id}>
                {showDate && <p className={styles.date}>{formatDateTime(m.createdAt)}</p>}
                <div className={`${styles.message} ${isMine ? styles.mine : ''}`}>
                  <Avatar src={isMine ? me.avatar : other.avatar} size={28} alt="" />
                  <p className={styles.bubble} title={formatDateTime(m.createdAt)}>
                    {m.text}
                  </p>
                </div>
              </Fragment>
            );
          })}

          {last?.sender === me._id && last.read && <p className={styles.seen}>Seen</p>}
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.form}>
        <CommentForm
          inputRef={inputRef}
          onSubmit={send}
          onType={handleType}
          placeholder="Write message"
        />
      </div>
    </div>
  );
}
