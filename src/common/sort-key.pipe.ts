import { Injectable, PipeTransform } from '@nestjs/common';
import { trace } from './flow-trace.js';

export const SORT_KEYS = ['featured', 'price-asc', 'price-desc', 'name'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

/**
 * STAGE 4: Pipe (parameter level, custom).
 * Turns the ?sort= query value into a known sort key. Anything unknown falls back to "featured".
 */
@Injectable()
export class SortKeyPipe implements PipeTransform<unknown, SortKey> {
  transform(value: unknown): SortKey {
    const key = SORT_KEYS.find((k) => k === value) ?? 'featured';
    trace('PIPE', `SortKeyPipe (parameter): ?sort=${JSON.stringify(value ?? null)} -> "${key}"`);
    return key;
  }
}
