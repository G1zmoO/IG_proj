import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import { useDispatch } from 'react-redux';
import { login } from '../store/authSlice';
import FormInput from '../components/FormInput/FormInput';
import Button from '../components/Button/Button';
import logo from '../assets/logo.png';
import {
  validateEmail,
  validateFullName,
  validateUsername,
  validatePassword,
  fieldFromServerMessage,
} from '../utils/validation';
import styles from './Auth.module.css';

const EMPTY = { email: '', fullName: '', username: '', password: '' };

// Какой функцией проверять каждое поле
const VALIDATORS = {
  email: validateEmail,
  fullName: validateFullName,
  username: validateUsername,
  password: validatePassword,
};

// Страница регистрации (макеты "Sign up" и "Sign up - error")
export default function Register() {
  const dispatch = useDispatch();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({}); // например { username: 'This username is already taken.' }
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    // Начал исправлять поле — убираем его ошибку и общую ошибку формы
    setErrors({ ...errors, [name]: '', form: '' });
  };

  // Проверяем поле, когда из него ушли (onBlur), — пока человек печатает, не мешаем
  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (value) setErrors({ ...errors, [name]: VALIDATORS[name](value) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. Проверяем все поля здесь, на клиенте
    const newErrors = {};
    for (const [field, validate] of Object.entries(VALIDATORS)) {
      const message = validate(form[field]);
      if (message) newErrors[field] = message;
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // 2. Отправляем на сервер
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        ...form,
        email: form.email.trim(),
        fullName: form.fullName.trim(),
        username: form.username.trim(),
      });
      // Сервер сразу даёт токен — человек залогинен и попадает на главную
      dispatch(login(data.token, data.user));
    } catch (err) {
      // 3. Ошибку сервера ("This username is already taken.") показываем под нужным полем
      const message = getErrorMessage(err);
      setErrors({ [fieldFromServerMessage(message)]: message });
      setLoading(false);
    }
  };

  // Общие props для полей, чтобы не повторять их 4 раза
  const fieldProps = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: handleChange,
    onBlur: handleBlur,
  });

  return (
    <main className={styles.page}>
      <div className={styles.column}>
        <section className={styles.card}>
          <img className={styles.logo} src={logo} alt="ICHGRAM" />
          <p className={styles.subtitle}>Sign up to see photos and videos from your friends.</p>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <FormInput label="Email" type="email" autoComplete="email" autoFocus {...fieldProps('email')} />
            <FormInput label="Full Name" autoComplete="name" {...fieldProps('fullName')} />
            <FormInput label="Username" autoComplete="username" {...fieldProps('username')} />
            <FormInput
              label="Password"
              type="password"
              autoComplete="new-password"
              {...fieldProps('password')}
            />

            <p className={styles.note}>
              People who use our service may have uploaded your contact information to ICHgram.{' '}
              <span className={styles.noteLink}>Learn More</span>
            </p>
            <p className={styles.note}>
              By signing up, you agree to our <span className={styles.noteLink}>Terms</span>,{' '}
              <span className={styles.noteLink}>Privacy Policy</span> and{' '}
              <span className={styles.noteLink}>Cookies Policy</span>.
            </p>

            <Button className={styles.submit} loading={loading}>
              Sign up
            </Button>
          </form>

          {errors.form && (
            <p className={styles.formError} role="alert">
              {errors.form}
            </p>
          )}
        </section>

        <p className={styles.switchCard}>
          Have an account?{' '}
          <Link to="/login" className={styles.accentLink}>
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
