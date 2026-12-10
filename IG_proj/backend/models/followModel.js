const mongoose = require('mongoose');

// Одна подписка = одна запись "follower подписан на following"
const followSchema = new mongoose.Schema(
  {
    follower: {
      type: mongoose.Schema.Types.ObjectId, // кто подписался
      ref: 'User',
      required: true,
    },
    following: {
      type: mongoose.Schema.Types.ObjectId, // на кого подписался
      ref: 'User',
      required: true,
      index: true, // быстро находим всех подписчиков пользователя
    },
  },
  { timestamps: true }
);

// Подписаться на одного человека можно только один раз.
// Этот же индекс ускоряет поиск "на кого подписан пользователь"
followSchema.index({ follower: 1, following: 1 }, { unique: true });

module.exports = mongoose.model('Follow', followSchema);
