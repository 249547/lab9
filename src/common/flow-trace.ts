import { AsyncLocalStorage } from 'node:async_hooks';
import { Logger } from '@nestjs/common';

/**
 * Request flow tracing.
 *
 * Every request gets a short id and a step counter. Each stage of the NestJS request
 * lifecycle calls trace(), so the console shows the real order things ran in.
 * Turn it off with FLOW_TRACE=false (it is on by default outside production).
 */
export interface RequestStore {
  id: string;
  step: number;
  startedAt: number;
}

export const requestStore = new AsyncLocalStorage<RequestStore>();

export type Stage =
  | 'MIDDLEWARE'
  | 'GUARD'
  | 'INTERCEPTOR (before)'
  | 'PIPE'
  | 'CONTROLLER'
  | 'SERVICE'
  | 'INTERCEPTOR (after)'
  | 'FILTER'
  | 'RESPONSE';

const logger = new Logger('RequestFlow');

function enabled(): boolean {
  if (process.env.FLOW_TRACE) return process.env.FLOW_TRACE === 'true';
  return process.env.NODE_ENV !== 'production';
}

/** Log one step of the current request. Safe to call from anywhere (does nothing outside a request). */
export function trace(stage: Stage, message: string, store = requestStore.getStore()) {
  if (!enabled() || !store) return;
  store.step += 1;
  logger.log(`[${store.id}] ${String(store.step).padStart(2, '0')} ${stage.padEnd(20)} ${message}`);
}
