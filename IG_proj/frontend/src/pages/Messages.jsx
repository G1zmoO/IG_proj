import { Navigate, useOutletContext, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ChatWindow from '../components/ChatWindow/ChatWindow';
import ConversationList from '../components/ConversationList/ConversationList';
import styles from './Messages.module.css';

// Сообщения (макет Messages): слева диалоги, справа переписка.
// /messages — только список, /messages/:userId — переписка с пользователем
export default function Messages() {
  const { userId } = useParams();
  const { user } = useAuth();
  // Данные, которые Layout передал страницам через <Outlet context={...} />
  const { conversations, error, markRead } = useOutletContext();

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
          <ChatWindow key={userId} userId={userId} onRead={markRead} />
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
