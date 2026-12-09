import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { getErrorMessage } from '../api/axios';
import { loggedOut } from './authSlice';

// Повторный лайк или подписка того же человека: сервер удалил старое уведомление,
// когда лайк сняли, — значит, и из списка на экране старое нужно убрать
const isRepeat = (a, b) =>
  a.type === b.type &&
  a.type !== 'comment' &&
  a.sender._id === b.sender._id &&
  a.post?._id === b.post?._id;

// rejectWithValue — передать в action.payload свой текст ошибки
export const fetchNotifications = createAsyncThunk(
  'notifications/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/notifications');
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

// Сообщаем серверу, что все уведомления прочитаны
export const markAllRead = createAsyncThunk('notifications/markAllRead', async () => {
  await api.patch('/notifications/read-all');
});

const initialState = {
  items: null, // null — ещё загружаются
  unreadCount: 0,
  error: '',
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    // Новое уведомление пришло через сокет — ставим первым
    notificationReceived(state, action) {
      const notification = action.payload;
      state.items = [
        notification,
        ...(state.items || []).filter(
          (n) => n._id !== notification._id && !isRepeat(n, notification)
        ),
      ];
      state.unreadCount += 1;
    },
    // Панель закрыли: новые уведомления переходят из раздела New в Earlier
    shownAsRead(state) {
      state.items?.forEach((n) => {
        n.read = true;
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.items = action.payload.notifications.filter((n) => n.sender); // автор мог удалить аккаунт
        state.unreadCount = action.payload.unreadCount;
        state.error = '';
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        if (!action.meta.aborted) state.error = action.payload; // aborted — запрос отменили сами
      })
      .addCase(markAllRead.fulfilled, (state) => {
        state.unreadCount = 0;
      })
      // Вышли из аккаунта — уведомления прошлого пользователя не нужны
      .addCase(loggedOut, () => initialState);
  },
});

export const { notificationReceived, shownAsRead } = notificationsSlice.actions;

export default notificationsSlice.reducer;
