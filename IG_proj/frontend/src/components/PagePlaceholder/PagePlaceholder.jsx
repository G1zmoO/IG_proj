import styles from './PagePlaceholder.module.css';

// Временная заглушка для страниц, которые ещё не сделаны
export default function PagePlaceholder({ title, stage }) {
  return (
    <div className={styles.placeholder}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.text}>This page will be built at stage {stage}.</p>
    </div>
  );
}
