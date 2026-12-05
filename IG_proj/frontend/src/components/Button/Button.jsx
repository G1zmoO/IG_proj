import styles from './Button.module.css';

// Синяя кнопка из макета. loading — пока идёт запрос: кнопка неактивна
// и показывает "...", чтобы форму нельзя было отправить дважды
export default function Button({ children, loading = false, disabled, className = '', ...props }) {
  return (
    <button
      type="submit"
      className={`${styles.button} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? '...' : children}
    </button>
  );
}
