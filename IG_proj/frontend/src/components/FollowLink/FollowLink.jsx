import { useSelector } from 'react-redux';
import { selectUser } from '../../store/authSlice';
import styles from './FollowLink.module.css';

// "• follow" рядом с именем автора. На своих постах не показывается
export default function FollowLink({ author, onToggle }) {
  const user = useSelector(selectUser);
  if (author._id === user._id) return null;

  return (
    <>
      <span className={styles.dot}>•</span>
      <button
        type="button"
        className={`${styles.link} ${author.isFollowing ? styles.following : ''}`}
        onClick={() => onToggle(author)}
      >
        {author.isFollowing ? 'following' : 'follow'}
      </button>
    </>
  );
}
