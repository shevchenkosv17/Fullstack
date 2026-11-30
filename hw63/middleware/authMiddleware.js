import jwt from 'jsonwebtoken';

const SECRET_KEY = 'super_secret_jwt_key_hw63';

export const authenticateJWT = (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: 'Доступ заборонено. Токен відсутній' });
  }

  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Недійсний або прострочений токен' });
  }
};

export { SECRET_KEY };
