const mongoose = require('mongoose');

// Личное сообщение в чате: кто отправил, кому, текст и время (createdAt из timestamps)
const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Message text is required'],
      trim: true,
      maxlength: [1000, 'Message must be at most 1000 characters'],
    },
    read: {
      type: Boolean,
      default: false, // прочитал ли получатель
    },
  },
  { timestamps: true }
);

// Главный запрос — переписка двух людей по времени. Индекс под него
messageSchema.index({ sender: 1, recipient: 1, createdAt: -1 });
// Для подсчёта непрочитанных: "мне, не прочитано"
messageSchema.index({ recipient: 1, read: 1 });

module.exports = mongoose.model('Message', messageSchema);
