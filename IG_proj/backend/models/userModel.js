const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10; // сколько раз bcrypt "перемешивает" пароль: больше — надёжнее, но медленнее

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username must be at most 30 characters'],
      match: [/^[a-z0-9._]+$/, 'Username can contain only letters, numbers, dots and underscores'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [50, 'Full name must be at most 50 characters'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
    },
    // Поля профиля (заполняются потом, на странице Edit profile)
    bio: {
      type: String,
      default: '',
      maxlength: [150, 'Bio must be at most 150 characters'],
    },
    website: {
      type: String,
      default: '',
      trim: true,
      maxlength: [100, 'Website must be at most 100 characters'],
    },
    avatar: {
      type: String, // картинка в Base64
      default: '',
    },
    // Сброс пароля: хэш токена из ссылки и до какого времени он действует.
    // select: false — эти поля не достаются из базы, если их не попросить явно
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true } // сам добавляет createdAt и updatedAt
);

// Перед сохранением хэшируем пароль, если он новый или изменился
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

// Сравниваем введённый пароль с хэшем из базы
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Пароль никогда не уходит клиенту: убираем его при переводе в JSON
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpires;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
