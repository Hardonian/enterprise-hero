import client from 'prom-client';

export const registry = new client.Registry();

export const busCounter = new client.Counter({
  name: 'eh_bus_events_total',
  help: 'Event bus writes',
  labelNames: ['provider', 'type'],
  registers: [registry],
});
