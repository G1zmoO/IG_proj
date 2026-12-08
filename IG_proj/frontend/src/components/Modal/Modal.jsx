import { useRef } from 'react';
import { createPortal } from 'react-dom';
import useEscape from '../../hooks/useEscape';
import { CloseIcon } from '../icons/Icons';
import styles from './Modal.module.css';

// Модальное окно поверх страницы. Закрывается крестиком, кликом по тёмному фону и Esc.
// Переиспользуется: создание поста, открытый пост, списки подписчиков
export default function Modal({ onClose, children, className = '' }) {
  const overlayRef = useRef(null);
  useEscape(overlayRef, onClose);

  // createPortal рисует окно прямо в <body>, поверх всей вёрстки,
  // чтобы его не обрезали overflow и z-index родителей
  return createPortal(
    // Закрываем, только если мышь нажали на самом фоне. mousedown, а не click: иначе окно
    // закрылось бы, когда выделяют текст и отпускают кнопку мыши уже за краем окна
    <div
      ref={overlayRef}
      data-modal
      className={styles.overlay}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
        <CloseIcon />
      </button>
      <div className={`${styles.window} ${className}`} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>,
    document.body
  );
}
