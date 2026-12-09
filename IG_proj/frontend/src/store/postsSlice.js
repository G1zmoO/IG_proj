import { createSlice } from '@reduxjs/toolkit';
import api from '../api/axios';
import { loggedOut } from './authSlice';

// Посты текущей страницы (лента, Explore, профиль или страница одного поста).
// Каждая страница при загрузке кладёт сюда свои посты, а при уходе — очищает список
const postsSlice = createSlice({
  name: 'posts',
  initialState: { items: [] },
  reducers: {
    setPosts(state, action) {
      state.items = action.payload;
    },
    // Добавить посты в конец, пропуская те, что уже есть: если во время прокрутки кто-то
    // опубликовал пост, страницы на сервере сдвигаются и посты могли бы повториться
    appendPosts(state, action) {
      const ids = new Set(state.items.map((p) => p._id));
      state.items.push(...action.payload.filter((p) => !ids.has(p._id)));
    },
    clearPosts(state) {
      state.items = [];
    },
    // Изменить поля одного поста: { postId, changes: { caption: '...' } }
    updatePost(state, action) {
      const { postId, changes } = action.payload;
      const post = state.items.find((p) => p._id === postId);
      if (post) Object.assign(post, changes);
    },
    // Комментарий добавили (+1) или удалили (-1)
    changeCommentsCount(state, action) {
      const { postId, delta } = action.payload;
      const post = state.items.find((p) => p._id === postId);
      if (post) post.commentsCount += delta;
    },
    removePost(state, action) {
      state.items = state.items.filter((p) => p._id !== action.payload);
    },
    // Подписка на автора меняет сразу ВСЕ его посты в списке
    setAuthorFollowing(state, action) {
      const { authorId, isFollowing } = action.payload;
      state.items.forEach((p) => {
        if (p.author._id === authorId) p.author.isFollowing = isFollowing;
      });
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loggedOut, (state) => {
      state.items = [];
    });
  },
});

export const {
  setPosts,
  appendPosts,
  clearPosts,
  updatePost,
  changeCommentsCount,
  removePost,
  setAuthorFollowing,
} = postsSlice.actions;

export const selectPosts = (state) => state.posts.items;

// Действия, ответ на которые ещё не пришёл (защита от быстрых двойных кликов).
// Не храним в store: это не данные для экрана, и изменение не должно вызывать перерисовку
const pending = new Set();

// "Оптимистичное обновление": сердечко меняется сразу, не дожидаясь сервера.
// Сервер ответил — ставим точные числа; ошибка — возвращаем как было
export const toggleLike = (post) => async (dispatch) => {
  const key = `like:${post._id}`;
  if (pending.has(key)) return;
  pending.add(key);

  const set = (changes) => dispatch(updatePost({ postId: post._id, changes }));
  set({ isLiked: !post.isLiked, likesCount: post.likesCount + (post.isLiked ? -1 : 1) });
  try {
    const { data } = await api.post(`/likes/post/${post._id}`);
    set({ isLiked: data.liked, likesCount: data.likesCount });
  } catch {
    set({ isLiked: post.isLiked, likesCount: post.likesCount });
  } finally {
    pending.delete(key);
  }
};

// Подписка / отписка на автора поста (тоже оптимистично)
export const toggleFollow = (author) => async (dispatch) => {
  const key = `follow:${author._id}`;
  if (pending.has(key)) return;
  pending.add(key);

  const set = (isFollowing) => dispatch(setAuthorFollowing({ authorId: author._id, isFollowing }));
  set(!author.isFollowing);
  try {
    if (author.isFollowing) await api.delete(`/follows/${author._id}`);
    else await api.post(`/follows/${author._id}`);
  } catch (error) {
    // 409 "уже подписан" и 404 "не подписан" значат, что нужное состояние уже достигнуто
    if (![404, 409].includes(error.response?.status)) set(author.isFollowing);
  } finally {
    pending.delete(key);
  }
};

export default postsSlice.reducer;
