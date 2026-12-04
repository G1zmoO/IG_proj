const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { createMessage, roomsOf } = require('../controllers/messageController');

let io = null; // один экземпляр Socket.io на всё приложение

// Кто сейчас онлайн: userId → сколько у него открыто подключений (вкладок).
// Пользователь офлайн, только когда закрыл последнюю вкладку
const onlineUsers = new Map();

// Превращает ошибку в понятный текст для ответа клиенту сокета
const errorToMessage = (error) => {
  if (error.statusCode) return error.message; // наша ошибка из createError
  if (error.name === 'ValidationError') return Object.values(error.errors)[0].message;
  console.error('Socket error:', error);
  return 'Server error';
};

// Подключает Socket.io к HTTP-серверу. Вызывается один раз в server.js
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' },
  });

  // ---- Авторизация: тот же JWT, что и для REST ----
  // io.use — middleware сокетов, выполняется один раз при подключении.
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

      socket.userId = decoded.id; // дальше знаем, кто этот сокет
      next();
    } catch (error) {
      next(new Error('Not authorized, invalid token'));
    }
  });

  // ---- connect: пользователь подключился ----
  io.on('connection', (socket) => {
    const { userId } = socket;

    // Личная комната пользователя: её имя — его id.
    // Чтобы отправить что-то пользователю, шлём событие в его комнату
    socket.join(userId);

    // Онлайн-статус: новичку — список всех, кто онлайн; остальным — что он появился
    const connections = (onlineUsers.get(userId) || 0) + 1;
    onlineUsers.set(userId, connections);
    socket.emit('onlineUsers', [...onlineUsers.keys()]);
    if (connections === 1) {
      socket.broadcast.emit('userOnline', userId);
    }

    // ---- sendMessage: клиент отправляет сообщение ----
    // data = { to: id получателя, text }, ack — функция-ответ (подтверждение доставки на сервер)
    socket.on('sendMessage', async (data, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const message = await createMessage(userId, data?.to, data?.text);

        // receiveMessage — в комнаты получателя и отправителя
        io.to(roomsOf(message)).emit('receiveMessage', message);
        reply({ ok: true, message });
      } catch (error) {
        reply({ ok: false, error: errorToMessage(error) });
      }
    });

    // ---- typing: "собеседник печатает..." (только пересылаем, в базу не пишем) ----
    socket.on('typing', (data) => {
      if (typeof data?.to === 'string') {
        socket.to(data.to).emit('typing', { from: userId });
      }
    });

    // ---- disconnect: закрыл вкладку или пропала сеть ----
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

// Отправить событие конкретному пользователю (во все его вкладки).
// Используется там, где нет req.io — например, в createNotification
const emitToUser = (userId, event, data) => {
  if (io) io.to(userId.toString()).emit(event, data);
};

const getIO = () => io;

module.exports = { initSocket, emitToUser, getIO };
