import styles from './OrDivider.module.css';

// Разделитель "——— OR ———" на страницах входа и сброса пароля
export default function OrDivider() {
  return (
    <div className={styles.divider}>
      <span className={styles.text}>OR</span>
    </div>
  );
}
