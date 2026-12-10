const mongoose = require('mongoose');

// Подключаемся к MongoDB. Адрес базы берём из .env (MONGO_URI)
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1); // без базы сервер не работает, поэтому выходим
  }
};

module.exports = connectDB;
