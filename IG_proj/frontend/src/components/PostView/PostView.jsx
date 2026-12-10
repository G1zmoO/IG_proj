import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import { useDispatch, useSelector } from 'react-redux';
import { changeCommentsCount, toggleLike, updatePost } from '../../store/postsSlice';
import { selectUser } from '../../store/authSlice';
import Avatar from '../Avatar/Avatar';
import CommentForm from '../CommentForm/CommentForm';
import FollowLink from '../FollowLink/FollowLink';
import PostForm from '../PostForm/PostForm';
import PostMenu from '../PostMenu/PostMenu';
import { HeartIcon, MoreIcon } from '../icons/Icons';
import PostActions from '../PostActions/PostActions';
import { timeAgo } from '../../utils/date';
import { formatNumber, likesText } from '../../utils/format';
import styles from './PostView.module.css';

// Пост целиком (макеты My post и Other post): слева картинка, справа автор, подпись и комментарии.
// Показывается и в окне (PostModal), и на отдельной странице /post/:id (PostPage).
// onClose есть только в окне
export default function PostView({ post, onClose, onFollow, onDelete }) {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null); // что открыто поверх поста: null / 'menu' / 'edit'
  const inputRef = useRef(null); // чтобы поставить курсор в поле комментария
  const listRef = useRef(null); // чтобы прокрутить к новому комментарию
  const deleting = useRef(new Set()); // комментарии, которые сейчас удаляются
  const liking = useRef(new Set()); // комментарии, лайк которых сейчас отправляется
  const { author } = post;
  const isMine = author._id === user._id;
  const closeDialog = useCallback(() => setDialog(null), []);

  // Комментарии грузим, только когда открыли пост: в ленте они не нужны
  useEffect(() => {
    let cancelled = false;
    api
      .get(`/comments/post/${post._id}`)
      .then(({ data }) => {
        if (cancelled) return;
        // Если человек успел написать комментарий до ответа — не теряем его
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

  // Возвращает true, если всё получилось, — тогда форма очистит поле
  const addComment = async (text) => {
    setError('');
    try {
      const { data } = await api.post(`/comments/post/${post._id}`, { text });
      setComments((prev) => [...prev, data]);
      dispatch(changeCommentsCount({ postId: post._id, delta: 1 }));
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
      dispatch(changeCommentsCount({ postId: post._id, delta: -1 }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      deleting.current.delete(commentId);
    }
  };

  // Лайк комментария: сердечко меняется сразу, при ошибке возвращаем как было (как у постов)
  const likeComment = async (comment) => {
    if (liking.current.has(comment._id)) return;
    liking.current.add(comment._id);

    const change = (isLiked, likesCount) =>
      setComments((prev) =>
        prev.map((c) => (c._id === comment._id ? { ...c, isLiked, likesCount } : c))
      );

    change(!comment.isLiked, comment.likesCount + (comment.isLiked ? -1 : 1));
    try {
      const { data } = await api.post(`/likes/comment/${comment._id}`);
      change(data.liked, data.likesCount);
    } catch {
      change(comment.isLiked, comment.likesCount);
    } finally {
      liking.current.delete(comment._id);
    }
  };

  // Удалить комментарий может его автор или автор поста (сервер проверяет так же)
  const canDelete = (comment) => comment.author._id === user._id || isMine;

  return (
    <div className={styles.view}>
      <div className={styles.imageBox}>
        <img src={post.image} alt={post.caption || `Photo by ${author.username}`} />
      </div>

      <div className={styles.side}>
        <header className={styles.header}>
          <Link to={`/profile/${author._id}`} className={styles.author} onClick={onClose}>
            <Avatar src={author.avatar} size={28} alt="" ring />
            <span className={styles.username}>{author.username}</span>
          </Link>
          <FollowLink author={author} onToggle={onFollow} />
          {isMine && (
            <button
              type="button"
              className={styles.more}
              aria-label="Post options"
              onClick={() => setDialog('menu')}
            >
              <MoreIcon />
            </button>
          )}
        </header>

        <div className={styles.comments} ref={listRef}>
          {post.caption && (
            <TextRow author={author} text={post.caption} date={post.createdAt} onNavigate={onClose} />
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
                isLiked={comment.isLiked}
                likesCount={comment.likesCount}
                onLike={() => likeComment(comment)}
                onNavigate={onClose}
                onDelete={canDelete(comment) ? () => deleteComment(comment._id) : null}
              />
            ))}
        </div>

        <div className={styles.bottom}>
          <PostActions
            isLiked={post.isLiked}
            onLike={() => dispatch(toggleLike(post))}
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

      {dialog === 'menu' && (
        <PostMenu
          post={post}
          inModal={Boolean(onClose)}
          onEdit={() => setDialog('edit')}
          onDeleted={onDelete}
          onClose={closeDialog}
        />
      )}

      {dialog === 'edit' && (
        <PostForm
          post={post}
          onClose={closeDialog}
          onSaved={(saved) => {
            dispatch(updatePost({ postId: post._id, changes: { caption: saved.caption, image: saved.image } }));
            closeDialog();
          }}
        />
      )}
    </div>
  );
}

// Строка "аватар + имя + текст + время": подпись поста и комментарии выглядят одинаково.
// onLike есть только у комментариев — сердечко справа
function TextRow({ author, text, date, isLiked, likesCount, onLike, onDelete, onNavigate }) {
  return (
    <div className={styles.row}>
      <Link to={`/profile/${author._id}`} onClick={onNavigate}>
        <Avatar src={author.avatar} size={28} alt={author.username} />
      </Link>
      <div className={styles.rowBody}>
        <p className={styles.text}>
          <Link to={`/profile/${author._id}`} className={styles.username} onClick={onNavigate}>
            {author.username}
          </Link>{' '}
          {text}
        </p>
        <p className={styles.date}>
          {timeAgo(date)}
          {likesCount > 0 && (
            <span className={styles.commentLikes}>Likes: {formatNumber(likesCount)}</span>
          )}
          {onDelete && (
            <button type="button" className={styles.delete} onClick={onDelete}>
              Delete
            </button>
          )}
        </p>
      </div>
      {onLike && (
        <button
          type="button"
          className={`${styles.heart} ${isLiked ? styles.heartLiked : ''}`}
          onClick={onLike}
          aria-label={isLiked ? 'Unlike comment' : 'Like comment'}
          aria-pressed={isLiked}
        >
          <HeartIcon active={isLiked} />
        </button>
      )}
    </div>
  );
}
