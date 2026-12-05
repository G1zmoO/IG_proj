import { useId, useState } from 'react';
import styles from './FormInput.module.css';

// Поле формы в стиле макета: серый фон, подпись внутри поля, ошибка красным под полем.
// Для пароля — кнопка Show/Hide, чтобы проверить, что набрано
export default function FormInput({ label, type = 'text', error, ...inputProps }) {
  const id = useId(); // уникальный id, чтобы связать <label> с <input> (доступность)
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className={styles.field}>
      <div className={`${styles.box} ${error ? styles.invalid : ''}`}>
        <input
          id={id}
          className={styles.input}
          type={isPassword && showPassword ? 'text' : type}
          placeholder={label}
          aria-invalid={Boolean(error)}
          {...inputProps}
        />
        {/* Подпись для экранных дикторов; на экране роль подписи играет placeholder */}
        <label htmlFor={id} className={styles.srOnly}>
          {label}
        </label>
        {isPassword && inputProps.value && (
          <button type="button" className={styles.toggle} onClick={() => setShowPassword((v) => !v)}>
            {showPassword ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
