import { useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import { useDispatch } from 'react-redux';
import { login } from '../store/authSlice';
import FormInput from '../components/FormInput/FormInput';
import Button from '../components/Button/Button';
import { validatePassword } from '../utils/validation';
import ResetLayout from '../components/ResetLayout/ResetLayout';
import styles from './Auth.module.css';

// Шаг 2 сброса пароля: страница по ссылке /reset/:token — задать новый пароль.
// В макете её нет, оформлена так же, как "Reset"
export default function NewPassword() {
  const { token } = useParams(); // токен из адреса ссылки
  const dispatch = useDispatch();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const passwordError = validatePassword(form.password);
    if (passwordError) return setErrors({ password: passwordError });
    if (form.password !== form.confirm) return setErrors({ confirm: 'Passwords do not match' });

    setLoading(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password: form.password });
      dispatch(login(data.token, data.user)); // сервер сразу входит под новым паролем
    } catch (err) {
      setErrors({ form: getErrorMessage(err) });
      setLoading(false);
    }
  };

  return (
    <ResetLayout>
      <h1 className={styles.resetTitle}>Create a new password</h1>
      <p className={styles.resetText}>Your new password must be at least 6 characters long.</p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <FormInput
          label="New password"
          type="password"
          name="password"
          value={form.password}
          error={errors.password}
          onChange={handleChange}
          autoComplete="new-password"
          autoFocus
        />
        <FormInput
          label="Confirm new password"
          type="password"
          name="confirm"
          value={form.confirm}
          error={errors.confirm}
          onChange={handleChange}
          autoComplete="new-password"
        />
        <Button className={styles.submit} loading={loading} disabled={!form.password || !form.confirm}>
          Reset password
        </Button>
      </form>

      {errors.form && (
        <p className={styles.formError} role="alert">
          {errors.form}
        </p>
      )}
    </ResetLayout>
  );
}
