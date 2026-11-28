import { timingSafeEqual } from 'node:crypto';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { trace } from './flow-trace.js';

/**
 * STAGE 2: Guard (global).
 * Rejects any form submission that does not carry this session's CSRF token.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      trace('GUARD', `CsrfGuard (global): ${req.method} is read-only, allowed`);
      return true;
    }

    const sent = req.body?._csrf;
    const expected = req.session?.csrf;
    if (
      typeof sent === 'string' &&
      expected &&
      sent.length === expected.length &&
      timingSafeEqual(Buffer.from(sent), Buffer.from(expected))
    ) {
      trace('GUARD', 'CsrfGuard (global): CSRF token valid, allowed');
      return true;
    }
    trace('GUARD', 'CsrfGuard (global): CSRF token missing or wrong, denied');
    throw new ForbiddenException('Your session expired. Reload the page and try again.');
  }
}
