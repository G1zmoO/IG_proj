const mongoose = require('mongoose');

// Сообщение в чате: кто отправил, кому, текст и время (createdAt из timestamps)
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

// Самый частый запрос — переписка двух людей по времени, индекс под него
messageSchema.index({ sender: 1, recipient: 1, createdAt: -1 });
// Для подсчёта непрочитанных: "мне и не прочитано"
messageSchema.index({ recipient: 1, read: 1 });

module.exports = mongoose.model('Message', messageSchema);
