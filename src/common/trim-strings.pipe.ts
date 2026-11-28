import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';
import { trace } from './flow-trace.js';

/** Fields that must keep their exact characters. */
const KEEP_AS_IS = /password|_csrf/i;

/**
 * STAGE 4: Pipe (global, custom).
 * Trims leading and trailing spaces from every text field in a request body,
 * except passwords and the CSRF token.
 */
@Injectable()
export class TrimStringsPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata) {
    if (metadata.type !== 'body' || !value || typeof value !== 'object' || Array.isArray(value)) return value;

    trace('PIPE', 'TrimStringsPipe (global): trimming text fields in the request body');
    const cleaned: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(value)) {
      cleaned[key] = typeof field === 'string' && !KEEP_AS_IS.test(key) ? field.trim() : field;
    }
    return cleaned;
  }
}
