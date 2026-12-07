import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import Avatar from '../Avatar/Avatar';
import Modal from '../Modal/Modal';
import styles from './UserListModal.module.css';

// Список людей в окне. type: 'followers' — подписчики, 'following' — подписки
export default function UserListModal({ userId, type, onClose }) {
  const [users, setUsers] = useState(null); // null — ещё загружается
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/follows/${userId}/${type}`)
      .then(({ data }) => !cancelled && setUsers(data.filter(Boolean)))
      .catch((err) => !cancelled && setError(getErrorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [userId, type]);

  return (
    <Modal onClose={onClose} className={styles.window}>
      <h2 className={styles.title}>{type === 'followers' ? 'Followers' : 'Following'}</h2>
      {error && <p className={styles.status}>{error}</p>}
      {!users && !error && <p className={styles.status}>Loading...</p>}
      {users?.length === 0 && <p className={styles.status}>Nobody here yet.</p>}
      {users?.map((u) => (
        <Link key={u._id} to={`/profile/${u._id}`} className={styles.user} onClick={onClose}>
          <Avatar src={u.avatar} size={40} alt="" />
          <span className={styles.names}>
            <b>{u.username}</b>
            <span className={styles.fullName}>{u.fullName}</span>
          </span>
        </Link>
      ))}
    </Modal>
  );
}
