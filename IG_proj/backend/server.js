require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const postRoutes = require('./routes/postRoutes');
const likeRoutes = require('./routes/likeRoutes');
const commentRoutes = require('./routes/commentRoutes');
const followRoutes = require('./routes/followRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { notFound, errorHandler } = require('./middlewares/errorMiddleware');

const app = express();

// Разрешаем запросы с фронтенда (React работает на другом порту)
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// Чтобы читать JSON из тела запроса (req.body). Картинки идут через multer,
// поэтому большой JSON не нужен — ограничиваем 1 МБ
app.use(express.json({ limit: '1mb' }));

// Проверочный маршрут: жив ли сервер
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Маршруты API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/notifications', notificationRoutes);

// Обработчики в самом конце: сначала "маршрут не найден", потом все ошибки
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Сначала подключаемся к базе, потом запускаем сервер
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
