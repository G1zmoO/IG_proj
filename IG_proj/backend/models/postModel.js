const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    // Ссылка на автора: храним только его id, данные подтягиваем через populate
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true, // быстрый поиск всех постов одного пользователя
    },
    image: {
      type: String, // картинка в формате Base64
      required: [true, 'Image is required'],
    },
    caption: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2200, 'Caption must be at most 2200 characters'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Post', postSchema);
