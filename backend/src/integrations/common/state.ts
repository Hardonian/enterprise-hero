type StateRecord = { verifier: string; provider: string; tenant: string; ts: number };
const TTL_MS = 10 * 60 * 1000; // 10 minutes
const store = new Map<string, StateRecord>();

export function setState(state: string, rec: Omit<StateRecord,'ts'>) {
  store.set(state, { ...rec, ts: Date.now() });
  // background prune (best-effort)
  for (const [k,v] of store) if (Date.now() - v.ts > TTL_MS) store.delete(k);
}

export function getState(state: string): StateRecord | undefined {
  const rec = store.get(state);
  if (!rec) return undefined;
  if (Date.now() - rec.ts > TTL_MS) { store.delete(state); return undefined; }
  store.delete(state); // one-time use
  return rec;
}
