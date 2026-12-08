import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import Modal from '../Modal/Modal';
import UserRow from '../UserRow/UserRow';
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
        <UserRow key={u._id} user={u} onClick={onClose} />
      ))}
    </Modal>
  );
}
