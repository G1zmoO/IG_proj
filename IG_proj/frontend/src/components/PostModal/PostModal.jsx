import Modal from '../Modal/Modal';
import PostView from '../PostView/PostView';
import styles from './PostModal.module.css';

// Пост в модальном окне. Все props поста просто передаём дальше в PostView
export default function PostModal({ onClose, ...postProps }) {
  return (
    <Modal onClose={onClose} className={styles.window}>
      <PostView onClose={onClose} {...postProps} />
    </Modal>
  );
}
