import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage, isNotFound } from '../api/axios';
import { useDispatch, useSelector } from 'react-redux';
import { logout, selectUser } from '../store/authSlice';
import {
  clearPosts,
  removePost,
  selectPosts,
  setPosts,
} from '../store/postsSlice';
import Avatar from '../components/Avatar/Avatar';
import PostModal from '../components/PostModal/PostModal';
import UserListModal from '../components/UserListModal/UserListModal';
import { LinkIcon } from '../components/icons/Icons';
import { formatNumber } from '../utils/format';
import NotFound from './NotFound';
import styles from './Profile.module.css';

const BIO_LIMIT = 100; // длинное описание сворачиваем, остальное по кнопке "more"

// "bit.ly/abc" → "https://bit.ly/abc". Всё, что не http(s), тоже получает https://,
// поэтому опасная ссылка вида javascript:... не сработает
const toUrl = (website) => (/^https?:\/\//i.test(website) ? website : `https://${website}`);

// Профиль (макеты My profile и other profile).
// key={id}: при переходе в другой профиль React создаст страницу заново, с чистым состоянием
export default function Profile() {
  const { id } = useParams();
  return <ProfileContent key={id} id={id} />;
}

function ProfileContent({ id }) {
  const user = useSelector(selectUser);
  const dispatch = useDispatch();
  const posts = useSelector(selectPosts);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null); // ошибка загрузки целиком: по ней выбираем, что показать
  const [openId, setOpenId] = useState(null); // открытый пост
  const [list, setList] = useState(null); // открытый список: 'followers' / 'following'
  const [bioOpen, setBioOpen] = useState(false);
  const followPending = useRef(false);
  const isMine = id === user._id;

  useEffect(() => {
    let cancelled = false;
    // Promise.all: оба запроса идут одновременно, а не друг за другом
    Promise.all([api.get(`/users/${id}`), api.get(`/posts/user/${id}`)])
      .then(([userRes, postsRes]) => {
        if (cancelled) return;
        setProfile(userRes.data);
        dispatch(setPosts(postsRes.data));
      })
      .catch((err) => !cancelled && setError(err));
    return () => {
      cancelled = true;
    };
  }, [id, dispatch]);

  // Ушли со страницы — очищаем список постов
  useEffect(() => () => dispatch(clearPosts()), [dispatch]);

  const closePost = useCallback(() => setOpenId(null), []);
  const closeList = useCallback(() => setList(null), []);

  const toggleFollow = async () => {
    if (followPending.current) return;
    followPending.current = true;

    const { isFollowing, followersCount } = profile;
    const change = (fields) => setProfile((p) => ({ ...p, ...fields }));
    // Меняем сразу, а после ответа ставим точное число подписчиков (как с лайками)
    change({ isFollowing: !isFollowing, followersCount: followersCount + (isFollowing ? -1 : 1) });
    try {
      const { data } = isFollowing
        ? await api.delete(`/follows/${id}`)
        : await api.post(`/follows/${id}`);
      change({ isFollowing: data.following, followersCount: data.followersCount });
    } catch {
      change({ isFollowing, followersCount });
    } finally {
      followPending.current = false;
    }
  };

  const handleDelete = (postId) => {
    dispatch(removePost(postId));
    setProfile((p) => ({ ...p, postsCount: p.postsCount - 1 }));
  };

  if (error && isNotFound(error)) return <NotFound />;
  if (error) return <p className={styles.status}>{getErrorMessage(error)}</p>;
  if (!profile) return <p className={styles.status}>Loading...</p>;

  const { bio, website } = profile;
  const isLongBio = bio.length > BIO_LIMIT && !bioOpen;
  const openPost = posts.find((p) => p._id === openId);

  return (
    <div className={styles.profile}>
      <header className={styles.header}>
        <div className={styles.avatar}>
          <Avatar src={profile.avatar} size={160} alt={profile.username} ring />
        </div>

        <div className={styles.info}>
          <div className={styles.top}>
            <h1 className={styles.username}>{profile.username}</h1>
            {isMine ? (
              <>
                <Link to="/profile/edit" className={styles.button}>
                  Edit profile
                </Link>
                {/* На телефоне в меню нет места для Log out — показываем здесь */}
                <button type="button" className={`${styles.button} ${styles.logout}`} onClick={() => dispatch(logout())}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`${styles.button} ${profile.isFollowing ? '' : styles.primary}`}
                  onClick={toggleFollow}
                >
                  {profile.isFollowing ? 'Following' : 'Follow'}
                </button>
                <Link to={`/messages/${id}`} className={styles.button}>
                  Message
                </Link>
              </>
            )}
          </div>

          <div className={styles.stats}>
            <span>
              <b>{formatNumber(profile.postsCount)}</b> {profile.postsCount === 1 ? 'post' : 'posts'}
            </span>
            <button type="button" onClick={() => setList('followers')}>
              <b>{formatNumber(profile.followersCount)}</b>{' '}
              {profile.followersCount === 1 ? 'follower' : 'followers'}
            </button>
            <button type="button" onClick={() => setList('following')}>
              <b>{formatNumber(profile.followingCount)}</b> following
            </button>
          </div>

          {bio && (
            <p className={styles.bio}>
              {isLongBio ? `${bio.slice(0, BIO_LIMIT)}... ` : bio}
              {isLongBio && (
                <button type="button" className={styles.more} onClick={() => setBioOpen(true)}>
                  more
                </button>
              )}
            </p>
          )}

          {website && (
            <a className={styles.website} href={toUrl(website)} target="_blank" rel="noreferrer">
              <LinkIcon />
              {website.replace(/^https?:\/\//i, '')}
            </a>
          )}
        </div>
      </header>

      {posts.length === 0 && <p className={styles.status}>No posts yet.</p>}

      <div className={styles.grid}>
        {posts.map((post) => (
          <button key={post._id} type="button" className={styles.tile} onClick={() => setOpenId(post._id)}>
            <img src={post.image} alt={post.caption || `Photo by ${profile.username}`} />
          </button>
        ))}
      </div>

      {openPost && (
        <PostModal
          // Подписка хранится в profile — так кнопка в шапке и ссылка в окне всегда совпадают
          post={{ ...openPost, author: { ...openPost.author, isFollowing: profile.isFollowing } }}
          onClose={closePost}
          onFollow={toggleFollow}
          onDelete={handleDelete}
        />
      )}

      {list && <UserListModal userId={id} type={list} onClose={closeList} />}
    </div>
  );
}
