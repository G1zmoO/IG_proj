const tls = require('tls'); // встроенный модуль Node.js для шифрованных соединений
const nodemailer = require('nodemailer');

// Отправка писем через почтовый сервер (SMTP). Настройки в .env:
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
// Например, Gmail: smtp.gmail.com, порт 587, свой адрес и "пароль приложения".
// Если почта не настроена — письмо не отправляем, а печатаем в консоль сервера
// (так проект работает и без почты)

// Доверяем сертификатам Node.js и Windows.
// Без этого Avast ломает отправку: он подменяет сертификат Gmail своим,
// Windows ему доверяет, а Node.js — нет ("self-signed certificate in certificate chain").
// Проверка сертификатов не выключается: подделку, которой не верит и Windows, всё равно отклоним.
// getCACertificates есть в Node.js 22.15+, в старых версиях берём только встроенный список
const trustedCertificates = () =>
  typeof tls.getCACertificates === 'function'
    ? [...tls.getCACertificates('default'), ...tls.getCACertificates('system')]
    : undefined;

let transporter = null; // создаём один раз, при первом письме

const getTransporter = () => {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null; // что-то не заполнено — почта не настроена
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 — сразу шифрованное соединение, 587 — шифрование включается после подключения
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      tls: { ca: trustedCertificates() },
    });
  }
  return transporter;
};

// { to, subject, text, html } → письмо. Возвращает true, если письмо ушло
const sendEmail = async ({ to, subject, text, html }) => {
  const mailer = getTransporter();
  if (!mailer) {
    console.log(`[email not configured] To: ${to}\nSubject: ${subject}\n${text}`);
    return false;
  }
  await mailer.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text, // простой текст — для почтовых программ без HTML
    html,
  });
  console.log(`Email "${subject}" sent to ${to}`); // в консоли видно, что письмо ушло
  return true;
};

module.exports = sendEmail;
