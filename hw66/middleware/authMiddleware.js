export const ensureAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }

  if (req.accepts('html')) {
    req.session.error = 'Доступ заборонено. Будь ласка, увійдіть в акаунт';
    return res.redirect('/');
  }

  return res.status(401).json({ message: 'Доступ заборонено. Сесія відсутня або недійсна' });
};
