import { Link } from 'react-router-dom';
import Avatar from '../Avatar/Avatar';
import { timeAgo } from '../../utils/date';
import styles from './NotificationsPanel.module.css';

const TEXTS = {
  like: 'liked your photo.',
  comment: 'commented on your photo.',
  follow: 'started following you.',
  post: 'shared a new photo.',
};

// Список уведомлений (макет Main-notification)
export default function NotificationsPanel({ notifications, error, onClose }) {
  if (!notifications) return <p className={styles.status}>{error || 'Loading...'}</p>;
  if (notifications.length === 0) return <p className={styles.status}>No notifications yet.</p>;

  const groups = [
    { title: 'New', items: notifications.filter((n) => !n.read) },
    { title: 'Earlier', items: notifications.filter((n) => n.read) },
  ];

  return groups
    .filter((group) => group.items.length > 0)
    .map((group) => (
      <div key={group.title} className={styles.group}>
        <h3 className={styles.heading}>{group.title}</h3>
        {group.items.map((n) => (
          <NotificationRow key={n._id} notification={n} onClick={onClose} />
        ))}
      </div>
    ));
}

function NotificationRow({ notification, onClick }) {
  const { sender, post, type, createdAt } = notification;
  // Лайк, комментарий и новый пост ведут на пост, подписка — в профиль подписчика
  const to = post ? `/post/${post._id}` : `/profile/${sender._id}`;

  return (
    <Link to={to} className={styles.row} onClick={onClick}>
      <Avatar src={sender.avatar} size={40} alt="" />
      <span className={styles.text}>
        <b>{sender.username}</b> {TEXTS[type]}{' '}
        <span className={styles.time}>{timeAgo(createdAt)}</span>
      </span>
      {post && <img className={styles.photo} src={post.image} alt="" />}
    </Link>
  );
}
