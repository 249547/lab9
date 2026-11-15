import { timingSafeEqual } from 'node:crypto';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';

/** Rejects any form submission that does not carry this session's token. */
@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;

    const sent = req.body?._csrf;
    const expected = req.session?.csrf;
    if (
      typeof sent === 'string' &&
      expected &&
      sent.length === expected.length &&
      timingSafeEqual(Buffer.from(sent), Buffer.from(expected))
    ) {
      return true;
    }
    throw new ForbiddenException('Your session expired. Reload the page and try again.');
  }
}
