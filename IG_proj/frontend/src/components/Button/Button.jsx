import styles from './Button.module.css';

// Синяя кнопка из макета. loading — идёт запрос: кнопка неактивна
// и показывает "...", чтобы форму не отправили дважды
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
