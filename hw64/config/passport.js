import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import bcrypt from 'bcryptjs';

export const configurePassport = (passport, users) => {
  passport.use(
    new LocalStrategy(
      { usernameField: 'email', passwordField: 'password' },
      async (email, password, done) => {
        try {
          const user = users.find((u) => u.email === email.toLowerCase());
          if (!user) {
            return done(null, false, { message: 'Користувача з таким email не знайдено' });
          }

          if (!user.password) {
            return done(null, false, { message: 'Цей акаунт створено через Google. Увійдіть через Google' });
          }

          const isMatch = await bcrypt.compare(password, user.password);
          if (!isMatch) {
            return done(null, false, { message: 'Невірний пароль' });
          }

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  if (
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_CLIENT_ID !== 'your_google_client_id'
  ) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback',
        },
        (accessToken, refreshToken, profile, done) => {
          const email = profile.emails?.[0]?.value?.toLowerCase();
          if (!email) {
            return done(null, false, { message: 'Не вдалося отримати email з Google' });
          }

          let user = users.find((u) => u.email === email);
          if (!user) {
            user = {
              id: Date.now(),
              email,
              googleId: profile.id,
              password: null,
            };
            users.push(user);
          } else if (!user.googleId) {
            user.googleId = profile.id;
          }

          return done(null, user);
        }
      )
    );
  }

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser((id, done) => {
    const user = users.find((u) => u.id === id);
    done(null, user || false);
  });
};
