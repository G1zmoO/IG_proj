import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import Modal from '../Modal/Modal';
import styles from './PostMenu.module.css';

// Меню своего поста (макет Edit post). Перед удалением спрашиваем подтверждение
export default function PostMenu({ post, inModal, onEdit, onDeleted, onClose }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const deletePost = async () => {
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/posts/${post._id}`);
      onDeleted(post._id);
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/post/${post._id}`);
      setCopied(true);
    } catch {
      setError('Could not copy the link');
    }
  };

  return (
    <Modal onClose={onClose} className={styles.window}>
      {confirming ? (
        <>
          <p className={styles.question}>Delete this post? This cannot be undone.</p>
          <button type="button" className={styles.danger} onClick={deletePost} disabled={deleting}>
            {deleting ? '...' : 'Delete'}
          </button>
        </>
      ) : (
        <>
          <button type="button" className={styles.danger} onClick={() => setConfirming(true)}>
            Delete
          </button>
          <button type="button" className={styles.item} onClick={onEdit}>
            Edit
          </button>
          {inModal && (
            <Link to={`/post/${post._id}`} className={styles.item}>
              Go to post
            </Link>
          )}
          <button type="button" className={styles.item} onClick={copyLink}>
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </>
      )}
      {error && (
        <p className={styles.question} role="alert">
          {error}
        </p>
      )}
      <button type="button" className={styles.item} onClick={onClose}>
        Cancel
      </button>
    </Modal>
  );
}
