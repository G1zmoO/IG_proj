// Проверки полей на клиенте — те же правила, что в схеме User на сервере.
// Это не замена проверке на сервере (её можно обойти), а удобство:
// пользователь сразу видит ошибку, не дожидаясь ответа
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const USERNAME_RE = /^[a-zA-Z0-9._]+$/;

export const validateEmail = (value) => {
  if (!value.trim()) return 'Email is required';
  if (!EMAIL_RE.test(value.trim())) return 'Please enter a valid email';
  return '';
};

export const validateFullName = (value) => {
  if (!value.trim()) return 'Full name is required';
  if (value.trim().length > 50) return 'Full name must be at most 50 characters';
  return '';
};

export const validateUsername = (value) => {
  const v = value.trim();
  if (!v) return 'Username is required';
  if (v.length < 3) return 'Username must be at least 3 characters';
  if (v.length > 30) return 'Username must be at most 30 characters';
  if (!USERNAME_RE.test(v)) return 'Username can contain only letters, numbers, dots and underscores';
  return '';
};

export const validatePassword = (value) => {
  if (!value) return 'Password is required';
  if (value.length < 6) return 'Password must be at least 6 characters';
  return '';
};

// Сервер возвращает одно сообщение ("This username is already taken.").
// Определяем по тексту, под каким полем его показать; если не поняли — общая ошибка
export const fieldFromServerMessage = (message = '') => {
  const text = message.toLowerCase();
  if (text.includes('email')) return 'email';
  if (text.includes('username')) return 'username';
  if (text.includes('full name')) return 'fullName';
  if (text.includes('password')) return 'password';
  return 'form';
};
