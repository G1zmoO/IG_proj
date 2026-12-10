import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import { useDispatch, useSelector } from 'react-redux';
import { selectUser, userUpdated } from '../store/authSlice';
import useImageFile from '../hooks/useImageFile';
import { IMAGE_ACCEPT } from '../utils/image';
import { fieldFromServerMessage, validateUsername } from '../utils/validation';
import Avatar from '../components/Avatar/Avatar';
import Button from '../components/Button/Button';
import styles from './EditProfile.module.css';

const BIO_MAX = 150;

// Редактирование профиля (макет Edit Profile)
export default function EditProfile() {
  const user = useSelector(selectUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { file, preview, fileError, chooseFile } = useImageFile();
  const [form, setForm] = useState({
    username: user.username,
    website: user.website || '',
    bio: user.bio || '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Одна функция на все поля: имя поля берём из атрибута name
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '', form: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const usernameError = validateUsername(form.username);
    setErrors({ username: usernameError });
    if (usernameError || saving) return;

    const data = new FormData();
    data.append('username', form.username);
    data.append('website', form.website);
    data.append('bio', form.bio);
    if (file) data.append('avatar', file);

    setSaving(true);
    try {
      const res = await api.put('/users/me', data);
      dispatch(userUpdated(res.data)); // меню и все страницы сразу увидят новое имя и аватарку
      navigate(`/profile/${user._id}`);
    } catch (err) {
      const message = getErrorMessage(err);
      const field = fieldFromServerMessage(message) === 'username' ? 'username' : 'form';
      setErrors({ [field]: message });
      setSaving(false);
    }
  };

  const formError = fileError || errors.form;

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <h1 className={styles.title}>Edit profile</h1>

      <div className={styles.card}>
        <Avatar src={preview || user.avatar} size={56} alt="" />
        <div className={styles.cardText}>
          <b>{user.username}</b>
          <p>{user.bio}</p>
        </div>
        <label className={styles.photo}>
          New photo
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            onChange={(e) => {
              chooseFile(e.target.files[0]);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      <label className={styles.label} htmlFor="username">
        Username
      </label>
      <input
        id="username"
        name="username"
        className={styles.input}
        maxLength={30}
        value={form.username}
        onChange={handleChange}
        aria-invalid={Boolean(errors.username)}
      />
      {errors.username && <p className={styles.error}>{errors.username}</p>}

      <label className={styles.label} htmlFor="website">
        Website
      </label>
      <input
        id="website"
        name="website"
        className={`${styles.input} ${styles.website}`}
        maxLength={100}
        value={form.website}
        onChange={handleChange}
      />

      <label className={styles.label} htmlFor="bio">
        About
      </label>
      <div className={styles.about}>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          maxLength={BIO_MAX}
          value={form.bio}
          onChange={handleChange}
        />
        <span className={styles.counter}>
          {form.bio.length} / {BIO_MAX}
        </span>
      </div>

      {formError && (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      )}

      <div className={styles.save}>
        <Button loading={saving}>Save</Button>
      </div>
    </form>
  );
}
