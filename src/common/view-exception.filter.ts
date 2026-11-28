import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { messageOf } from './exception-message.js';
import { flash, safePath } from './flash.js';
import { trace } from './flow-trace.js';

const TITLES: Record<number, string> = {
  400: 'That request did not work',
  403: 'Action not allowed',
  404: 'Page not found',
};

/** The page the visitor came from (path only), or null when it is unknown. */
function previousPage(req: Request): string | null {
  const referer = req.get('referer');
  if (!referer) return null;
  try {
    const url = new URL(referer);
    return safePath(url.pathname + url.search, '/');
  } catch {
    return null;
  }
}

/**
 * STAGE 8: Exception filter (global).
 * Anything thrown by a guard, pipe, controller or service ends up here and becomes
 * a redirect (login, or back to the form) or an error page.
 */
@Catch()
export class ViewExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    if (res.headersSent) return;

    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    trace('FILTER', `ViewExceptionFilter (global): caught ${exception instanceof Error ? exception.constructor.name : 'error'} (${status})`);

    // Not logged in: remember where they were going, then ask them to log in.
    if (status === 401) {
      const target = req.method === 'GET' ? req.originalUrl : (previousPage(req) ?? '/');
      req.session.returnTo = safePath(target);
      flash(req, 'error', 'Log in to continue.');
      return res.redirect('/login');
    }

    // A form failed validation: send the visitor back to it with the reason.
    if (status === 400 && req.method !== 'GET') {
      const back = previousPage(req);
      if (back) {
        flash(req, 'error', messageOf(exception, status));
        return res.redirect(back);
      }
    }

    if (status >= 500) this.logger.error(exception);

    const message =
      status >= 500
        ? messageOf(exception, status)
        : status === 404
          ? 'We could not find that page. It may have moved or never existed.'
          : messageOf(exception, status);

    res.status(status).render('error', {
      title: TITLES[status] ?? 'Something went wrong',
      status,
      message,
    });
  }
}
