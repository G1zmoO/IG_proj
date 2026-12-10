const mongoose = require('mongoose');

// Уведомление: "sender сделал type" для recipient.
// Например: "sashaa liked your photo", "sashaa started following you"
const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId, // кому уведомление
      ref: 'User',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId, // кто это сделал
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['like', 'comment', 'follow', 'post'], // post — новый пост того, на кого подписан
      required: true,
    },
    post: {
      type: mongoose.Schema.Types.ObjectId, // для лайка и комментария: какой пост
      ref: 'Post',
    },
    comment: {
      type: mongoose.Schema.Types.ObjectId, // для комментария: какой именно
      ref: 'Comment',
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Самый частый запрос — "мои уведомления, новые сверху", индекс под него
notificationSchema.index({ recipient: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
