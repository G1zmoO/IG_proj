const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { createMessage, roomsOf } = require('../controllers/messageController');

let io = null; // один Socket.io на всё приложение

// Кто онлайн: userId → сколько у него открыто вкладок.
// Офлайн он становится, только когда закроет последнюю вкладку
const onlineUsers = new Map();

// Делаем из ошибки понятный текст для клиента
const errorToMessage = (error) => {
  if (error.statusCode) return error.message; // наша ошибка из createError
  if (error.name === 'ValidationError') return Object.values(error.errors)[0].message;
  console.error('Socket error:', error);
  return 'Server error';
};

// Подключаем Socket.io к серверу. Вызывается один раз в server.js
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' },
  });

  // ---- Проверка токена: тот же JWT, что и в обычных запросах ----
  // io.use — middleware для сокетов, срабатывает один раз при подключении.
  // Клиент передаёт токен так: io(URL, { auth: { token } })
  io.use(async (socket, next) => {
    try {
      const header = socket.handshake.headers.authorization || '';
      const token =
        socket.handshake.auth?.token || (header.startsWith('Bearer ') ? header.slice(7) : null);
      if (!token) {
        return next(new Error('Not authorized, no token'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userExists = await User.exists({ _id: decoded.id });
      if (!userExists) {
        return next(new Error('Not authorized, user not found'));
      }

      socket.userId = decoded.id; // дальше знаем, чей это сокет
      next();
    } catch (error) {
      next(new Error('Not authorized, invalid token'));
    }
  });

  // ---- connect: пользователь подключился ----
  io.on('connection', (socket) => {
    const { userId } = socket;

    // У каждого пользователя своя комната, её имя — его id.
    // Чтобы что-то ему отправить, шлём событие в эту комнату
    socket.join(userId);

    // Онлайн: новому — список всех, кто онлайн, остальным — что он пришёл
    const connections = (onlineUsers.get(userId) || 0) + 1;
    onlineUsers.set(userId, connections);
    socket.emit('onlineUsers', [...onlineUsers.keys()]);
    if (connections === 1) {
      socket.broadcast.emit('userOnline', userId);
    }

    // ---- sendMessage: клиент отправляет сообщение ----
    // data = { to: кому, text }, ack — ответ клиенту: сообщение сохранено или ошибка
    socket.on('sendMessage', async (data, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const message = await createMessage(userId, data?.to, data?.text);

        // receiveMessage — и получателю, и отправителю
        io.to(roomsOf(message)).emit('receiveMessage', message);
        reply({ ok: true, message });
      } catch (error) {
        reply({ ok: false, error: errorToMessage(error) });
      }
    });

    // ---- typing: "печатает..." (просто пересылаем, в базу не пишем) ----
    socket.on('typing', (data) => {
      if (typeof data?.to === 'string') {
        socket.to(data.to).emit('typing', { from: userId });
      }
    });

    // ---- disconnect: закрыл вкладку или пропал интернет ----
    socket.on('disconnect', () => {
      const left = (onlineUsers.get(userId) || 1) - 1;
      if (left > 0) {
        onlineUsers.set(userId, left);
      } else {
        onlineUsers.delete(userId);
        io.emit('userOffline', userId);
      }
    });
  });

  return io;
};

// Отправить событие одному пользователю (во все его вкладки).
// Нужно там, где нет req.io, например в createNotification
const emitToUser = (userId, event, data) => {
  if (io) io.to(userId.toString()).emit(event, data);
};

const getIO = () => io;

module.exports = { initSocket, emitToUser, getIO };
