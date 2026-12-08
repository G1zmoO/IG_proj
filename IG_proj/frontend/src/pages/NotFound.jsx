import { Link } from 'react-router-dom';
import phones from '../assets/phones.jpg';
import styles from './NotFound.module.css';

// Страница 404 (макет 404). Показывается для неизвестных адресов,
// а также вместо несуществующего профиля или поста
export default function NotFound() {
  return (
    <div className={styles.page}>
      <img className={styles.image} src={phones} alt="" />
      <div>
        <h1 className={styles.title}>Oops! Page Not Found (404 Error)</h1>
        <p className={styles.text}>
          We&apos;re sorry, but the page you&apos;re looking for doesn&apos;t seem to exist.
          <br />
          If you typed the URL manually, please double-check the spelling.
          <br />
          If you clicked on a link, it may be outdated or broken.
        </p>
        <Link to="/" className={styles.link}>
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
