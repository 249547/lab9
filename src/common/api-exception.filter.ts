import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { messageOf } from './exception-message.js';
import { trace } from './flow-trace.js';

/**
 * STAGE 8: Exception filter (controller level, used by the JSON API).
 * Because it is attached to the API controller, it runs before the global page filter
 * and answers with JSON instead of an error page or a login redirect.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ApiErrors');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    if (status >= 500) this.logger.error(exception);
    trace('FILTER', `ApiExceptionFilter (controller): ${status}, answering with JSON`);

    res.status(status).json({
      success: false,
      error: { status, message: messageOf(exception, status) },
      meta: { path: req.originalUrl, timestamp: new Date().toISOString() },
    });
  }
}
