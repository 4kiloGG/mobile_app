// Simple pub/sub event bus for lightweight cross-screen refresh triggers.
// Avoids adding heavy state management; uses a singleton pattern.
export type AppEvent = 'resource.changed';

type Handler = () => void;
const handlers: Record<AppEvent, Set<Handler>> = {
  'resource.changed': new Set(),
};

export function on(event: AppEvent, handler: Handler) {
  handlers[event].add(handler);
  return () => off(event, handler);
}

export function off(event: AppEvent, handler: Handler) {
  handlers[event].delete(handler);
}

export function emit(event: AppEvent) {
  handlers[event].forEach(h => {
    try { h(); } catch { /* swallow */ }
  });
}
