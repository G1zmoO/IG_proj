import { Link } from 'react-router-dom';
import Avatar from '../Avatar/Avatar';
import styles from './UserRow.module.css';

// Строка "аватар + имя": в поиске и в списках подписчиков
export default function UserRow({ user, onClick }) {
  return (
    <Link to={`/profile/${user._id}`} className={styles.user} onClick={onClick}>
      <Avatar src={user.avatar} size={40} alt="" />
      <span className={styles.names}>
        <b>{user.username}</b>
        <span className={styles.fullName}>{user.fullName}</span>
      </span>
    </Link>
  );
}
