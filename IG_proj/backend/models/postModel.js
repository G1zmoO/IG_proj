const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    // Автор: храним только его id, остальное подтягиваем через populate
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true, // быстро находим все посты пользователя
    },
    image: {
      type: String, // картинка в Base64
      required: [true, 'Image is required'],
    },
    caption: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2200, 'Caption must be at most 2200 characters'],
    },
    // Счётчики храним прямо в посте, чтобы лента не считала лайки заново для каждого поста.
    // Меняются только через $inc в контроллерах лайков и комментариев
    likesCount: {
      type: Number,
      default: 0,
    },
    commentsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Post', postSchema);
