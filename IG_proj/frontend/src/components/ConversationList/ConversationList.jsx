import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectUser } from '../../store/authSlice';
import { selectIsOnline } from '../../store/chatSlice';
import { timeAgo } from '../../utils/date';
import Avatar from '../Avatar/Avatar';
import styles from './ConversationList.module.css';

// Левая колонка страницы Messages
export default function ConversationList({ conversations, error, openUserId }) {
  const user = useSelector(selectUser);

  return (
    <>
      <h1 className={styles.title}>{user.username}</h1>
      {!conversations && <p className={styles.status}>{error || 'Loading...'}</p>}
      {conversations?.length === 0 && <p className={styles.status}>No messages yet.</p>}
      {conversations?.map((c) => (
        <ConversationRow key={c.user._id} conversation={c} isOpen={c.user._id === openUserId} />
      ))}
    </>
  );
}

function ConversationRow({ conversation, isOpen }) {
  const { user, lastMessage, unreadCount } = conversation;
  const isOnline = useSelector(selectIsOnline(user._id));
  const isMine = lastMessage.sender !== user._id;

  return (
    <Link
      to={`/messages/${user._id}`}
      className={`${styles.row} ${isOpen ? styles.open : ''} ${unreadCount > 0 ? styles.unread : ''}`}
    >
      <span className={styles.avatar}>
        <Avatar src={user.avatar} size={56} alt="" />
        {isOnline && <span className={styles.online} title="Online" />}
      </span>
      <span className={styles.body}>
        <span>{user.username}</span>
        <span className={styles.last}>
          <span className={styles.text}>
            {isMine && 'You: '}
            {lastMessage.text}
          </span>
          <span className={styles.time}>· {timeAgo(lastMessage.createdAt)}</span>
        </span>
      </span>
      {unreadCount > 0 && <span className={styles.count}>{unreadCount}</span>}
    </Link>
  );
}
