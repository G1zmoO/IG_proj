import { configureStore } from '@reduxjs/toolkit';
import { TOKEN_KEY, setUnauthorizedHandler } from '../api/axios';
import authReducer, { fetchMe, logout } from './authSlice';
import postsReducer from './postsSlice';
import notificationsReducer from './notificationsSlice';
import chatReducer from './chatSlice';

// Store — одно общее хранилище данных на всё приложение.
// Каждый slice отвечает за свою часть: state.auth, state.posts, state.notifications, state.chat
export const store = configureStore({
  reducer: {
    auth: authReducer,
    posts: postsReducer,
    notifications: notificationsReducer,
    chat: chatReducer,
  },
});

// Любой ответ 401 от сервера = токен больше не действует → выходим из аккаунта
setUnauthorizedHandler(() => store.dispatch(logout()));

// При запуске: если токен сохранён — узнаём, чей он (GET /users/me)
if (localStorage.getItem(TOKEN_KEY)) store.dispatch(fetchMe());
