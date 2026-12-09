import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import { useSelector } from 'react-redux';
import { selectUser } from '../../store/authSlice';
import { CloseIcon } from '../icons/Icons';
import UserRow from '../UserRow/UserRow';
import styles from './SearchPanel.module.css';

const DELAY = 300; // сколько ждать после последней буквы, мс
const MAX_RECENT = 5;

// Прочитать недавние поиски из localStorage. try — на случай испорченных данных
const readRecent = (key) => {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

// Поиск пользователей (макет Main-search)
export default function SearchPanel({ onClose }) {
  const user = useSelector(selectUser);
  const recentKey = `ichgram_recent_${user._id}`; // у каждого аккаунта свой список
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null); // null — ещё не искали
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');
  const text = query.trim();

  // Debounce: запрос уходит, только когда перестали печатать на 300 мс.
  // Каждая новая буква отменяет прошлый таймер (функция очистки)
  useEffect(() => {
    if (!text) return;
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/users/search', { params: { q: text } });
        if (cancelled) return; // текст уже изменился, этот ответ устарел
        setResults(data);
        setError('');
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      }
    }, DELAY);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text]);

  // Недавние: в localStorage лежат только id, а имена и аватары берём свежие с сервера
  useEffect(() => {
    let cancelled = false;
    // allSettled, а не all: если одного пользователя уже нет, остальные всё равно покажем
    Promise.allSettled(readRecent(recentKey).map((id) => api.get(`/users/${id}`))).then((answers) => {
      if (cancelled) return;
      setRecent(answers.filter((a) => a.status === 'fulfilled').map((a) => a.value.data));
    });
    return () => {
      cancelled = true;
    };
  }, [recentKey]);

  const handleChange = (value) => {
    setQuery(value);
    setError('');
    if (!value.trim()) setResults(null);
  };

  // Открыли профиль — ставим его первым в недавних
  const handleSelect = (id) => {
    const ids = [id, ...readRecent(recentKey).filter((x) => x !== id)].slice(0, MAX_RECENT);
    localStorage.setItem(recentKey, JSON.stringify(ids));
    onClose();
  };

  const clearRecent = () => {
    localStorage.removeItem(recentKey);
    setRecent([]);
  };

  return (
    <>
      <div className={styles.box}>
        <input
          className={styles.input}
          placeholder="Search"
          aria-label="Search users"
          autoFocus
          value={query}
          onChange={(e) => handleChange(e.target.value)}
        />
        {query && (
          <button type="button" className={styles.clear} onClick={() => handleChange('')} aria-label="Clear">
            <CloseIcon />
          </button>
        )}
      </div>

      {error && <p className={styles.status}>{error}</p>}

      {text && !error && (
        <>
          {!results && <p className={styles.status}>Searching...</p>}
          {results?.length === 0 && <p className={styles.status}>No results found.</p>}
          <div className={styles.list}>
            {results?.map((u) => (
              <UserRow key={u._id} user={u} onClick={() => handleSelect(u._id)} />
            ))}
          </div>
        </>
      )}

      {!text && (
        <>
          <div className={styles.heading}>
            <h3>Recent</h3>
            {recent.length > 0 && (
              <button type="button" className={styles.clearAll} onClick={clearRecent}>
                Clear all
              </button>
            )}
          </div>
          {recent.length === 0 && <p className={styles.status}>No recent searches.</p>}
          <div className={styles.list}>
            {recent.map((u) => (
              <UserRow key={u._id} user={u} onClick={() => handleSelect(u._id)} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
