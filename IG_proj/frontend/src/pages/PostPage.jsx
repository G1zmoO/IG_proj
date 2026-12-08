import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage, isNotFound } from '../api/axios';
import usePosts from '../hooks/usePosts';
import PostView from '../components/PostView/PostView';
import NotFound from './NotFound';
import styles from './PostPage.module.css';

// Отдельная страница поста: сюда ведут "Go to post" и скопированная ссылка.
// key={id}: для другого поста React создаст страницу заново, с чистым состоянием
export default function PostPage() {
  const { id } = useParams();
  return <PostPageContent key={id} id={id} />;
}

function PostPageContent({ id }) {
  const navigate = useNavigate();
  const { posts, setPosts, updatePost, toggleLike, toggleFollow } = usePosts();
  const [error, setError] = useState(null); // ошибка загрузки целиком: по ней выбираем, что показать
  const post = posts[0]; // в списке всего один пост

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/posts/${id}`)
      .then(({ data }) => !cancelled && setPosts([data]))
      .catch((err) => !cancelled && setError(err));
    return () => {
      cancelled = true;
    };
  }, [id, setPosts]);

  if (error && isNotFound(error)) return <NotFound />;
  if (error) return <p className={styles.status}>{getErrorMessage(error)}</p>;
  if (!post) return <p className={styles.status}>Loading...</p>;

  return (
    <div className={styles.page}>
      <div className={styles.box}>
        <PostView
          post={post}
          onLike={toggleLike}
          onFollow={toggleFollow}
          onUpdate={updatePost}
          onDelete={() => navigate(`/profile/${post.author._id}`, { replace: true })}
        />
      </div>
    </div>
  );
}
