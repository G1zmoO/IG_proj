require('dotenv').config({ quiet: true });

const http = require('http');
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
const messageRoutes = require('./routes/messageRoutes');
const { initSocket } = require('./config/socket');
const { notFound, errorHandler } = require('./middlewares/errorMiddleware');

const app = express();

// Express и Socket.io работают на одном HTTP-сервере и одном порту:
// обычные запросы обрабатывает Express, WebSocket-подключения — Socket.io
const server = http.createServer(app);
const io = initSocket(server);

// Разрешаем запросы с фронтенда (React работает на другом порту)
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// Чтобы читать JSON из тела запроса (req.body). Картинки идут через multer,
// поэтому большой JSON не нужен — ограничиваем 1 МБ
app.use(express.json({ limit: '1mb' }));

// Проверочный маршрут: жив ли сервер
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Кладём io в каждый запрос, чтобы контроллеры могли отправлять события сокетов (req.io)
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Маршруты API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);

// Обработчики в самом конце: сначала "маршрут не найден", потом все ошибки
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Сначала подключаемся к базе, потом запускаем сервер
const startServer = async () => {
  await connectDB();
  // server.listen, а не app.listen: слушать должен общий сервер с сокетами
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
