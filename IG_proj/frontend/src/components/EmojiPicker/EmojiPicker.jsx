import { useState } from 'react';
import { EmojiIcon } from '../icons/Icons';
import styles from './EmojiPicker.module.css';

const EMOJIS = ['😀', '😂', '😍', '🥰', '😎', '😢', '😮', '🤔', '👍', '👏', '🙏', '💪', '❤️', '🔥', '🎉', '✨'];

// Кнопка-смайлик с окошком выбора. onPick(emoji) — что делать с выбранным смайликом.
// down — открывать окошко вниз (по умолчанию вверх)
export default function EmojiPicker({ onPick, down = false }) {
  const [open, setOpen] = useState(false);

  const pick = (emoji) => {
    setOpen(false);
    onPick(emoji);
  };

  return (
    <div className={styles.wrap}>
      <button type="button" className={styles.toggle} onClick={() => setOpen((v) => !v)} aria-label="Emoji">
        <EmojiIcon />
      </button>
      {open && (
        <div className={`${styles.list} ${down ? styles.down : ''}`}>
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" onClick={() => pick(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
