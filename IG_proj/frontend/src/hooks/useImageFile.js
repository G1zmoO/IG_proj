import { useEffect, useState } from 'react';
import { validateImage } from '../utils/image';

// Свой хук: выбранная картинка и её превью. Нужен для поста и для аватарки
export default function useImageFile() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [fileError, setFileError] = useState('');

  const chooseFile = (newFile) => {
    if (!newFile) return; // окно выбора закрыли, ничего не выбрав
    const error = validateImage(newFile);
    setFileError(error);
    if (error) return;
    setFile(newFile);
    // Временный адрес файла в браузере: картинку видно ещё до отправки на сервер
    setPreview(URL.createObjectURL(newFile));
  };

  // Превью сменилось или форму закрыли — освобождаем память
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return { file, preview, fileError, chooseFile };
}
