import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { TOKEN_KEY } from '../api/axios';

// Slice — кусок общего хранилища (store) на одну тему, здесь — текущий пользователь.
// В нём и данные (initialState), и функции, которые их меняют (reducers)

// Асинхронное действие (thunk): запрос к серверу. Redux Toolkit сам отправит три action:
// fetchMe.pending, потом fetchMe.fulfilled (успех) или fetchMe.rejected (ошибка)
export const fetchMe = createAsyncThunk('auth/fetchMe', async () => {
  const { data } = await api.get('/users/me');
  return data; // попадёт в action.payload
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    // true, пока проверяем сохранённый токен при запуске.
    // Без этого закрытые страницы на секунду решили бы, что мы не залогинены
    loading: Boolean(localStorage.getItem(TOKEN_KEY)),
  },
  // Reducers — функции "старый state + action → новый state".
  // Пишем так, будто меняем state напрямую: Immer внутри Redux Toolkit
  // сам сделает новый объект, а старый не тронет
  reducers: {
    loggedIn(state, action) {
      state.user = action.payload;
    },
    loggedOut(state) {
      state.user = null;
    },
    // Обновить данные пользователя (например, после Edit profile)
    userUpdated(state, action) {
      Object.assign(state.user, action.payload);
    },
  },
  // extraReducers — ответ на action, которые созданы не в reducers (здесь — от fetchMe)
  extraReducers: (builder) => {
    builder
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
      })
      // 401 обработает axios (выйдет из аккаунта).
      // Сервер не отвечает — токен не теряем, просто показываем страницу входа
      .addCase(fetchMe.rejected, (state) => {
        state.loading = false;
      });
  },
});

// createSlice сам сделал action creators с теми же именами, что у reducers
export const { loggedIn, loggedOut, userUpdated } = authSlice.actions;

// Вход (и после регистрации): сохраняем токен и пользователя.
// Это thunk — функция, которая получает dispatch. localStorage — это "побочный эффект",
// в reducer ему не место, поэтому он здесь
export const login = (token, user) => (dispatch) => {
  localStorage.setItem(TOKEN_KEY, token);
  dispatch(loggedIn(user));
};

// Выход: удаляем токен. На loggedOut отвечают и другие slices — очищают свои данные
export const logout = () => (dispatch) => {
  localStorage.removeItem(TOKEN_KEY);
  dispatch(loggedOut());
};

// Селектор — функция "весь state → нужный кусок". В компоненте: useSelector(selectUser)
export const selectUser = (state) => state.auth.user;

export default authSlice.reducer;
