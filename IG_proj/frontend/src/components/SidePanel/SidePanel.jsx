import { useEffect } from 'react';
import styles from './SidePanel.module.css';

// Выезжающая панель справа от меню (в макете так открываются Search и Notifications).
// Страница за ней затемняется; клик по затемнению или Esc закрывает панель
export default function SidePanel({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div className={styles.overlay} onClick={onClose} />
      <section className={styles.panel} aria-label={title}>
        <h2 className={styles.title}>{title}</h2>
        {children}
      </section>
    </>
  );
}
