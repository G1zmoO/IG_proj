import styles from './Avatar.module.css';

// Круглая аватарка. Если у пользователя нет своей картинки — серый силуэт.
// ring — цветное кольцо вокруг, как у авторов постов в макете.
// Переиспользуется везде: меню, посты, комментарии, уведомления, чат
export default function Avatar({ src, size = 24, alt = '', ring = false }) {
  const style = { width: size, height: size };

  const picture = src ? (
    <img className={styles.avatar} src={src} alt={alt} style={style} />
  ) : (
    <svg className={styles.avatar} style={style} viewBox="0 0 40 40" aria-label={alt} role="img">
      <rect width="40" height="40" fill="#efefef" />
      <circle cx="20" cy="16" r="7" fill="#c7c7c7" />
      <path d="M6 37c1.5-7.5 7-11 14-11s12.5 3.5 14 11z" fill="#c7c7c7" />
    </svg>
  );

  return ring ? <span className={styles.ring}>{picture}</span> : picture;
}
