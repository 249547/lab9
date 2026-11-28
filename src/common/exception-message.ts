import { HttpException } from '@nestjs/common';

/** Plain-text message for an error. ValidationPipe errors carry a list; the first one is used. */
export function messageOf(exception: unknown, status: number): string {
  if (status >= 500) return 'Something went wrong on our side. Try again in a moment.';
  if (!(exception instanceof HttpException)) return 'Something went wrong.';

  const body = exception.getResponse();
  const message = typeof body === 'object' && body !== null ? (body as { message?: unknown }).message : body;
  if (Array.isArray(message) && message.length) return String(message[0]);
  if (typeof message === 'string' && message) return message;
  return exception.message;
}
