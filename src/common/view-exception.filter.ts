import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { flash, safePath } from './flash.js';

const TITLES: Record<number, string> = {
  400: 'That request did not work',
  403: 'Action not allowed',
  404: 'Page not found',
};

@Catch()
export class ViewExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    if (res.headersSent) return;

    const status = exception instanceof HttpException ? exception.getStatus() : 500;

    // Not logged in: remember where they were going, then ask them to log in.
    if (status === 401) {
      const referer = req.get('referer');
      let target = req.originalUrl;
      if (req.method !== 'GET') {
        try {
          target = referer ? new URL(referer).pathname : '/';
        } catch {
          target = '/';
        }
      }
      req.session.returnTo = safePath(target);
      flash(req, 'error', 'Log in to continue.');
      return res.redirect('/login');
    }

    if (status >= 500) this.logger.error(exception);

    const message =
      status >= 500
        ? 'Something went wrong on our side. Try again in a moment.'
        : status === 404
          ? 'We could not find that page. It may have moved or never existed.'
          : exception instanceof HttpException
            ? exception.message
            : 'Something went wrong.';

    res.status(status).render('error', {
      title: TITLES[status] ?? 'Something went wrong',
      status,
      message,
    });
  }
}
