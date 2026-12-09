import { useCallback, useEffect, useRef, useState } from 'react';
import api, { getErrorMessage } from '../api/axios';
import { useDispatch, useSelector } from 'react-redux';
import {
  appendPosts,
  clearPosts,
  removePost,
  selectPosts,
  toggleFollow,
  toggleLike,
} from '../store/postsSlice';
import PostCard from '../components/PostCard/PostCard';
import PostModal from '../components/PostModal/PostModal';
import styles from './Home.module.css';

const PAGE_SIZE = 6;

// Лента (макет Main): посты в две колонки, следующие подгружаются при прокрутке
export default function Home() {
  const dispatch = useDispatch();
  const posts = useSelector(selectPosts); // посты берём из Redux store
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0); // растёт при нажатии Try again
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState('');
  // Храним только id открытого поста, а сам пост берём из списка —
  // тогда лайк в окне сразу виден и в ленте, и наоборот
  const [openId, setOpenId] = useState(null);
  const sentinelRef = useRef(null);

  // Загрузка страницы ленты: при первом показе и каждый раз, когда изменился page
  useEffect(() => {
    let cancelled = false; // ушли со страницы до ответа сервера — ответ не нужен

    api
      .get('/posts', { params: { page, limit: PAGE_SIZE } })
      .then(({ data }) => {
        if (cancelled) return;
        dispatch(appendPosts(data.posts));
        setHasMore(page < data.totalPages);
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
  }, [page, attempt, dispatch]);

  // Ушли со страницы — очищаем список, чтобы следующая страница не увидела чужие посты
  useEffect(() => () => dispatch(clearPosts()), [dispatch]);

  // Бесконечная прокрутка: внизу ленты стоит невидимый блок-"маячок".
  // Когда он приближается к экрану, браузер сообщает об этом, и мы просим следующую страницу
  useEffect(() => {
    if (loading || !hasMore || error) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setLoading(true);
        setPage((p) => p + 1);
      },
      { rootMargin: '400px' } // начинаем грузить заранее, за 400px до конца
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [loading, hasMore, error]);

  const retry = () => {
    setError('');
    setLoading(true);
    setAttempt((a) => a + 1);
  };

  const closeModal = useCallback(() => setOpenId(null), []);
  const like = (post) => dispatch(toggleLike(post));
  const follow = (author) => dispatch(toggleFollow(author));
  const openPost = posts.find((p) => p._id === openId);

  return (
    <div className={styles.feed}>
      <div className={styles.grid}>
        {posts.map((post) => (
          <PostCard
            key={post._id}
            post={post}
            onOpen={setOpenId}
            onLike={like}
            onFollow={follow}
          />
        ))}
      </div>

      <div ref={sentinelRef} />

      {loading && <p className={styles.status}>Loading...</p>}

      {error && (
        <div className={styles.status} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.retry} onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && !hasMore && (
        <div className={styles.end}>
          <svg viewBox="0 0 80 80" className={styles.check} aria-hidden="true">
            <defs>
              <linearGradient id="feedEnd" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fd5" />
                <stop offset="0.5" stopColor="#ff3e7f" />
                <stop offset="1" stopColor="#7a3cff" />
              </linearGradient>
            </defs>
            <g fill="none" stroke="url(#feedEnd)" strokeWidth="2">
              <circle cx="40" cy="40" r="38" />
              <path d="M20 41l13 13 27-28" />
            </g>
          </svg>
          <p className={styles.endTitle}>
            {posts.length > 0 ? "You've seen all the updates" : 'No posts yet'}
          </p>
          <p className={styles.endText}>
            {posts.length > 0 ? 'You have viewed all new publications' : 'Be the first to share a photo'}
          </p>
        </div>
      )}

      {openPost && (
        <PostModal
          post={openPost}
          onClose={closeModal}
          onFollow={follow}
          onDelete={(postId) => dispatch(removePost(postId))}
        />
      )}
    </div>
  );
}
