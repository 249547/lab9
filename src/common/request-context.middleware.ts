import { randomBytes } from 'node:crypto';
import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { requestStore, trace } from './flow-trace.js';

/**
 * STAGE 1: Middleware (runs before anything else in Nest).
 * Gives the request an id, starts the per-request trace and logs when the response is sent.
 */
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const store = { id: randomBytes(3).toString('hex'), step: 0, startedAt: Date.now() };
    res.setHeader('X-Request-Id', store.id);

    requestStore.run(store, () => {
      trace('MIDDLEWARE', `RequestContextMiddleware: ${req.method} ${req.originalUrl}`);

      // The last step of every request: the response leaving the server.
      res.on('finish', () => {
        trace('RESPONSE', `${res.statusCode} sent after ${Date.now() - store.startedAt}ms`, store);
      });
      next();
    });
  }
}
