import { Link } from 'react-router-dom';
import { NAV_ITEMS } from '../Layout/navItems';
import styles from './Footer.module.css';

// Год считается один раз при загрузке, а не при каждой отрисовке
const YEAR = new Date().getFullYear();

// Футер: те же пункты, что в меню (из общего списка NAV_ITEMS), и копирайт
export default function Footer({ onAction }) {
  return (
    <footer className={styles.footer}>
      <nav className={styles.links}>
        {NAV_ITEMS.map(({ label, to, action }) =>
          to ? (
            <Link key={label} to={to} className={styles.link}>
              {label}
            </Link>
          ) : (
            <button key={label} type="button" className={styles.link} onClick={() => onAction(action)}>
              {label}
            </button>
          )
        )}
      </nav>
      <p className={styles.copyright}>© {YEAR} ICHgram</p>
    </footer>
  );
}
