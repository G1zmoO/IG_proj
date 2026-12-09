import { Link, NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, selectUser } from '../../store/authSlice';
import { NAV_ITEMS } from '../Layout/navItems';
import { LogoutIcon } from '../icons/Icons';
import Avatar from '../Avatar/Avatar';
import logo from '../../assets/logo.png';
import styles from './Sidebar.module.css';

// Иконка пункта меню с красным счётчиком в углу (если count > 0)
function BadgeIcon({ icon: Icon, active, count }) {
  return (
    <span className={styles.icon}>
      <Icon active={active} />
      {count > 0 && <span className={styles.badge}>{count > 9 ? '9+' : count}</span>}
    </span>
  );
}

// Левое меню. activePanel — какая панель сейчас открыта ('search' / 'notifications' / null),
// badges — красные счётчики на пунктах, например { notifications: 3, messages: 1 },
// onAction — что делать при клике на пункт-кнопку (открыть панель или окно)
export default function Sidebar({ activePanel, onAction, badges = {} }) {
  const user = useSelector(selectUser);
  const dispatch = useDispatch();

  // Пока открыта панель, подсвечиваем её пункт, а не текущую страницу (как в Instagram)
  const linkClass = ({ isActive }) =>
    `${styles.item} ${isActive && !activePanel ? styles.active : ''}`;

  return (
    <aside className={styles.sidebar}>
      <nav className={styles.nav}>
        <Link to="/" className={styles.logo} aria-label="ICHGRAM home">
          <img src={logo} alt="ICHGRAM" />
        </Link>

        <ul className={styles.list}>
          {NAV_ITEMS.map(({ label, to, action, icon }) => (
            <li key={label}>
              {to ? (
                // NavLink сам знает, совпадает ли его адрес с текущим (isActive).
                // end — для "/" совпадение только точное, иначе Home горел бы на всех страницах
                <NavLink to={to} end={to === '/'} className={linkClass}>
                  {({ isActive }) => (
                    <>
                      <BadgeIcon
                        icon={icon}
                        active={isActive && !activePanel}
                        count={badges[label.toLowerCase()]}
                      />
                      <span className={styles.label}>{label}</span>
                    </>
                  )}
                </NavLink>
              ) : (
                <button
                  type="button"
                  className={`${styles.item} ${activePanel === action ? styles.active : ''}`}
                  onClick={() => onAction(action)}
                >
                  <BadgeIcon
                    icon={icon}
                    active={activePanel === action}
                    count={badges[label.toLowerCase()]}
                  />
                  <span className={styles.label}>{label}</span>
                </button>
              )}
            </li>
          ))}

          <li className={styles.profileItem}>
            <NavLink to={`/profile/${user._id}`} className={linkClass}>
              <Avatar src={user.avatar} size={24} alt={user.username} />
              <span className={styles.label}>Profile</span>
            </NavLink>
          </li>
        </ul>

        {/* В макете выхода нет — добавили внизу меню */}
        <button type="button" className={`${styles.item} ${styles.logout}`} onClick={() => dispatch(logout())}>
          <LogoutIcon />
          <span className={styles.label}>Log out</span>
        </button>
      </nav>
    </aside>
  );
}
