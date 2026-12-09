import { useRef, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import { useSelector } from 'react-redux';
import { selectUser } from '../../store/authSlice';
import useImageFile from '../../hooks/useImageFile';
import { IMAGE_ACCEPT } from '../../utils/image';
import Avatar from '../Avatar/Avatar';
import EmojiPicker from '../EmojiPicker/EmojiPicker';
import Modal from '../Modal/Modal';
import { UploadIcon } from '../icons/Icons';
import styles from './PostForm.module.css';

const CAPTION_MAX = 2200;

// Окно "Create new post" (макет Add post). Если передан post — это редактирование.
// onSaved(post) вызывается, когда сервер сохранил пост
export default function PostForm({ post, onClose, onSaved }) {
  const user = useSelector(selectUser);
  const { file, preview, fileError, chooseFile } = useImageFile();
  const [caption, setCaption] = useState(post?.caption || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const captionRef = useRef(null);

  const image = preview || post?.image; // новая картинка или та, что уже у поста
  const message = fileError || error;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !image) return;
    setSaving(true);
    setError('');

    // Файл нельзя отправить в JSON — используем FormData (multipart/form-data)
    const data = new FormData();
    data.append('caption', caption.trim());
    if (file) data.append('image', file);

    try {
      const res = post ? await api.put(`/posts/${post._id}`, data) : await api.post('/posts', data);
      onSaved(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  const addEmoji = (emoji) => {
    setCaption((c) => (c + emoji).slice(0, CAPTION_MAX));
    captionRef.current.focus();
  };

  return (
    <Modal onClose={onClose} className={styles.window}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <header className={styles.header}>
          <h2 className={styles.title}>{post ? 'Edit post' : 'Create new post'}</h2>
          <button type="submit" className={styles.share} disabled={!image || saving}>
            {saving ? '...' : post ? 'Save' : 'Share'}
          </button>
        </header>

        {/* label вокруг input: клик по любой части области открывает выбор файла.
            Ещё картинку можно перетащить сюда мышью */}
        <label
          className={styles.drop}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            chooseFile(e.dataTransfer.files[0]);
          }}
        >
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            className={styles.fileInput}
            aria-label="Choose a photo"
            onChange={(e) => {
              chooseFile(e.target.files[0]);
              e.target.value = ''; // чтобы можно было выбрать тот же файл ещё раз
            }}
          />
          {image ? (
            <>
              <img className={styles.preview} src={image} alt="Preview" />
              <span className={styles.change}>Change photo</span>
            </>
          ) : (
            <span className={styles.hint}>
              <UploadIcon />
              Click or drag a photo here
            </span>
          )}
        </label>

        <div className={styles.side}>
          <div className={styles.author}>
            <Avatar src={user.avatar} size={28} alt="" />
            {user.username}
          </div>
          <textarea
            ref={captionRef}
            className={styles.caption}
            aria-label="Caption"
            placeholder="Write a caption..."
            maxLength={CAPTION_MAX}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          <p className={styles.counter}>
            {caption.length} / {CAPTION_MAX}
          </p>
          <div className={styles.tools}>
            <EmojiPicker onPick={addEmoji} down />
          </div>
          {message && (
            <p className={styles.error} role="alert">
              {message}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
