import { useState } from 'react';
import EmojiPicker from '../EmojiPicker/EmojiPicker';
import styles from './CommentForm.module.css';

// Поле ввода со смайликами и кнопкой Send: для комментариев и для чата.
// onSubmit(text) возвращает true, если всё сохранилось, — тогда поле очищается.
// onType — вызывается, когда человек печатает (для "typing..." в чате)
export default function CommentForm({ onSubmit, inputRef, onType, placeholder = 'Add comment' }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    if (await onSubmit(text.trim())) setText('');
    setSending(false);
  };

  const addEmoji = (emoji) => {
    setText((t) => (t + emoji).slice(0, 1000));
    inputRef.current.focus();
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <EmojiPicker onPick={addEmoji} />
      <input
        ref={inputRef}
        className={styles.input}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={1000}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onType?.();
        }}
        readOnly={sending}
      />
      <button type="submit" className={styles.send} disabled={!text.trim() || sending}>
        Send
      </button>
    </form>
  );
}
