import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { TOKEN_KEY } from '../api/axios';

// Slice — часть общего хранилища (store) по одной теме: здесь текущий пользователь.
// В нём сразу и данные (initialState), и функции, которые их меняют (reducers)

// Асинхронное действие (thunk): запрос к серверу. Redux Toolkit сам отправит
// три action: fetchMe.pending → потом fetchMe.fulfilled (успех) или fetchMe.rejected (ошибка)
export const fetchMe = createAsyncThunk('auth/fetchMe', async () => {
  const { data } = await api.get('/users/me');
  return data; // попадёт в action.payload
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    // true, пока проверяем сохранённый токен при запуске приложения.
    // Без этого защищённые страницы на секунду решили бы, что мы не залогинены
    loading: Boolean(localStorage.getItem(TOKEN_KEY)),
  },
  // Reducers — синхронные функции "старое состояние + action → новое состояние".
  // Пишем как будто меняем state напрямую: библиотека Immer внутри
  // Redux Toolkit сама создаст новый объект, старый не изменится
  reducers: {
    loggedIn(state, action) {
      state.user = action.payload;
    },
    loggedOut(state) {
      state.user = null;
    },
    // Обновить данные пользователя (например, после редактирования профиля)
    userUpdated(state, action) {
      Object.assign(state.user, action.payload);
    },
  },
  // extraReducers — реакция на action, созданные не в reducers (здесь — от fetchMe)
  extraReducers: (builder) => {
    builder
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
      })
      // 401 обработает axios-перехватчик (выйдет из аккаунта);
      // сервер недоступен — токен не теряем, просто показываем страницу входа
      .addCase(fetchMe.rejected, (state) => {
        state.loading = false;
      });
  },
});

// createSlice сам создал action creators с теми же именами, что у reducers
export const { loggedIn, loggedOut, userUpdated } = authSlice.actions;

// Вход (и после регистрации): сохраняем токен и пользователя.
// Это thunk: функция, которая получает dispatch. Работа с localStorage —
// "побочный эффект", ему не место внутри reducer, поэтому он здесь
export const login = (token, user) => (dispatch) => {
  localStorage.setItem(TOKEN_KEY, token);
  dispatch(loggedIn(user));
};

// Выход: удаляем токен. На action loggedOut откликаются и другие slices — очищают свои данные
export const logout = () => (dispatch) => {
  localStorage.removeItem(TOKEN_KEY);
  dispatch(loggedOut());
};

// Селектор — функция "весь state → нужная часть". В компоненте: useSelector(selectUser)
export const selectUser = (state) => state.auth.user;

export default authSlice.reducer;
