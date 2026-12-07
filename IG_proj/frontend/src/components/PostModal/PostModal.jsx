import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../Avatar/Avatar';
import CommentForm from '../CommentForm/CommentForm';
import FollowLink from '../FollowLink/FollowLink';
import Modal from '../Modal/Modal';
import PostActions from '../PostActions/PostActions';
import { timeAgo } from '../../utils/date';
import { likesText } from '../../utils/format';
import styles from './PostModal.module.css';

// Окно поста (макет Other post): слева картинка, справа автор, подпись и комментарии
export default function PostModal({ post, onClose, onLike, onFollow, onUpdate }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const inputRef = useRef(null); // чтобы поставить курсор в поле комментария
  const listRef = useRef(null); // чтобы прокрутить к новому комментарию
  const deleting = useRef(new Set()); // комментарии, которые сейчас удаляются
  const { author } = post;

  // Комментарии грузим, когда окно открыли: в ленте они не нужны
  useEffect(() => {
    let cancelled = false;
    api
      .get(`/comments/post/${post._id}`)
      .then(({ data }) => {
        if (cancelled) return;
        // Если пользователь успел написать комментарий до ответа — не теряем его
        setComments((prev) => {
          const ids = new Set(data.map((c) => c._id));
          return [...data, ...prev.filter((c) => !ids.has(c._id))];
        });
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [post._id]);

  // Возвращает true при успехе — тогда форма очистит поле
  const addComment = async (text) => {
    setError('');
    try {
      const { data } = await api.post(`/comments/post/${post._id}`, { text });
      setComments((prev) => [...prev, data]);
      onUpdate(post._id, (p) => ({ commentsCount: p.commentsCount + 1 }));
      // Ждём, пока React нарисует новый комментарий, и прокручиваем к нему
      requestAnimationFrame(() => {
        if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
      });
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    }
  };

  const deleteComment = async (commentId) => {
    if (deleting.current.has(commentId)) return;
    deleting.current.add(commentId);
    setError('');
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      onUpdate(post._id, (p) => ({ commentsCount: p.commentsCount - 1 }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      deleting.current.delete(commentId);
    }
  };

  // Удалить комментарий может его автор или автор поста (так же проверяет и сервер)
  const canDelete = (comment) => comment.author._id === user._id || author._id === user._id;

  return (
    <Modal onClose={onClose} className={styles.window}>
      <div className={styles.imageBox}>
        <img src={post.image} alt={post.caption || `Photo by ${author.username}`} />
      </div>

      <div className={styles.side}>
        <header className={styles.header}>
          <Link to={`/profile/${author._id}`} className={styles.author}>
            <Avatar src={author.avatar} size={28} alt="" ring />
            <span className={styles.username}>{author.username}</span>
          </Link>
          <FollowLink author={author} onToggle={onFollow} />
        </header>

        <div className={styles.comments} ref={listRef}>
          {post.caption && (
            <TextRow author={author} text={post.caption} date={post.createdAt} />
          )}

          {loading && <p className={styles.muted}>Loading comments...</p>}
          {!loading && !error && comments.length === 0 && (
            <p className={styles.muted}>No comments yet.</p>
          )}

          {comments
            .filter((comment) => comment.author)
            .map((comment) => (
              <TextRow
                key={comment._id}
                author={comment.author}
                text={comment.text}
                date={comment.createdAt}
                onDelete={canDelete(comment) ? () => deleteComment(comment._id) : null}
              />
            ))}
        </div>

        <div className={styles.bottom}>
          <PostActions
            isLiked={post.isLiked}
            onLike={() => onLike(post)}
            onComment={() => inputRef.current.focus()}
          />
          <p className={styles.likes}>{likesText(post.likesCount)}</p>
          <p className={styles.date}>{timeAgo(post.createdAt)}</p>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </div>

        <CommentForm inputRef={inputRef} onSubmit={addComment} />
      </div>
    </Modal>
  );
}

// Строка "аватар + имя + текст + время": и подпись автора, и комментарии выглядят одинаково
function TextRow({ author, text, date, onDelete }) {
  return (
    <div className={styles.row}>
      <Link to={`/profile/${author._id}`}>
        <Avatar src={author.avatar} size={28} alt={author.username} />
      </Link>
      <div className={styles.rowBody}>
        <p className={styles.text}>
          <Link to={`/profile/${author._id}`} className={styles.username}>
            {author.username}
          </Link>{' '}
          {text}
        </p>
        <p className={styles.date}>
          {timeAgo(date)}
          {onDelete && (
            <button type="button" className={styles.delete} onClick={onDelete}>
              Delete
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
