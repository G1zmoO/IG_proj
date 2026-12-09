import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import { useDispatch } from 'react-redux';
import { login } from '../store/authSlice';
import FormInput from '../components/FormInput/FormInput';
import Button from '../components/Button/Button';
import OrDivider from '../components/OrDivider/OrDivider';
import logo from '../assets/logo.png';
import phones from '../assets/phones.jpg';
import styles from './Auth.module.css';

// Страница входа по макету "Log in"
export default function Login() {
  const dispatch = useDispatch();
  // Управляемые поля: значение хранится в состоянии React, input только показывает его
  const [form, setForm] = useState({ login: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Одна функция на все поля: name поля совпадает с ключом в form
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); // иначе браузер перезагрузит страницу (стандартная отправка формы)
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      // После login() пользователь появится в store, и PublicOnlyRoute
      // сам перенаправит на главную (или туда, куда человек шёл до входа)
      dispatch(login(data.token, data.user));
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  // Кнопка неактивна, пока поля пустые (как в Instagram)
  const canSubmit = form.login.trim() && form.password;

  return (
    <main className={styles.page}>
      <img className={styles.phones} src={phones} alt="ICHGRAM on phones" />

      <div className={styles.column}>
        <section className={styles.card}>
          <img className={styles.logo} src={logo} alt="ICHGRAM" />

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <FormInput
              label="Username, or email"
              name="login"
              value={form.login}
              onChange={handleChange}
              autoComplete="username"
              autoFocus
            />
            <FormInput
              label="Password"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
            />
            <Button className={styles.submit} loading={loading} disabled={!canSubmit}>
              Log in
            </Button>
          </form>

          {error && (
            <p className={styles.formError} role="alert">
              {error}
            </p>
          )}

          <OrDivider />

          <Link to="/reset" className={styles.smallLink}>
            Forgot password?
          </Link>
        </section>

        <p className={styles.switchCard}>
          Don&apos;t have an account?{' '}
          <Link to="/register" className={styles.accentLink}>
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
