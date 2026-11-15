import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import session from 'express-session';
import hbs from 'hbs';
import { join } from 'node:path';
import { AppModule } from './app.module.js';
import { CartService } from './cart/cart.service.js';
import { registerHelpers } from './common/helpers.js';
import { localsMiddleware } from './common/locals.middleware.js';
import { UsersService } from './users/users.service.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const root = join(import.meta.dirname, '..');

  // Static files first, so they never create sessions.
  app.useStaticAssets(join(root, 'public'));

  app.setBaseViewsDir(join(root, 'views'));
  app.setViewEngine('hbs');
  hbs.registerPartials(join(root, 'views', 'partials'));
  registerHelpers(hbs);

  const secret = process.env.SESSION_SECRET ?? 'dev-only-secret-change-me';
  if (process.env.NODE_ENV === 'production' && secret === 'dev-only-secret-change-me') {
    throw new Error('Set SESSION_SECRET before running in production.');
  }

  // The default MemoryStore is fine for development; use a persistent store in production.
  app.use(
    session({
      secret,
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 },
    }),
  );
  app.use(localsMiddleware(app.get(UsersService), app.get(CartService)));

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`Store running at http://localhost:${port}`);
}

await bootstrap();
