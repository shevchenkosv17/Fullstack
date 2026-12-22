import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email є обов’язковим'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Некоректний формат електронної пошти'],
    },
    password: {
      type: String,
      default: null,
      minlength: [6, 'Пароль має містити щонайменше 6 символів'],
    },
    googleId: {
      type: String,
      default: null,
      sparse: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model('User', userSchema);
