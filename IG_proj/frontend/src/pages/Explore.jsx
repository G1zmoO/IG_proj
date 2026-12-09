import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/axios';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearPosts,
  removePost,
  selectPosts,
  setPosts,
  toggleFollow,
} from '../store/postsSlice';
import PostModal from '../components/PostModal/PostModal';
import styles from './Explore.module.css';

// Explore (макет Interest): случайные посты, каждый раз новые
export default function Explore() {
  const dispatch = useDispatch();
  const posts = useSelector(selectPosts);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/posts/explore', { params: { limit: 20 } })
      .then(({ data }) => !cancelled && dispatch(setPosts(data)))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  // Ушли со страницы — очищаем список
  useEffect(() => () => dispatch(clearPosts()), [dispatch]);

  const closeModal = useCallback(() => setOpenId(null), []);
  const openPost = posts.find((p) => p._id === openId);

  if (loading) return <p className={styles.status}>Loading...</p>;
  if (error) return <p className={styles.status}>{error}</p>;
  if (posts.length === 0) return <p className={styles.status}>No posts yet.</p>;

  return (
    <div className={styles.page}>
      <div className={styles.grid}>
        {posts.map((post) => (
          <button key={post._id} type="button" className={styles.tile} onClick={() => setOpenId(post._id)}>
            <img src={post.image} alt={post.caption || `Photo by ${post.author.username}`} />
          </button>
        ))}
      </div>

      {openPost && (
        <PostModal
          post={openPost}
          onClose={closeModal}
          onFollow={(author) => dispatch(toggleFollow(author))}
          onDelete={(postId) => dispatch(removePost(postId))}
        />
      )}
    </div>
  );
}
