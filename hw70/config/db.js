import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('Змінна середовища MONGO_URI не задана у файлі .env');
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('Успішне підключення до MongoDB Atlas через Mongoose');
  } catch (error) {
    console.error('Помилка підключення до MongoDB Atlas:', error.message);
    process.exit(1);
  }
};
