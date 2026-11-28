import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { trace } from './flow-trace.js';

/**
 * STAGE 2: Guard (controller level).
 * Authentication: lets logged-in visitors through; everyone else is sent to the login page.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.session?.userId) {
      trace('GUARD', `AuthGuard (controller): user #${req.session.userId} is logged in, allowed`);
      return true;
    }
    trace('GUARD', 'AuthGuard (controller): not logged in, denied');
    throw new UnauthorizedException();
  }
}
