import { useCallback, useRef, useState } from 'react';
import api from '../api/axios';

// Свой хук: список постов и действия с ними (лайк, подписка на автора).
// Вынесен отдельно, чтобы одна и та же логика работала в ленте, Explore и профиле
export default function usePosts() {
  const [posts, setPosts] = useState([]);
  // Действия, ответ на которые ещё не пришёл. useRef, а не useState:
  // изменение не должно вызывать перерисовку
  const pending = useRef(new Set());

  // Изменить один пост в списке. change — функция: получает пост, возвращает новые поля
  const updatePost = useCallback((postId, change) => {
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, ...change(p) } : p)));
  }, []);

  // Добавить посты в конец, пропуская те, что уже есть: если во время прокрутки кто-то
  // опубликовал пост, страницы на сервере сдвигаются и посты могли бы повториться
  const appendPosts = useCallback((newPosts) => {
    setPosts((prev) => {
      const ids = new Set(prev.map((p) => p._id));
      return [...prev, ...newPosts.filter((p) => !ids.has(p._id))];
    });
  }, []);

  const removePost = useCallback((postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  }, []);

  // "Оптимистичное обновление": сердечко меняется сразу, не дожидаясь сервера.
  // Сервер ответил — ставим точные числа; ошибка — возвращаем как было
  const toggleLike = useCallback(
    async (post) => {
      const key = `like:${post._id}`;
      if (pending.current.has(key)) return; // защита от быстрых двойных кликов
      pending.current.add(key);

      updatePost(post._id, () => ({
        isLiked: !post.isLiked,
        likesCount: post.likesCount + (post.isLiked ? -1 : 1),
      }));
      try {
        const { data } = await api.post(`/likes/post/${post._id}`);
        updatePost(post._id, () => ({ isLiked: data.liked, likesCount: data.likesCount }));
      } catch {
        updatePost(post._id, () => ({ isLiked: post.isLiked, likesCount: post.likesCount }));
      } finally {
        pending.current.delete(key);
      }
    },
    [updatePost]
  );

  // Подписка / отписка. Меняем сразу ВСЕ посты этого автора в списке
  const toggleFollow = useCallback(async (author) => {
    const key = `follow:${author._id}`;
    if (pending.current.has(key)) return;
    pending.current.add(key);

    const setFollowing = (isFollowing) =>
      setPosts((prev) =>
        prev.map((p) =>
          p.author._id === author._id ? { ...p, author: { ...p.author, isFollowing } } : p
        )
      );

    setFollowing(!author.isFollowing);
    try {
      if (author.isFollowing) await api.delete(`/follows/${author._id}`);
      else await api.post(`/follows/${author._id}`);
    } catch (error) {
      // 409 "уже подписан" и 404 "не подписан" значат, что нужное состояние уже достигнуто
      if (![404, 409].includes(error.response?.status)) setFollowing(author.isFollowing);
    } finally {
      pending.current.delete(key);
    }
  }, []);

  return { posts, setPosts, updatePost, removePost, appendPosts, toggleLike, toggleFollow };
}
