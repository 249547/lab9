import { randomBytes } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { CartService } from '../cart/cart.service.js';
import type { UsersService } from '../users/users.service.js';

/**
 * Makes the logged-in user, cart count, flash messages and CSRF token
 * available to every template.
 */
export function localsMiddleware(users: UsersService, cart: CartService) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const session = req.session;

      session.csrf ??= randomBytes(24).toString('hex');
      res.locals.csrfToken = session.csrf;
      res.locals.currentUrl = req.originalUrl;

      res.locals.flash = session.flash ?? [];
      delete session.flash;

      if (session.userId) {
        const user = await users.findById(session.userId);
        if (user) {
          res.locals.user = { id: user.id, name: user.name };
          res.locals.cartCount = await cart.count(user.id);
        } else {
          delete session.userId;
        }
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
