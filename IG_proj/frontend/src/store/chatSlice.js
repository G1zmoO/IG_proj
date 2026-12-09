import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { getErrorMessage } from '../api/axios';
import { loggedOut } from './authSlice';

// Список диалогов: хранится в store, поэтому счётчик непрочитанных
// в меню работает на всех страницах, а не только в Messages
export const fetchConversations = createAsyncThunk(
  'chat/fetchConversations',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/messages/conversations');
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

const initialState = {
  conversations: null, // null — ещё загружаются
  error: '',
  openUserId: null, // с кем сейчас открыта переписка
  onlineIds: [], // id пользователей, которые сейчас на сайте
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    chatOpened(state, action) {
      state.openUserId = action.payload || null;
    },
    // Обнулить счётчик диалога: переписку открыли
    markRead(state, action) {
      const conversation = state.conversations?.find((c) => c.user._id === action.payload);
      if (conversation) conversation.unreadCount = 0;
    },
    // Новое сообщение (моё или мне): диалог поднимается наверх списка
    messageReceived(state, action) {
      const { message, myId } = action.payload;
      const isMine = message.sender._id === myId;
      const other = isMine ? message.recipient : message.sender;
      const list = state.conversations || [];
      const old = list.find((c) => c.user._id === other._id);
      const isUnread = !isMine && state.openUserId !== other._id;

      const updated = {
        user: other,
        lastMessage: { ...message, sender: message.sender._id },
        unreadCount: isUnread ? (old?.unreadCount || 0) + 1 : 0,
      };
      state.conversations = [updated, ...list.filter((c) => c.user._id !== other._id)];
    },
    // Кто онлайн: сначала приходит весь список, потом — только изменения
    onlineUsersReceived(state, action) {
      state.onlineIds = action.payload;
    },
    userOnline(state, action) {
      if (!state.onlineIds.includes(action.payload)) state.onlineIds.push(action.payload);
    },
    userOffline(state, action) {
      state.onlineIds = state.onlineIds.filter((id) => id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.conversations = action.payload.map((c) =>
          c.user._id === state.openUserId ? { ...c, unreadCount: 0 } : c
        );
        state.error = '';
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        if (!action.meta.aborted) state.error = action.payload;
      })
      .addCase(loggedOut, () => initialState);
  },
});

export const { chatOpened, markRead, messageReceived, onlineUsersReceived, userOnline, userOffline } =
  chatSlice.actions;

// Сколько диалогов с непрочитанными сообщениями — число на пункте Messages
export const selectUnreadChats = (state) =>
  state.chat.conversations?.filter((c) => c.unreadCount > 0).length || 0;

// На сайте ли пользователь. В компоненте: useSelector(selectIsOnline(id))
export const selectIsOnline = (userId) => (state) => state.chat.onlineIds.includes(userId);

export default chatSlice.reducer;
