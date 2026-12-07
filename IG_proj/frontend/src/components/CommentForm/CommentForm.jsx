import { useState } from 'react';
import { EmojiIcon } from '../icons/Icons';
import styles from './CommentForm.module.css';

const EMOJIS = ['😀', '😂', '😍', '🥰', '😎', '😢', '😮', '🤔', '👍', '👏', '🙏', '💪', '❤️', '🔥', '🎉', '✨'];

// Поле "Add comment" внизу окна поста, со смайликами.
// onSubmit(text) возвращает true, если комментарий сохранён, — тогда поле очищается
export default function CommentForm({ onSubmit, inputRef }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setShowEmojis(false);
    if (await onSubmit(text.trim())) setText('');
    setSending(false);
  };

  const addEmoji = (emoji) => {
    setText((t) => (t + emoji).slice(0, 1000));
    inputRef.current.focus();
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {showEmojis && (
        <div className={styles.emojis}>
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" onClick={() => addEmoji(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={() => setShowEmojis((v) => !v)} aria-label="Emoji">
        <EmojiIcon />
      </button>
      <input
        ref={inputRef}
        className={styles.input}
        placeholder="Add comment"
        aria-label="Add comment"
        maxLength={1000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        readOnly={sending}
      />
      <button type="submit" className={styles.send} disabled={!text.trim() || sending}>
        Send
      </button>
    </form>
  );
}
