import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../Avatar/Avatar';
import FollowLink from '../FollowLink/FollowLink';
import PostActions from '../PostActions/PostActions';
import { timeAgo } from '../../utils/date';
import { formatNumber, likesText } from '../../utils/format';
import styles from './PostCard.module.css';

const CAPTION_LIMIT = 100; // длинную подпись сворачиваем, остальное по кнопке "more"

// Пост в ленте (макет Main)
export default function PostCard({ post, onOpen, onLike, onFollow }) {
  const [expanded, setExpanded] = useState(false);
  const { author, caption } = post;
  const isLong = caption.length > CAPTION_LIMIT && !expanded;

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <Link to={`/profile/${author._id}`} className={styles.author}>
          <Avatar src={author.avatar} size={32} alt={author.username} ring />
          <span className={styles.username}>{author.username}</span>
        </Link>
        <span className={styles.secondary}>• {timeAgo(post.createdAt)}</span>
        <FollowLink author={author} onToggle={onFollow} />
      </header>

      <button type="button" className={styles.imageButton} onClick={() => onOpen(post._id)}>
        <img
          className={styles.image}
          src={post.image}
          alt={caption || `Photo by ${author.username}`}
        />
      </button>

      <PostActions isLiked={post.isLiked} onLike={() => onLike(post)} onComment={() => onOpen(post._id)} />
      <p className={styles.likes}>{likesText(post.likesCount)}</p>

      {caption && (
        <p className={styles.caption}>
          <Link to={`/profile/${author._id}`} className={styles.username}>
            {author.username}
          </Link>{' '}
          {isLong ? `${caption.slice(0, CAPTION_LIMIT)}... ` : caption}
          {isLong && (
            <button type="button" className={styles.secondary} onClick={() => setExpanded(true)}>
              more
            </button>
          )}
        </p>
      )}

      {post.commentsCount > 0 && (
        <button type="button" className={styles.secondary} onClick={() => onOpen(post._id)}>
          View all comments ({formatNumber(post.commentsCount)})
        </button>
      )}
    </article>
  );
}
