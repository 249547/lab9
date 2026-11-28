import { randomBytes } from 'node:crypto';
import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { CartService } from '../cart/cart.service.js';
import { UsersService } from '../users/users.service.js';
import { trace } from './flow-trace.js';

/**
 * STAGE 1: Middleware.
 * Makes the logged-in user, cart count, flash messages and CSRF token available
 * to every template.
 */
@Injectable()
export class LocalsMiddleware implements NestMiddleware {
  constructor(
    private readonly users: UsersService,
    private readonly cart: CartService,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    try {
      const session = req.session;

      session.csrf ??= randomBytes(24).toString('hex');
      res.locals.csrfToken = session.csrf;
      res.locals.currentUrl = req.originalUrl;

      res.locals.flash = session.flash ?? [];
      delete session.flash;

      if (session.userId) {
        const user = await this.users.findById(session.userId);
        if (user) {
          res.locals.user = { id: user.id, name: user.name, role: user.role, isAdmin: user.role === 'admin' };
          res.locals.cartCount = await this.cart.count(user.id);
        } else {
          delete session.userId;
        }
      }
      trace('MIDDLEWARE', `LocalsMiddleware: ${res.locals.user ? `user #${res.locals.user.id}` : 'guest'}, CSRF token ready`);
      next();
    } catch (err) {
      next(err);
    }
  }
}
