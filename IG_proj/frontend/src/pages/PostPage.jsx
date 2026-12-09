import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage, isNotFound } from '../api/axios';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearPosts,
  selectPosts,
  setPosts,
  toggleFollow,
} from '../store/postsSlice';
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
  const dispatch = useDispatch();
  const posts = useSelector(selectPosts);
  const [error, setError] = useState(null); // ошибка загрузки целиком: по ней выбираем, что показать
  const post = posts.find((p) => p._id === id); // в списке всего один пост

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/posts/${id}`)
      .then(({ data }) => !cancelled && dispatch(setPosts([data])))
      .catch((err) => !cancelled && setError(err));
    return () => {
      cancelled = true;
    };
  }, [id, dispatch]);

  useEffect(() => () => dispatch(clearPosts()), [dispatch]);

  if (error && isNotFound(error)) return <NotFound />;
  if (error) return <p className={styles.status}>{getErrorMessage(error)}</p>;
  if (!post) return <p className={styles.status}>Loading...</p>;

  return (
    <div className={styles.page}>
      <div className={styles.box}>
        <PostView
          post={post}
          onFollow={(author) => dispatch(toggleFollow(author))}
          onDelete={() => navigate(`/profile/${post.author._id}`, { replace: true })}
        />
      </div>
    </div>
  );
}
