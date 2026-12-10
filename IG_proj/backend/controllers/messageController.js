const mongoose = require('mongoose');
const Message = require('../models/messageModel');
const User = require('../models/userModel');
const { createError } = require('../middlewares/errorMiddleware');

const USER_FIELDS = 'username fullName avatar';

// Комната Socket.io каждого пользователя называется его id.
// Шлём событие сразу обоим: получатель видит новое сообщение,
// а у отправителя оно появляется во всех его вкладках
const roomsOf = (message) => [message.sender._id.toString(), message.recipient._id.toString()];

// ---------- Общая функция для REST и сокета ----------

// Проверяет данные, сохраняет сообщение и возвращает его вместе с пользователями.
// Не знает про req/res, поэтому её вызывают и контроллер (POST), и сокет (sendMessage).
// Ошибки бросает через createError, а вызывающий сам решает, как их отдать
const createMessage = async (senderId, recipientId, text) => {
  // Из сокета может прийти что угодно, поэтому всё проверяем сами
  if (typeof recipientId !== 'string' || !mongoose.isValidObjectId(recipientId)) {
    throw createError(400, 'Invalid recipient id');
  }
  if (typeof text !== 'string' || !text.trim()) {
    throw createError(400, 'Message text is required');
  }
  if (recipientId === senderId.toString()) {
    throw createError(400, 'You cannot message yourself');
  }

  const recipientExists = await User.exists({ _id: recipientId });
  if (!recipientExists) {
    throw createError(404, 'User not found');
  }

  const message = await Message.create({ sender: senderId, recipient: recipientId, text });
  await message.populate([
    { path: 'sender', select: USER_FIELDS },
    { path: 'recipient', select: USER_FIELDS },
  ]);
  return message;
};

// ---------- Обработчики маршрутов ----------

// GET /api/messages/conversations — список диалогов (левая колонка в Messages):
// собеседник, последнее сообщение и сколько непрочитанных
const getConversations = async (req, res, next) => {
  try {
    const me = req.user._id;

    // Агрегация — цепочка шагов, которую MongoDB выполняет сама
    const conversations = await Message.aggregate([
      // 1. Все мои сообщения: и отправленные, и полученные
      { $match: { $or: [{ sender: me }, { recipient: me }] } },
      // 2. Новые сверху, чтобы на шаге 3 первым в группе было последнее сообщение
      { $sort: { createdAt: -1 } },
      // 3. Группируем по собеседнику: если отправил я — собеседник получатель, и наоборот
      {
        $group: {
          _id: { $cond: [{ $eq: ['$sender', me] }, '$recipient', '$sender'] },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$recipient', me] }, { $eq: ['$read', false] }] }, 1, 0],
            },
          },
        },
      },
      // 4. Диалог с самым свежим сообщением — первый
      { $sort: { 'lastMessage.createdAt': -1 } },
      // 5. Подтягиваем данные собеседника (как populate, только в агрегации)
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
          pipeline: [{ $project: { username: 1, fullName: 1, avatar: 1 } }],
        },
      },
      { $unwind: '$user' }, // массив из одного пользователя → просто объект
      {
        $project: {
          _id: 0,
          user: 1,
          unreadCount: 1,
          lastMessage: { _id: 1, text: 1, sender: 1, createdAt: 1, read: 1 },
        },
      },
    ]);

    res.json(conversations);
  } catch (error) {
    next(error);
  }
};

// GET /api/messages/:userId?limit=50&before=<дата> — переписка с пользователем.
// Отдаём последние limit сообщений (старые сверху). Чтобы получить более ранние,
// клиент присылает before — время самого старого сообщения, которое у него уже есть
const getMessages = async (req, res, next) => {
  try {
    const me = req.user._id;
    const { userId } = req.params;
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    const filter = {
      $or: [
        { sender: me, recipient: userId },
        { sender: userId, recipient: me },
      ],
    };

    if (req.query.before !== undefined) {
      const before = new Date(req.query.before);
      if (Number.isNaN(before.getTime())) {
        return res.status(400).json({ message: 'Invalid before date' });
      }
      filter.createdAt = { $lt: before };
    }

    // Берём последние limit (новые сверху), потом переворачиваем для чата
    const messages = await Message.find(filter).sort({ createdAt: -1 }).limit(limit);

    res.json(messages.reverse());
  } catch (error) {
    next(error);
  }
};

// POST /api/messages/:userId — отправить сообщение через REST. Тело: { text }
// В чате обычно используется сокет (sendMessage), а этот маршрут — для Postman
// и на случай, если сокет не подключён
const sendMessage = async (req, res, next) => {
  try {
    const message = await createMessage(req.user._id, req.params.userId, req.body.text);

    // req.io добавил middleware в server.js, через него контроллер шлёт события
    req.io.to(roomsOf(message)).emit('receiveMessage', message);

    res.status(201).json(message);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/messages/:userId/read — отметить прочитанными все сообщения от собеседника
const markConversationAsRead = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const { modifiedCount } = await Message.updateMany(
      { sender: userId, recipient: req.user._id, read: false },
      { read: true }
    );

    // Говорим собеседнику, что его сообщения прочитаны (для "Seen")
    if (modifiedCount > 0) {
      req.io.to(userId).emit('messagesRead', { by: req.user._id });
    }

    res.json({ updated: modifiedCount });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMessage,
  roomsOf,
  getConversations,
  getMessages,
  sendMessage,
  markConversationAsRead,
};
