import { useEffect } from 'react';

// Esc закрывает окно или панель. Они могут лежать друг на друге (меню поста поверх поста),
// поэтому реагирует только верхнее — последнее в document среди элементов с data-modal
export default function useEscape(ref, onClose) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const layers = document.querySelectorAll('[data-modal]');
      if (layers[layers.length - 1] === ref.current) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [ref, onClose]);
}
