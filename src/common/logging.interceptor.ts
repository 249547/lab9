import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { trace } from './flow-trace.js';

/**
 * STAGES 3 and 7: Interceptor (global).
 * Code before next.handle() runs before the pipes and the controller;
 * code inside tap() runs after the controller has returned (or thrown).
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = Date.now();
    trace('INTERCEPTOR (before)', `LoggingInterceptor (global): about to run ${context.getClass().name}.${context.getHandler().name}()`);

    return next.handle().pipe(
      tap({
        next: () => trace('INTERCEPTOR (after)', `LoggingInterceptor (global): handler finished in ${Date.now() - started}ms`),
        error: (err: Error) =>
          trace('INTERCEPTOR (after)', `LoggingInterceptor (global): handler threw ${err.constructor.name} after ${Date.now() - started}ms`),
      }),
    );
  }
}
