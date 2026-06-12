import { EventEmitter } from 'events';

export const domainEventEmitter = new EventEmitter();

domainEventEmitter.setMaxListeners(100);
