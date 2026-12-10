import { useId, useState } from 'react';
import styles from './FormInput.module.css';

// Поле формы как в макете: серый фон, подпись внутри, ошибка красным под полем.
// У пароля есть Show/Hide, чтобы проверить, что набрано
export default function FormInput({ label, type = 'text', error, ...inputProps }) {
  const id = useId(); // уникальный id, чтобы связать <label> с <input>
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
        {/* Подпись для программ чтения с экрана; на экране её роль играет placeholder */}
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
