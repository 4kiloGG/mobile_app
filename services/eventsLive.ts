import { EventEmitter } from 'events';
import { EventSummary } from './events/events';

export const eventsEvents = new EventEmitter();

export function emitEventCreated(ev: EventSummary) {
  eventsEvents.emit('created', ev);
}
export function emitEventUpdated(ev: EventSummary) {
  eventsEvents.emit('updated', ev);
}
export function emitEventDeleted(id: string) {
  eventsEvents.emit('deleted', id);
}

export type EventsEventsMap = {
  created: (ev: EventSummary) => void;
  updated: (ev: EventSummary) => void;
  deleted: (id: string) => void;
};
