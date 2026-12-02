const mongoose = require('mongoose');

// Подключение к MongoDB. Строка подключения берётся из .env (MONGO_URI).
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1); // без базы сервер работать не может — завершаем процесс
  }
};

module.exports = connectDB;
