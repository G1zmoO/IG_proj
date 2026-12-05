import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../icons/Icons';
import styles from './Modal.module.css';

// Модальное окно поверх страницы. Закрывается крестиком, кликом по тёмному фону и Esc.
// Переиспользуется: создание поста, открытый пост, списки подписчиков
export default function Modal({ onClose, children, className = '' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    // Пока окно открыто, страница под ним не прокручивается
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  // createPortal рисует окно прямо в <body>, поверх всей вёрстки,
  // чтобы его не обрезали overflow и z-index родителей
  return createPortal(
    <div className={styles.overlay} onClick={onClose}>
      <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
        <CloseIcon />
      </button>
      {/* stopPropagation: клик внутри окна не должен "долетать" до фона и закрывать его */}
      <div
        className={`${styles.window} ${className}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
