import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      default: 'Загальне',
    },
    content: {
      type: String,
      required: true,
    },
    author: {
      type: String,
      default: 'Адміністратор',
    },
  },
  { timestamps: true }
);

export const Article = mongoose.model('Article', articleSchema);
