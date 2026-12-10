import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import FormInput from '../components/FormInput/FormInput';
import Button from '../components/Button/Button';
import OrDivider from '../components/OrDivider/OrDivider';
import ResetLayout from '../components/ResetLayout/ResetLayout';
import styles from './Auth.module.css';

// Шаг 1 сброса пароля (макет "Reset"): ввести email или username и получить ссылку
export default function ResetPassword() {
  const [login, setLogin] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { login: login.trim() });
      setMessage(data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResetLayout>
      <h1 className={styles.resetTitle}>Trouble logging in?</h1>
      <p className={styles.resetText}>
        Enter your email or username and we&apos;ll send you a link to get back into your account.
      </p>

      {message ? (
        // После отправки вместо формы показываем ответ сервера
        <p className={styles.success} role="status">
          {message}
        </p>
      ) : (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <FormInput
            label="Email or Username"
            name="login"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            autoComplete="username"
            autoFocus
          />
          <Button className={styles.submit} loading={loading} disabled={!login.trim()}>
            Reset your password
          </Button>
        </form>
      )}

      {error && (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      )}

      <OrDivider />

      <Link to="/register" className={styles.boldLink}>
        Create new account
      </Link>
    </ResetLayout>
  );
}
