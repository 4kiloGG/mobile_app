import { EventEmitter } from 'events';

const emitter = new EventEmitter();

export const AppEvents = {
  BLOG_CHANGED: 'BLOG_CHANGED',
  FORUM_CHANGED: 'FORUM_CHANGED'
} as const;

export function emit(event: string, payload?: unknown) { emitter.emit(event, payload); }
export function listen<T = unknown>(event: string, handler: (p: T) => void) { emitter.on(event, handler); return () => emitter.off(event, handler); }
