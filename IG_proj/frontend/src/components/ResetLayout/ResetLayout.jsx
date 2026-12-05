import { Link } from 'react-router-dom';
import logo from '../../assets/logo.png';
import styles from '../../pages/Auth.module.css';

// Иконка замка в круге из макета "Reset"
function LockIcon() {
  return (
    <svg className={styles.lockIcon} viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <circle cx="48" cy="48" r="46" />
      <rect x="32" y="44" width="32" height="26" rx="4" />
      <path d="M38 44v-8a10 10 0 0 1 20 0v8" />
    </svg>
  );
}

// Каркас страниц сброса: шапка с логотипом и карточка с полосой "Back to login"
export default function ResetLayout({ children }) {
  return (
    <>
      <header className={styles.header}>
        <Link to="/login">
          <img className={styles.headerLogo} src={logo} alt="ICHGRAM" />
        </Link>
      </header>
      <main className={styles.resetPage}>
        <section className={styles.resetCard}>
          <div className={styles.resetBody}>
            <LockIcon />
            {children}
          </div>
          <Link to="/login" className={styles.backLink}>
            Back to login
          </Link>
        </section>
      </main>
    </>
  );
}
