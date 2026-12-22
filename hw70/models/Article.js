import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Назва статті є обов’язковою'],
      trim: true,
      minlength: [3, 'Назва статті має містити щонайменше 3 символи'],
      maxlength: [150, 'Назва статті не може перевищувати 150 символів'],
    },
    category: {
      type: String,
      required: [true, 'Категорія є обов’язковою'],
      trim: true,
      default: 'Загальне',
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Вміст статті є обов’язковим'],
      trim: true,
      minlength: [10, 'Текст статті має містити щонайменше 10 символів'],
    },
    author: {
      type: String,
      trim: true,
      default: 'Адміністратор',
      maxlength: [80, 'Ім’я автора не може перевищувати 80 символів'],
    },
  },
  {
    timestamps: true,
  }
);

articleSchema.index({ category: 1, createdAt: -1 });
articleSchema.index({ title: 'text' });

export const Article = mongoose.model('Article', articleSchema);
