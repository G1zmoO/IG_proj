import { useCallback } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { markRead } from '../store/chatSlice';
import { selectUser } from '../store/authSlice';
import ChatWindow from '../components/ChatWindow/ChatWindow';
import ConversationList from '../components/ConversationList/ConversationList';
import styles from './Messages.module.css';

// Сообщения (макет Messages): слева диалоги, справа переписка.
// /messages — только список, /messages/:userId — переписка с человеком
export default function Messages() {
  const { userId } = useParams();
  const user = useSelector(selectUser);
  const dispatch = useDispatch();
  // Диалоги лежат в store, их загружает и обновляет SocketProvider
  const { conversations, error } = useSelector((state) => state.chat);
  // useCallback, потому что ChatWindow вызывает onRead внутри useEffect
  const handleRead = useCallback((id) => dispatch(markRead(id)), [dispatch]);

  // Писать самому себе нельзя
  if (userId === user._id) return <Navigate to="/messages" replace />;

  return (
    <div className={`${styles.page} ${userId ? styles.chatOpen : ''}`}>
      <div className={styles.list}>
        <ConversationList conversations={conversations} error={error} openUserId={userId} />
      </div>

      <div className={styles.chat}>
        {userId ? (
          // key: для другого собеседника React создаст переписку заново, с чистым состоянием
          <ChatWindow key={userId} userId={userId} onRead={handleRead} />
        ) : (
          <div className={styles.empty}>
            <h2>Your messages</h2>
            <p>Choose a chat or press Message on someone&apos;s profile.</p>
          </div>
        )}
      </div>
    </div>
  );
}
