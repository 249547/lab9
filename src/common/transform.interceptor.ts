import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { map, Observable } from 'rxjs';
import { trace } from './flow-trace.js';

/**
 * STAGES 3 and 7: Interceptor (controller level, used by the JSON API).
 * Wraps whatever the handler returns in a consistent { success, data, meta } envelope.
 * Page controllers write their own response with res.render(), so they do not use this.
 */
@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    trace('INTERCEPTOR (before)', 'TransformInterceptor (controller): will wrap the result in { success, data, meta }');

    return next.handle().pipe(
      map((data) => {
        trace('INTERCEPTOR (after)', 'TransformInterceptor (controller): wrapped result');
        return {
          success: true,
          data,
          meta: { path: req.originalUrl, timestamp: new Date().toISOString() },
        };
      }),
    );
  }
}
