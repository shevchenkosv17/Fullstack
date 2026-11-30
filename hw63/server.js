import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticateJWT, SECRET_KEY } from './middleware/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

const users = [];

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.get('/', (req, res) => {
  const theme = req.cookies.theme || 'light';
  res.render('index', { theme, error: null });
});

app.post('/set-theme', (req, res) => {
  const { theme, redirectTo } = req.body;
  const selectedTheme = theme === 'dark' ? 'dark' : 'light';
  res.cookie('theme', selectedTheme, { maxAge: 30 * 24 * 60 * 60 * 1000 });
  res.redirect(redirectTo || '/');
});

app.post('/register', (req, res) => {
  const { username, password } = req.body;
  const theme = req.cookies.theme || 'light';

  if (!username || !password) {
    return res.status(400).render('index', { theme, error: 'Введіть ім’я користувача та пароль' });
  }

  const existingUser = users.find((u) => u.username === username);
  if (existingUser) {
    return res.status(409).render('index', { theme, error: 'Користувач із таким ім’ям вже існує' });
  }

  const newUser = { id: Date.now(), username, password };
  users.push(newUser);

  const token = jwt.sign({ id: newUser.id, username: newUser.username }, SECRET_KEY, {
    expiresIn: '1h',
  });

  res.cookie('token', token, {
    httpOnly: true,
    maxAge: 3600000,
  });

  if (req.is('application/json')) {
    return res.status(201).json({ message: 'Реєстрація успішна', user: { id: newUser.id, username: newUser.username } });
  }

  res.redirect('/profile');
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const theme = req.cookies.theme || 'light';
  const user = users.find((u) => u.username === username && u.password === password);

  if (!user) {
    return res.status(401).render('index', { theme, error: 'Невірне ім’я користувача або пароль' });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY, {
    expiresIn: '1h',
  });

  res.cookie('token', token, {
    httpOnly: true,
    maxAge: 3600000,
  });

  if (req.is('application/json')) {
    return res.json({ message: 'Вхід виконано успішно' });
  }

  res.redirect('/profile');
});

app.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/');
});

app.get('/profile', authenticateJWT, (req, res) => {
  const theme = req.cookies.theme || 'light';
  res.render('profile.ejs', { user: req.user, theme });
});

app.listen(PORT, () => {
  console.log(`Сервер запущено на http://localhost:${PORT}`);
});
