import { useRef } from 'react';
import { createPortal } from 'react-dom';
import useEscape from '../../hooks/useEscape';
import styles from './SidePanel.module.css';

// Выезжающая панель справа от меню (в макете так открываются Search и Notifications).
// Страница за ней затемняется; клик по затемнению или Esc закрывает панель.
// createPortal — чтобы панель открывалась и поверх модального окна
export default function SidePanel({ title, onClose, children }) {
  const ref = useRef(null);
  useEscape(ref, onClose);

  return createPortal(
    <div ref={ref} data-modal>
      <div className={styles.overlay} onClick={onClose} />
      <section className={styles.panel} aria-label={title}>
        <h2 className={styles.title}>{title}</h2>
        {children}
      </section>
    </div>,
    document.body
  );
}
