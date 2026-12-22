import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import passport from 'passport';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import { configurePassport } from './config/passport.js';
import { ensureAuthenticated } from './middleware/authMiddleware.js';
import { User } from './models/User.js';
import { Article } from './models/Article.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const seedInitialArticles = async () => {
  const count = await Article.countDocuments();
  if (count === 0) {
    await Article.insertMany([
      {
        title: 'Інтеграція MongoDB Atlas із Express.js',
        category: 'Бази даних',
        content: 'Дані успішно завантажено з хмарного кластера MongoDB Atlas за допомогою Mongoose ODM.',
        author: 'Система',
      },
      {
        title: 'Автентифікація користувачів через Passport.js',
        category: 'Безпека',
        content: 'Облікові записи та сесії зберігаються надійно, а паролі хешуються алгоритмом bcrypt.',
        author: 'Сергій',
      },
      {
        title: 'Архітектура MVC у застосунках Node.js',
        category: 'Архітектура',
        content: 'Розділення моделей даних, маршрутів та шаблонів PUG і EJS робить код чистим і масштабованим.',
        author: 'Викладач',
      },
    ]);
  }
};

configurePassport(passport);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.set('trust proxy', 1);
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'super_secret_session_key_hw70',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.get('/', (req, res) => {
  const theme = req.session.theme || 'light';
  const error = req.session.error || null;
  delete req.session.error;
  res.render('index', { theme, error, user: req.user || null });
});

app.post('/set-theme', (req, res) => {
  const { theme, redirectTo } = req.body;
  req.session.theme = theme === 'dark' ? 'dark' : 'light';
  res.redirect(redirectTo || '/');
});

app.post('/register', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      req.session.error = 'Введіть email та пароль';
      return res.redirect('/');
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      req.session.error = 'Користувач із таким email вже існує';
      return res.redirect('/');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      email: normalizedEmail,
      password: hashedPassword,
    });

    req.login(newUser, (err) => {
      if (err) {
        return next(err);
      }
      return res.redirect('/protected');
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      req.session.error = Object.values(error.errors)
        .map((e) => e.message)
        .join(', ');
      return res.redirect('/');
    }
    next(error);
  }
});

app.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) {
      return next(err);
    }
    if (!user) {
      req.session.error = info?.message || 'Невірний email або пароль';
      return res.redirect('/');
    }
    req.login(user, (loginErr) => {
      if (loginErr) {
        return next(loginErr);
      }
      return res.redirect('/protected');
    });
  })(req, res, next);
});

app.get('/auth/google', (req, res, next) => {
  if (
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET ||
    process.env.GOOGLE_CLIENT_ID === 'your_google_client_id'
  ) {
    req.session.error = 'Google OAuth не налаштовано у файлі .env';
    return res.redirect('/');
  }
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});

app.get('/auth/google/callback', (req, res, next) => {
  passport.authenticate('google', { failureRedirect: '/' })(req, res, () => {
    res.redirect('/protected');
  });
});

app.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.redirect('/');
    });
  });
});

app.get('/articles', async (req, res, next) => {
  try {
    const theme = req.session.theme || 'light';
    const articles = await Article.find().sort({ createdAt: -1 }).lean();
    res.render('articles', { articles, theme, user: req.user || null });
  } catch (error) {
    next(error);
  }
});

app.get('/articles/category/:category', async (req, res, next) => {
  try {
    const theme = req.session.theme || 'light';
    const category = decodeURIComponent(req.params.category);
    const articles = await Article.find({ category }).sort({ createdAt: -1 }).lean();
    res.render('articles', { articles, theme, user: req.user || null, selectedCategory: category });
  } catch (error) {
    next(error);
  }
});

app.get('/api/articles', async (req, res, next) => {
  try {
    const { fields, category } = req.query;
    const filter = category ? { category } : {};
    const projection = {};

    if (fields) {
      fields.split(',').forEach((field) => {
        projection[field.trim()] = 1;
      });
    }

    const articles = await Article.find(filter, projection).sort({ createdAt: -1 }).lean();
    res.status(200).json(articles);
  } catch (error) {
    next(error);
  }
});

app.get('/api/articles/stream', async (req, res, next) => {
  try {
    const cursor = Article.find({}).cursor();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.write('[\n');

    let isFirst = true;
    for await (const doc of cursor) {
      if (!isFirst) {
        res.write(',\n');
      }
      res.write(JSON.stringify(doc));
      isFirst = false;
    }

    res.write('\n]');
    res.end();
  } catch (error) {
    next(error);
  }
});

app.get('/api/articles/stats', async (req, res, next) => {
  try {
    const stats = await Article.aggregate([
      {
        $group: {
          _id: '$category',
          articlesCount: { $sum: 1 },
          avgContentLength: { $avg: { $strLenCP: '$content' } },
          uniqueAuthors: { $addToSet: '$author' },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          articlesCount: 1,
          avgContentLength: { $round: ['$avgContentLength', 1] },
          uniqueAuthorsCount: { $size: '$uniqueAuthors' },
          uniqueAuthors: 1,
        },
      },
      {
        $sort: { articlesCount: -1 },
      },
    ]);

    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
});

app.get('/api/articles/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Некоректний формат ID' });
    }

    const article = await Article.findById(id).lean();
    if (!article) {
      return res.status(404).json({ message: 'Статтю не знайдено' });
    }

    res.status(200).json(article);
  } catch (error) {
    next(error);
  }
});

app.post('/api/articles', async (req, res, next) => {
  try {
    const { title, category, content, author } = req.body;
    const createdArticle = await Article.create({
      title,
      category,
      content,
      author,
    });

    res.status(201).json({
      message: 'Статтю успішно створено',
      insertedId: createdArticle._id,
      article: createdArticle,
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/articles/many', async (req, res, next) => {
  try {
    const articles = req.body;
    if (!Array.isArray(articles) || articles.length === 0) {
      return res.status(400).json({ message: 'Очікується непорожній масив статей' });
    }

    const createdArticles = await Article.insertMany(articles, { ordered: true });
    res.status(201).json({
      message: 'Статті успішно додано',
      insertedCount: createdArticles.length,
      articles: createdArticles,
    });
  } catch (error) {
    next(error);
  }
});

app.patch('/api/articles/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Некоректний формат ID' });
    }

    const updatedArticle = await Article.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!updatedArticle) {
      return res.status(404).json({ message: 'Статтю не знайдено' });
    }

    res.status(200).json({
      message: 'Статтю оновлено',
      article: updatedArticle,
    });
  } catch (error) {
    next(error);
  }
});

app.patch('/api/articles', async (req, res, next) => {
  try {
    const { filter, update } = req.body;
    if (!filter || !update) {
      return res.status(400).json({ message: 'Потрібно передати об’єкти filter та update' });
    }

    const result = await Article.updateMany(filter, { $set: update }, { runValidators: true });

    res.status(200).json({
      message: 'Статті оновлено',
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
});

app.put('/api/articles/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Некоректний формат ID' });
    }
    const { title, category, content, author } = req.body;
    const replacedArticle = await Article.findOneAndReplace(
      { _id: id },
      {
        title,
        category: category || 'Загальне',
        content,
        author: author || 'Адміністратор',
      },
      { new: true, runValidators: true }
    );
    if (!replacedArticle) {
      return res.status(404).json({ message: 'Статтю не знайдено' });
    }
    res.status(200).json({
      message: 'Статтю повністю замінено',
      article: replacedArticle,
    });
  } catch (error) {
    next(error);
  }
});
app.delete('/api/articles/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Некоректний формат ID' });
    }
    const deletedArticle = await Article.findByIdAndDelete(id);
    if (!deletedArticle) {
      return res.status(404).json({ message: 'Статтю не знайдено' });
    }
    res.status(200).json({
      message: 'Статтю видалено',
      deletedArticle,
    });
  } catch (error) {
    next(error);
  }
});
app.delete('/api/articles', async (req, res, next) => {
  try {
    const filter = req.body;
    if (!filter || Object.keys(filter).length === 0) {
      return res.status(400).json({ message: 'Вкажіть фільтр для видалення, щоб уникнути очищення всієї колекції' });
    }
    const result = await Article.deleteMany(filter);
    res.status(200).json({
      message: 'Статті видалено',
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    next(error);
  }
});
app.get('/protected', ensureAuthenticated, async (req, res, next) => {
  try {
    const theme = req.session.theme || 'light';
    const usersCount = await User.countDocuments();
    const articlesCount = await Article.countDocuments();
    res.render('protected.ejs', {
      user: req.user,
      theme,
      sessionId: req.sessionID,
      usersCount,
      articlesCount,
    });
  } catch (error) {
    next(error);
  }
});
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: 'Помилка валідації даних', errors: messages });
  }
  console.error(err);
  res.status(500).json({ message: 'Внутрішня помилка сервера' });
});
const startServer = async () => {
  await connectDB();
  await seedInitialArticles();
  app.listen(PORT, () => {
    console.log(`Сервер запущено на http://localhost:${PORT}`);
  });
}

startServer();
