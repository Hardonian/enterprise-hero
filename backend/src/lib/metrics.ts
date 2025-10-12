import client from 'prom-client';
const Registry = client.Registry;
export const registry = new Registry();
client.collectDefaultMetrics({ register: registry });
export const busCounter = new client.Counter({ name:'eh_bus_events_total', help:'Event bus writes', labelNames:['provider','type'] });
registry.registerMetric(busCounter);
