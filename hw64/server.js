import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import passport from 'passport';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { configurePassport } from './config/passport.js';
import { ensureAuthenticated } from './middleware/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const users = [];

configurePassport(passport, users);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.set('trust proxy', 1);
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'super_secret_session_key_hw64',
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
  const message = req.session.message || null;
  const resetLink = req.session.resetLink || null;

  delete req.session.error;
  delete req.session.message;
  delete req.session.resetLink;

  res.render('index', { theme, error, message, resetLink });
});

app.post('/set-theme', (req, res) => {
  const { theme, redirectTo } = req.body;
  req.session.theme = theme === 'dark' ? 'dark' : 'light';
  res.redirect(redirectTo || '/');
});

app.post('/register', async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    req.session.error = 'Введіть email та пароль';
    return res.redirect('/');
  }

  const normalizedEmail = email.toLowerCase();
  const existingUser = users.find((u) => u.email === normalizedEmail);

  if (existingUser) {
    req.session.error = 'Користувач із таким email вже існує';
    return res.redirect('/');
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = {
    id: Date.now(),
    email: normalizedEmail,
    password: hashedPassword,
  };
  users.push(newUser);

  req.login(newUser, (err) => {
    if (err) {
      return next(err);
    }
    return res.redirect('/protected');
  });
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
    req.session.error = 'Google OAuth не налаштовано: вкажіть GOOGLE_CLIENT_ID та GOOGLE_CLIENT_SECRET у файлі .env';
    return res.redirect('/');
  }
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});

app.get('/auth/google/callback', (req, res, next) => {
  passport.authenticate('google', { failureRedirect: '/' })(req, res, () => {
    res.redirect('/protected');
  });
});

app.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  const user = users.find((u) => u.email === email?.toLowerCase());

  if (!user) {
    req.session.error = 'Користувача з таким email не знайдено';
    return res.redirect('/');
  }

  const token = crypto.randomBytes(20).toString('hex');
  user.resetToken = token;
  user.resetTokenExpires = Date.now() + 3600000;

  const resetLink = `/reset-password/${token}`;
  console.log(`Посилання для відновлення пароля (${user.email}): http://localhost:${PORT}${resetLink}`);

  req.session.message = `Лист для скидання пароля сформовано для ${user.email}.`;
  req.session.resetLink = resetLink;
  res.redirect('/');
});

app.get('/reset-password/:token', (req, res) => {
  const { token } = req.params;
  const theme = req.session.theme || 'light';
  const user = users.find((u) => u.resetToken === token && u.resetTokenExpires > Date.now());

  if (!user) {
    req.session.error = 'Посилання для відновлення пароля недійсне або прострочене';
    return res.redirect('/');
  }

  res.render('reset-password', { token, theme });
});

app.post('/reset-password/:token', async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;
  const user = users.find((u) => u.resetToken === token && u.resetTokenExpires > Date.now());

  if (!user) {
    req.session.error = 'Посилання для відновлення пароля недійсне або прострочене';
    return res.redirect('/');
  }

  user.password = await bcrypt.hash(password, 10);
  delete user.resetToken;
  delete user.resetTokenExpires;

  req.session.message = 'Пароль успішно оновлено. Тепер ви можете увійти з новим паролем.';
  res.redirect('/');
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

app.get('/protected', ensureAuthenticated, (req, res) => {
  const theme = req.session.theme || 'light';
  res.render('protected.ejs', {
    user: req.user,
    theme,
    sessionId: req.sessionID,
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущено на http://localhost:${PORT}`);
});
