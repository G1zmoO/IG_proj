import { CommentIcon, HeartIcon } from '../icons/Icons';
import styles from './PostActions.module.css';

// Сердечко и "комментировать" под постом: в ленте и в окне поста
export default function PostActions({ isLiked, onLike, onComment }) {
  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={isLiked ? styles.liked : ''}
        onClick={onLike}
        aria-label={isLiked ? 'Unlike' : 'Like'}
        aria-pressed={isLiked}
      >
        <HeartIcon active={isLiked} />
      </button>
      <button type="button" onClick={onComment} aria-label="Comment">
        <CommentIcon />
      </button>
    </div>
  );
}
