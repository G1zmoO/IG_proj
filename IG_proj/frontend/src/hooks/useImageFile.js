import { useEffect, useState } from 'react';
import { validateImage } from '../utils/image';

// Свой хук: выбранная картинка и её предпросмотр. Нужен для поста и для аватара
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
    // Временный адрес файла внутри браузера: картинку видно до отправки на сервер
    setPreview(URL.createObjectURL(newFile));
  };

  // Когда предпросмотр сменился или форму закрыли — освобождаем память
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return { file, preview, fileError, chooseFile };
}
