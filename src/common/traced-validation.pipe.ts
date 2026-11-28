import { ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { trace } from './flow-trace.js';

const PLAIN_TYPES: unknown[] = [String, Number, Boolean, Array, Object, undefined];

/**
 * STAGE 4: Pipe (global).
 * Nest's ValidationPipe, checking every request body that is typed as a DTO class
 * (see the dto folders). It also logs each validation to the request trace.
 */
export class TracedValidationPipe extends ValidationPipe {
  override async transform(value: unknown, metadata: ArgumentMetadata) {
    if (metadata.type !== 'custom' && !PLAIN_TYPES.includes(metadata.metatype)) {
      trace('PIPE', `ValidationPipe (global): checking ${metadata.type} against ${metadata.metatype?.name}`);
    }
    return super.transform(value, metadata);
  }
}
